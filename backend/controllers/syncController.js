const db = require("../config/db");

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

// Queue one family record captured while a device was offline
const saveOfflineData = async (req, res) => {
    try {
        const { device_id, data_type, record_data } = req.body;

        if (!device_id || !record_data || data_type !== "FAMILY") {
            return res.status(400).json({ message: "Device, data type FAMILY and record are required" });
        }

        // Checked here because one bad record in the queue would block every later upload
        const name = String(record_data.name ?? "").trim();
        const location = String(record_data.location ?? "").trim();
        const members = Number(record_data.members);
        const priority = record_data.priority || "MEDIUM";

        if (!name || !Number.isInteger(members) || members < 1 || members > 1000) {
            return res.status(400).json({ message: "Record needs a name and a valid member count" });
        }
        if (!PRIORITIES.includes(priority)) {
            return res.status(400).json({ message: "Invalid priority" });
        }
        if (String(device_id).length > 100 || name.length > 100 || location.length > 150) {
            return res.status(400).json({ message: "One or more fields are too long" });
        }

        const [result] = await db.query(
            "INSERT INTO offline_sync_queue (device_id, data_type, record_data) VALUES (?, ?, ?)",
            [
                String(device_id),
                data_type,
                JSON.stringify({ ...record_data, name, location, members, priority })
            ]
        );

        res.status(201).json({ message: "Offline data saved successfully", sync_id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Database error" });
    }
};

// Copy every pending record into emergency_registrations, all or nothing
const uploadOfflineData = async (req, res) => {
    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.query(
            "SELECT sync_id, record_data FROM offline_sync_queue WHERE sync_status = 'PENDING' FOR UPDATE"
        );

        for (const row of rows) {
            // MySQL JSON columns arrive parsed, MariaDB returns text
            const data = typeof row.record_data === "string" ? JSON.parse(row.record_data) : row.record_data;

            await connection.query(
                `INSERT INTO emergency_registrations
                    (family_name, member_count, location, priority, sync_status)
                 VALUES (?, ?, ?, ?, 'SYNCED')`,
                [data.name, data.members, data.location || null, data.priority || "MEDIUM"]
            );
            await connection.query(
                "UPDATE offline_sync_queue SET sync_status = 'SYNCED', synced_at = NOW() WHERE sync_id = ?",
                [row.sync_id]
            );
        }

        await connection.commit();

        res.json({
            message: rows.length ? "Offline data synced successfully" : "No pending data to sync",
            synced_records: rows.length
        });
    } catch (err) {
        if (connection) await connection.rollback().catch(() => {});
        console.error(err);
        res.status(500).json({ message: "Could not sync offline data" });
    } finally {
        if (connection) connection.release();
    }
};

module.exports = { saveOfflineData, uploadOfflineData };
