const express = require("express");
const pool = require("../db/connection");
const requireAdmin = require("../middleware/require-admin");
const router = express.Router();
router.use(requireAdmin);

router.get("/orders", async (req, res) => {
  try {
    const userId = req.query.userId || null;
    const [orders] = await pool.query(`SELECT o.*, p.method AS paymentMethod
      FROM orders o LEFT JOIN payments p ON p.id = (SELECT MAX(id) FROM payments WHERE order_id = o.id)
      WHERE (p.method IS NULL OR p.method <> 'online_card' OR p.paid_at IS NOT NULL)
      AND (? IS NULL OR o.user_id = ?)
      ORDER BY o.id DESC`, [userId, userId]);
    for (const order of orders) {
      const [items] = await pool.query("SELECT pizza_name, quantity, unit_price FROM order_items WHERE order_id = ?", [order.id]);
      order.items = items;
    }
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: "Could not load orders." });
  }
});

router.get("/pizzas", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM pizzas ORDER BY id");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Could not load pizzas." });
  }
});

router.put("/pizzas/:id", async (req, res) => {
  const { name, description, ingredients, price} = req.body || {};
  if ([name, description, ingredients].some(value => typeof value !== "string" || !value.trim()) || name.length > 100 || !Number.isInteger(price) || price < 0 || price > 2147483647) {
    return res.status(400).json({ error: "Invalid pizza details." });
  }
  try {
    await pool.query("UPDATE pizzas SET name = ?, description = ?, ingredients = ?, price = ? WHERE id = ?", [name, description, ingredients, price, req.params.id]);
    res.json({ message: "Pizza updated." });
  } catch (error) {
    res.status(500).json({ error: "Could not update pizza." });
  }
});

router.delete("/pizzas/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM pizzas WHERE id = ?", [req.params.id]);
    res.json({ message: "Pizza deleted." });
  } catch (error) {
    res.status(409).json({ error: "Could not delete pizza. It may be part of an existing order." });
  }
});

router.get("/users", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, name, email, role FROM users ORDER BY id");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Could not load users." });
  }
});

router.get("/users/:id", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT id, name, email, phone, delivery_postal_code, delivery_city, delivery_street_address, role, created_at FROM users WHERE id = ?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "User not found." });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: "Could not load user details." });
  }
});

router.delete("/users/:id", async (req, res) => {
  try {
    const [result] = await pool.query("DELETE FROM users WHERE id = ? AND role = 'customer'", [req.params.id]);
    if (!result.affectedRows) return res.status(400).json({ error: "User cannot be deleted." });
    res.json({ message: "User deleted." });
  } catch (error) {
    res.status(500).json({ error: "Could not delete user." });
  }
});

router.get("/delivery-areas", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM delivery_areas ORDER BY city");
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Could not load delivery areas." });
  }
});

router.put("/delivery-areas/:id", async (req, res) => {
  const { delivery_fee } = req.body || {};
  if (!Number.isInteger(delivery_fee) || delivery_fee < 0 || delivery_fee > 2147483647) return res.status(400).json({ error: "Invalid delivery fee." });
  try {
    await pool.query("UPDATE delivery_areas SET delivery_fee = ? WHERE id = ?", [delivery_fee, req.params.id]);
    res.json({ message: "Delivery fee updated." });
  } catch (error) {
    res.status(500).json({ error: "Could not update delivery fee." });
  }
});

module.exports = router;
