const db = require("../config/db");

// Shelter managers may only work with requests of the shelters assigned to them
const canAccessShelter = async (user, shelter_id) => {
    if (user.role_id !== 2) return true;
    const [managed] = await db.query(
        `SELECT shelter_id FROM shelter_managers WHERE user_id = ? AND shelter_id = ?`,
        [user.user_id, shelter_id]
    );
    return managed.length > 0;
};

// Add request item
const addRequestItem = async (req, res) => {
    try {
        const { request_id, item_id, requested_qty } = req.body;

        if (!request_id || !item_id || !requested_qty) {
            return res.status(400).json({ message: "Required fields missing" });
        }

        // Quantities are stored with two decimals, so anything smaller would be saved as zero
        if (!(Number(requested_qty) >= 0.01)) {
            return res.status(400).json({ message: "Quantity must be greater than zero" });
        }

        // Check request status
        const [requests] = await db.query(
            `SELECT status, shelter_id FROM relief_requests WHERE request_id = ?`,
            [request_id]
        );

        if (requests.length === 0) {
            return res.status(404).json({ message: "Request not found" });
        }
        if (!(await canAccessShelter(req.user, requests[0].shelter_id))) {
            return res.status(403).json({ message: "You cannot change requests for this shelter" });
        }

        // The status is tested by the INSERT, so an approval at the same moment cannot be bypassed
        const [result] = await db.query(
            `
                INSERT INTO relief_request_items
                (request_id, item_id, requested_qty, fulfilled_qty)
                SELECT request_id, ?, ?, 0
                FROM relief_requests
                WHERE request_id = ? AND status = 'REQUESTED'
            `,
            [item_id, requested_qty, request_id]
        );
        if (result.affectedRows === 0) {
            return res
                .status(400)
                .json({ message: "Items can only be added before the request is approved" });
        }

        res.status(201).json({
            message: "Request item added successfully",
            request_item_id: result.insertId
        });
    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") {
            return res.status(400).json({ message: "Item already exists in this request" });
        }
        if (err.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(404).json({ message: "Item not found" });
        }
        console.error(err);
        return res.status(500).json({ message: "Database error" });
    }
};

// Get request items
const getRequestItems = async (req, res) => {
    try {
        const { request_id } = req.params;

        const [requests] = await db.query(`SELECT shelter_id FROM relief_requests WHERE request_id = ?`, [
            request_id
        ]);
        if (requests.length === 0) {
            return res.status(404).json({ message: "Request not found" });
        }
        if (!(await canAccessShelter(req.user, requests[0].shelter_id))) {
            return res.status(403).json({ message: "You cannot view requests for this shelter" });
        }

        const [result] = await db.query(
            `
                SELECT
                    rri.request_item_id,
                    rri.request_id,
                    rri.item_id,
                    i.item_name,
                    i.unit,
                    rri.requested_qty,
                    rri.fulfilled_qty
                FROM relief_request_items rri
                JOIN items i
                ON rri.item_id = i.item_id
                WHERE rri.request_id = ?
            `,
            [request_id]
        );

        res.json(result);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Database error" });
    }
};

module.exports = {
    addRequestItem,
    getRequestItems
};
