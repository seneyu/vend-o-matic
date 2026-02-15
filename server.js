const express = require("express");
const app = express();
const port = 3000;

let coinsInserted = 0;
const inventory = [
  { id: 0, quantity: 5 },
  { id: 1, quantity: 5 },
  { id: 2, quantity: 5 },
];

// parse JSON bodies
app.use(express.json());

// PUT / - inserts 1 coin at a time
app.put("/", (req, res) => {
  const { coin } = req.body;
  if (coin !== 1)
    return res.status(400).json({ error: "Coin must be 1 (quarter)" });

  coinsInserted += 1;
  return res.status(204).set("X-Coins", `${coinsInserted}`).send();
});

// DELETE / - returns all coins inserted and reset coinsInserted
app.delete("/", (req, res) => {
  const refund = coinsInserted;
  coinsInserted = 0;
  return res.status(204).set("X-Coins", `${refund}`).send();
});

// GET /inventory - returns inventory
app.get("/inventory", (req, res) => {
  const inventoryCount = inventory.map((item) => item.quantity);
  return res.status(200).json(inventoryCount);
});

// GET /inventory/:id - returns remaining quantity of an item
app.get("/inventory/:id", (req, res) => {
  const id = Number(req.params.id);

  // invalid id (not an integer)
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid item ID" });
  }

  const item = inventory.find((it) => it.id === id);
  if (!item) {
    return res.status(404).json({ error: "Item ID not found" });
  }

  return res.status(200).json(item.quantity);
});

// PUT /inventory/:id - check item quantity and coins inserted, update both and set headers/body accordingly
app.put("/inventory/:id", (req, res) => {
  const id = Number(req.params.id);

  // invalid id (not an integer)
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid item ID" });
  }

  // find target item
  const item = inventory.find((it) => it.id === id);
  if (!item) return res.status(404).json({ error: "Item ID not found" });

  // item out of stock, x-coins show coins the machine has accepted
  if (item.quantity === 0) {
    return res.status(404).set("X-Coins", `${coinsInserted}`).send();
  }

  // coins insufficient, returns how many coins in machine
  if (coinsInserted < 2) {
    return res.status(403).set("X-Coins", `${coinsInserted}`).send();
  }

  // success purchase
  const change = coinsInserted - 2;
  item.quantity -= 1;
  coinsInserted = 0;

  return res
    .status(200)
    .set("X-Coins", `${change}`)
    .set("X-Inventory-Remaining", `${item.quantity}`)
    .json({ quantity: 1 });
});

function resetState() {
  coinsInserted = 0;
  inventory.forEach((item) => (item.quantity = 5));
}

module.exports = app;
module.exports.resetState = resetState;
