const crypto = require("crypto");
const jwt = require("jsonwebtoken");

// Short fingerprint of the stored hash. It changes with the password, which ends older sessions.
const passwordStamp = (passwordHash) =>
    crypto.createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);

const signToken = (user) =>
    jwt.sign(
        { user_id: user.user_id, role_id: user.role_id, stamp: passwordStamp(user.password_hash) },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

module.exports = { passwordStamp, signToken };
