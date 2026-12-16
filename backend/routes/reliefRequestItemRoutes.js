const express = require("express");

const router = express.Router();

const { addRequestItem, getRequestItems } = require("../controllers/reliefRequestItemController");

const { verifyToken } = require("../middleware/authMiddleware");

const { checkRole } = require("../middleware/roleMiddleware");

// Add item
router.post("/", verifyToken, checkRole(1, 2, 3), addRequestItem);

// View items
router.get("/:request_id", verifyToken, checkRole(1, 2, 3), getRequestItems);

module.exports = router;
