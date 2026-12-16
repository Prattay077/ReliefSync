const db = require("../config/db");
const { referenceCode } = require("../utils/referenceCode");

// Get all relief requests
const getAllRequests = async (req, res) => {
    try {
        const params = [];
        // Shelter managers only see requests for the shelters assigned to them
        const scope =
            req.user.role_id === 2
                ? `WHERE rr.shelter_id IN (SELECT sm.shelter_id FROM shelter_managers sm WHERE sm.user_id = ?)`
                : "";
        if (req.user.role_id === 2) params.push(req.user.user_id);

        const sql = `
            SELECT
                rr.request_id,
                rr.shelter_id,
                rr.request_code,
                rr.priority,
                rr.status,
                rr.requested_at,
                rr.notes,
                rr.requested_by,
                rr.approved_by,
                rr.approved_at,
                s.shelter_name,
                s.district,
                s.upazila
            FROM relief_requests rr
            JOIN shelters s
            ON rr.shelter_id = s.shelter_id
            ${scope}
            ORDER BY rr.requested_at DESC
        `;
        const [result] = await db.query(sql, params);
        res.json(result);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Database error" });
    }
};

// Create relief request
// items[] is optional: when sent, the request and its items are saved together or not at all.
const createRequest = async (req, res) => {
    const { shelter_id, priority, notes, items = [] } = req.body;
    const { user_id, role_id } = req.user;

    if (!shelter_id || !priority) {
        return res.status(400).json({ message: "Shelter and priority required" });
    }

    const allowedPriority = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
    if (!allowedPriority.includes(priority)) {
        return res.status(400).json({ message: "Invalid priority" });
    }

    if (!Array.isArray(items)) {
        return res.status(400).json({ message: "Items must be a list" });
    }
    const seen = new Set();
    for (const item of items) {
        const itemId = Number(item?.item_id);
        // Quantities are stored with two decimals, so anything smaller would be saved as zero
        if (!itemId || !(Number(item.requested_qty) >= 0.01) || seen.has(itemId)) {
            return res
                .status(400)
                .json({ message: "Each item needs a valid quantity and may appear only once" });
        }
        seen.add(itemId);
    }

    let connection;

    try {
        connection = await db.getConnection();

        // Shelter managers can only ask for supplies for a shelter assigned to them
        if (role_id === 2) {
            const [managed] = await connection.query(
                `SELECT shelter_id FROM shelter_managers WHERE user_id = ? AND shelter_id = ?`,
                [user_id, shelter_id]
            );
            if (managed.length === 0) {
                return res.status(403).json({ message: "You cannot create request for this shelter" });
            }
        }

        await connection.beginTransaction();

        const request_code = referenceCode("REQ");
        const [result] = await connection.query(
            `
                INSERT INTO relief_requests
                (request_code, shelter_id, priority, status, requested_by, notes)
                VALUES (?, ?, ?, ?, ?, ?)
            `,
            [request_code, shelter_id, priority, "REQUESTED", user_id, notes || null]
        );
        const request_id = result.insertId;

        for (const { item_id, requested_qty } of items) {
            await connection.query(
                `
                    INSERT INTO relief_request_items (request_id, item_id, requested_qty, fulfilled_qty)
                    VALUES (?, ?, ?, 0)
                `,
                [request_id, item_id, requested_qty]
            );
        }

        await connection.commit();

        return res.status(201).json({
            message: "Relief request created successfully",
            request_id,
            request_code
        });
    } catch (err) {
        if (connection) await connection.rollback().catch(() => {});
        if (err.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(404).json({ message: "Shelter or item not found" });
        }
        console.error(err);
        return res.status(500).json({ message: "Database error" });
    } finally {
        if (connection) connection.release();
    }
};

// Update status
const updateRequestStatus = async (req, res) => {
    try {
        const { request_id, status } = req.body;
        const user_id = req.user.user_id;
        const role_id = req.user.role_id;

        if (!request_id || !status) {
            return res.status(400).json({ message: "Request id and status required" });
        }

        const allowedStatus = ["APPROVED", "CANCELLED"];
        if (!allowedStatus.includes(status)) {
            return res.status(400).json({ message: "Invalid status update" });
        }

        // only admin / relief manager
        if (role_id !== 1 && role_id !== 3) {
            return res.status(403).json({ message: "You cannot update request status" });
        }

        const [existing] = await db.query(`SELECT request_id FROM relief_requests WHERE request_id = ?`, [
            request_id
        ]);
        if (existing.length === 0) {
            return res.status(404).json({ message: "Request not found" });
        }

        // Once supplies have been dispatched, a request can no longer be approved or cancelled.
        // Checking the status in the UPDATE itself keeps this true when a dispatch runs in parallel.
        const allowedFrom = status === "APPROVED" ? ["REQUESTED"] : ["REQUESTED", "APPROVED"];
        const updateSql = `
            UPDATE relief_requests
            SET status = ?, approved_by = ?, approved_at = NOW()
            WHERE request_id = ? AND status IN (?)
        `;
        const [updated] = await db.query(updateSql, [status, user_id, request_id, allowedFrom]);
        if (updated.affectedRows === 0) {
            return res.status(400).json({ message: "This request can no longer be changed to that status" });
        }

        res.json({ message: "Request status updated successfully" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Database error" });
    }
};

module.exports = {
    getAllRequests,
    createRequest,
    updateRequestStatus
};
