const db = require("../config/db");

// Business rule errors are reported to the client with status 400
class DistributionError extends Error {}

const roundQty = (value) => Math.round(Number(value) * 100) / 100;

// Dispatch one item inside the caller's transaction: reduce the shelter stock, log the movement,
// and update the fulfilled quantity, the request and the distribution.
// Rows are locked in a fixed order (distribution, request, request item, stock) so that parallel
// dispatches wait for each other. Returns the new request status.
const applyDistributionItem = async (connection, item, created_by) => {
    const { distribution_id, request_item_id, item_id } = item;

    if (!distribution_id || !request_item_id || !item_id || !item.quantity) {
        throw new DistributionError("Required fields missing");
    }
    // Quantities are stored with two decimals
    const quantity = roundQty(item.quantity);
    if (!(quantity > 0)) {
        throw new DistributionError("Quantity must be greater than zero");
    }

    // Check distribution
    const [distribution] = await connection.query(
        `SELECT request_id, status FROM distributions WHERE distribution_id = ? FOR UPDATE`,
        [distribution_id]
    );
    if (distribution.length === 0) {
        throw new DistributionError("Distribution not found");
    }
    if (distribution[0].status === "CANCELLED") {
        throw new DistributionError("This distribution was cancelled");
    }

    const { request_id } = distribution[0];

    const [[request]] = await connection.query(
        `SELECT shelter_id, status FROM relief_requests WHERE request_id = ? FOR UPDATE`,
        [request_id]
    );
    if (request.status !== "APPROVED" && request.status !== "PARTIALLY_DELIVERED") {
        throw new DistributionError("Request is not ready for distribution");
    }

    // Check request item
    const [requestItems] = await connection.query(
        `
            SELECT request_id, item_id, requested_qty, fulfilled_qty
            FROM relief_request_items
            WHERE request_item_id = ?
            FOR UPDATE
        `,
        [request_item_id]
    );
    if (requestItems.length === 0) {
        throw new DistributionError("Request item not found");
    }

    const requestItem = requestItems[0];

    if (Number(requestItem.request_id) !== Number(request_id)) {
        throw new DistributionError("This item belongs to a different relief request");
    }
    if (Number(requestItem.item_id) !== Number(item_id)) {
        throw new DistributionError("Item mismatch");
    }
    if (quantity > roundQty(requestItem.requested_qty - requestItem.fulfilled_qty)) {
        throw new DistributionError("Cannot exceed requested quantity");
    }

    // Check duplicate
    const [duplicate] = await connection.query(
        `
            SELECT distribution_item_id
            FROM distribution_items
            WHERE distribution_id = ? AND request_item_id = ?
        `,
        [distribution_id, request_item_id]
    );
    if (duplicate.length > 0) {
        throw new DistributionError("Item already distributed");
    }

    // Update inventory
    const [inventoryRows] = await connection.query(
        `
            SELECT inventory_id, quantity
            FROM shelter_inventory
            WHERE shelter_id = ? AND item_id = ?
            FOR UPDATE
        `,
        [request.shelter_id, item_id]
    );
    const inventory = inventoryRows[0];

    if (!inventory || Number(inventory.quantity) < quantity) {
        const [[{ item_name }]] = await connection.query(`SELECT item_name FROM items WHERE item_id = ?`, [
            item_id
        ]);
        throw new DistributionError(`Not enough stock of ${item_name} in this shelter`);
    }

    const newBalance = Number(inventory.quantity) - quantity;

    await connection.query(`UPDATE shelter_inventory SET quantity = ? WHERE inventory_id = ?`, [
        newBalance,
        inventory.inventory_id
    ]);

    // Create transaction
    await connection.query(
        `
            INSERT INTO inventory_transactions
            (inventory_id, txn_type, quantity, balance_after, reference_type, reference_id, notes, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
            inventory.inventory_id,
            "OUT",
            quantity,
            newBalance,
            "DISTRIBUTION",
            distribution_id,
            "Relief distribution",
            created_by
        ]
    );

    // Insert distribution item
    await connection.query(
        `
            INSERT INTO distribution_items
            (distribution_id, request_item_id, item_id, quantity)
            VALUES (?, ?, ?, ?)
        `,
        [distribution_id, request_item_id, item_id, quantity]
    );

    // Update fulfilled
    await connection.query(
        `
            UPDATE relief_request_items
            SET fulfilled_qty = fulfilled_qty + ?
            WHERE request_item_id = ?
        `,
        [quantity, request_item_id]
    );

    // Update request status
    // DELIVERED only when every item line is fully fulfilled, otherwise PARTIALLY_DELIVERED
    const [totals] = await connection.query(
        `
            SELECT
                COUNT(*) AS total_lines,
                SUM(CASE WHEN fulfilled_qty >= requested_qty THEN 1 ELSE 0 END) AS complete_lines
            FROM relief_request_items
            WHERE request_id = ?
        `,
        [request_id]
    );

    let status = "PARTIALLY_DELIVERED";

    if (
        Number(totals[0].total_lines) > 0 &&
        Number(totals[0].complete_lines) >= Number(totals[0].total_lines)
    ) {
        status = "DELIVERED";
    }

    await connection.query(`UPDATE relief_requests SET status = ? WHERE request_id = ?`, [
        status,
        request_id
    ]);

    // Mark this distribution as dispatched
    await connection.query(
        `UPDATE distributions SET status = 'COMPLETED' WHERE distribution_id = ? AND status = 'PENDING'`,
        [distribution_id]
    );

    return status;
};

// Add one item to an existing distribution
const addDistributionItem = async (req, res) => {
    let connection;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const status = await applyDistributionItem(connection, req.body, req.user.user_id);

        await connection.commit();

        res.status(201).json({
            message: "Distribution item added successfully",
            status
        });
    } catch (err) {
        if (connection) {
            await connection.rollback().catch(() => {});
        }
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
    DistributionError,
    applyDistributionItem,
    addDistributionItem
};
