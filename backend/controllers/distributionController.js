const db = require("../config/db");
const { referenceCode } = require("../utils/referenceCode");
const { DistributionError, applyDistributionItem } = require("./distributionItemController");

// Get all distributions
const getAllDistributions = async (req, res) => {
    try {
        const user_id = req.user.user_id;
        const role_id = req.user.role_id;

        let sql = `
            SELECT
                d.distribution_id,
                d.distribution_code,
                d.request_id,
                d.status,
                d.distributed_by,
                d.distributed_at,
                d.notes,
                rr.request_code,
                rr.priority as request_priority,
                rr.status as request_status,
                s.shelter_id,
                s.shelter_name,
                s.district,
                u.full_name as distributed_by_name,
                (SELECT COUNT(*) FROM distribution_items di WHERE di.distribution_id = d.distribution_id) AS item_count,
                (SELECT COALESCE(SUM(di.quantity), 0) FROM distribution_items di WHERE di.distribution_id = d.distribution_id) AS total_quantity
            FROM distributions d
            JOIN relief_requests rr ON d.request_id = rr.request_id
            JOIN shelters s ON rr.shelter_id = s.shelter_id
            LEFT JOIN users u ON d.distributed_by = u.user_id
        `;

        const params = [];

        // Shelter managers can only see distributions for shelters assigned to them.
        if (role_id === 2) {
            sql += `
                WHERE rr.shelter_id IN (
                    SELECT sm.shelter_id
                    FROM shelter_managers sm
                    WHERE sm.user_id = ?
                )
            `;
            params.push(user_id);
        }

        sql += ` ORDER BY d.distributed_at DESC `;

        const [result] = await db.query(sql, params);
        res.json(result);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Database error" });
    }
};

// Create distribution
// With items[], the header and every item are saved in one transaction, so a failed item leaves
// nothing behind. Without items, only the header is created and items follow through
// POST /distribution-items.
const createDistribution = async (req, res) => {
    const { request_id, notes, items } = req.body;
    const distributed_by = req.user.user_id;

    if (!request_id) {
        return res.status(400).json({ message: "Request id is required" });
    }
    if (items !== undefined && (!Array.isArray(items) || items.length === 0)) {
        return res.status(400).json({ message: "Add at least one item to dispatch" });
    }

    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [requests] = await connection.query(
            `SELECT status FROM relief_requests WHERE request_id = ? FOR UPDATE`,
            [request_id]
        );
        if (requests.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: "Request not found" });
        }
        if (requests[0].status !== "APPROVED" && requests[0].status !== "PARTIALLY_DELIVERED") {
            throw new DistributionError("Only approved or partially delivered requests can be distributed");
        }

        const [[outstanding]] = await connection.query(
            `SELECT COUNT(*) AS line_count
             FROM relief_request_items
             WHERE request_id = ? AND fulfilled_qty < requested_qty`,
            [request_id]
        );
        if (Number(outstanding.line_count) === 0) {
            throw new DistributionError("This request has no outstanding items to distribute");
        }

        const distribution_code = referenceCode("DIST");

        const [insertResult] = await connection.query(
            `
                INSERT INTO distributions
                (distribution_code, request_id, status, distributed_by, notes)
                VALUES (?, ?, ?, ?, ?)
            `,
            [distribution_code, request_id, "PENDING", distributed_by, notes || null]
        );
        const distribution_id = insertResult.insertId;

        // Two requests can draw on the same shelter stock, so stock rows are always locked in item order
        const ordered = [...(items || [])].sort((a, b) => Number(a?.item_id) - Number(b?.item_id));
        let status;
        for (const item of ordered) {
            status = await applyDistributionItem(connection, { ...item, distribution_id }, distributed_by);
        }

        await connection.commit();

        // status is the new request status; it is left out when no items were sent
        res.status(201).json({
            message: "Distribution created successfully",
            distribution_id,
            distribution_code,
            status
        });
    } catch (err) {
        if (connection) await connection.rollback().catch(() => {});
        if (err instanceof DistributionError) {
            return res.status(400).json({ message: err.message });
        }
        console.error(err);
        return res.status(500).json({ message: "Database error" });
    } finally {
        if (connection) connection.release();
    }
};

module.exports = {
    getAllDistributions,
    createDistribution
};
