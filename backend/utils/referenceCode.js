const crypto = require("crypto");

// The random part keeps codes unique when several records are created in the same millisecond.
// Results stay within the VARCHAR(20) code columns for prefixes of up to four letters.
const referenceCode = (prefix) =>
    `${prefix}-${Date.now().toString(36)}${crypto.randomBytes(3).toString("hex")}`.toUpperCase();

module.exports = { referenceCode };
