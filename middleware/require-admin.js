const pool = require("../db/connection");

module.exports = async (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ error: "Please log in." });
  try {
    const [rows] = await pool.query("SELECT role FROM users WHERE id = ?", [req.session.userId]);
    if (!rows.length || rows[0].role !== "admin") {
      return res.status(403).json({ error: "Admin access required." });
    }
    next();
  } catch (error) {
    res.status(500).json({ error: "Could not check permissions." });
  }
};
