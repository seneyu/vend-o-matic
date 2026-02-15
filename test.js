const request = require("supertest");
const app = require("./server");
const resetState = require("./server").resetState;

beforeEach(() => {
  resetState();
});

describe("PUT /", () => {
  test("insert a coin", async () => {
    const res = await request(app)
      .put("/")
      .send({ coin: 1 })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(204);
    expect(res.headers["x-coins"]).toBe("1");
  });

  test("returns 400 when coin is not 1", async () => {
    const res = await request(app)
      .put("/")
      .send({ coin: 2 })
      .set("Content-Type", "application/json");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Coin must be 1 (quarter)" });
  });
});

describe("DELETE /", () => {
  test("retrieve all coins and reset machine", async () => {
    // insert two coins
    await request(app).put("/").send({ coin: 1 });
    await request(app).put("/").send({ coin: 1 });

    // delete
    const refund = await request(app).delete("/");

    expect(refund.status).toBe(204);
    expect(refund.headers["x-coins"]).toBe("2");

    // insert again, should start frest at 1 because coinsInserted was reset
    const res = await request(app).put("/").send({ coin: 1 });

    expect(res.headers["x-coins"]).toBe("1");
  });
});

describe("GET /inventory", () => {
  test("returns initial state", async () => {
    const res = await request(app).get("/inventory");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([5, 5, 5]);
  });

  test("reflects multiple purchases", async () => {
    // buy item 0 once
    await request(app).put("/").send({ coin: 1 });
    await request(app).put("/").send({ coin: 1 });
    await request(app).put("/inventory/0");

    const res = await request(app).get("/inventory");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([4, 5, 5]);
  });
});

describe("GET /inventory/:id", () => {
  test("returns 400 for an invalid ID", async () => {
    const invalidId = "1abc";
    const res = await request(app).get(`/inventory/${invalidId}`);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid item ID" });
  });

  test("returns 404 for a non-existent ID", async () => {
    const nonExistentId = 999;
    const res = await request(app).get(`/inventory/${nonExistentId}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Item ID not found" });
  });

  test("returns the inventory quantity for a valid ID", async () => {
    const itemId = 1; // item at index 1
    const res = await request(app).get(`/inventory/${itemId}`);
    expect(res.status).toBe(200);
    expect(res.body).toBe(5);
  });
});

describe("PUT /inventory/:id", () => {
  test("returns 400 for an invalid ID", async () => {
    const invalidId = "1abc";
    const res = await request(app).put(`/inventory/${invalidId}`);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid item ID" });
  });

  test("returns 404 for a non-existent ID", async () => {
    const nonExistentId = 999;
    const res = await request(app).put(`/inventory/${nonExistentId}`);
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Item ID not found" });
  });

  test("returns 404 for an out-of-stock item", async () => {
    const itemId = 0;

    // purchase item 0 until it is sold out
    const initialStock = 5;
    for (let i = 0; i < initialStock; i++) {
      await request(app).put("/").send({ coin: 1 });
      await request(app).put("/").send({ coin: 1 });
      await request(app).put(`/inventory/${itemId}`);
    }

    // test out-of-stock behavior - coins stay in machine
    await request(app).put("/").send({ coin: 1 });
    await request(app).put("/").send({ coin: 1 });
    const res = await request(app).put(`/inventory/${itemId}`);
    expect(res.status).toBe(404);
    expect(res.headers["x-coins"]).toBe("2");
  });

  test("returns 403 for insufficient coins", async () => {
    const itemId = 0;

    // purchase request sent with 0 coins
    const res = await request(app).put(`/inventory/${itemId}`);
    expect(res.status).toBe(403);
    expect(res.headers["x-coins"]).toBe("0");
  });

  test("successful purchase", async () => {
    // insert two coins
    await request(app).put("/").send({ coin: 1 });
    await request(app).put("/").send({ coin: 1 });

    // purchase an item at index 0
    const itemId = 0;
    const res = await request(app).put(`/inventory/${itemId}`);

    expect(res.status).toBe(200);
    expect(res.headers["x-coins"]).toBe("0");
    expect(res.headers["x-inventory-remaining"]).toBe("4");
    expect(res.body).toEqual({ quantity: 1 });

    // validate updated machine state with GET /inventory request
    const inventory = await request(app).get("/inventory");
    expect(inventory.body[itemId]).toBe(4);
  });
});
