const express = require("express");

const router = express.Router();

const {
    getInventory,

    reduceInventory,

    addInventory,

    addNewInventoryItem,

    getLowStock,

    reportLowStock,

    getMyStockReports,

    acknowledgeStockReport
} = require("../controllers/inventoryController");

const { verifyToken } = require("../middleware/authMiddleware");

const { checkRole } = require("../middleware/roleMiddleware");

// View inventory
// Admin + shelter manager + relief manager + volunteer
router.get("/", verifyToken, checkRole(1, 2, 3, 4), getInventory);

// Low stock view
// Admin + shelter manager + relief manager
router.get("/low-stock", verifyToken, checkRole(1, 2, 3), getLowStock);

// Volunteer: report a low / empty item from their active shelter
router.post("/:inventoryId/report-low-stock", verifyToken, checkRole(4), reportLowStock);

// Shelter manager: view reports sent by volunteers for their shelter
router.get("/stock-reports/mine", verifyToken, checkRole(2), getMyStockReports);

// Shelter manager: acknowledge one report
router.put("/stock-reports/:reportId/acknowledge", verifyToken, checkRole(2), acknowledgeStockReport);

// Admin + shelter manager + relief manager

// Add inventory
router.post("/add", verifyToken, checkRole(1, 2, 3), addInventory);

// Create a brand new catalogue item and add its first stock line
router.post("/add-new-item", verifyToken, checkRole(1, 2, 3), addNewInventoryItem);

// Reduce inventory
// Admin + shelter manager + relief manager
router.put("/reduce", verifyToken, checkRole(1, 2, 3), reduceInventory);

module.exports = router;
