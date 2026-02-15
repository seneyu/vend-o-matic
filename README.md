# vend-o-matic

A vending machine API service that accepts quarters and dispenses items.

## Quick Start

```bash
npm install
npm start
```

## Example

Make a purchase on item index 0 and check inventory:

```bash
# Insert 2 quarters
curl -X PUT localhost:3000/ -H "Content-Type: application/json" -d '{"coin": 1}'
curl -X PUT localhost:3000/ -H "Content-Type: application/json" -d '{"coin": 1}'
# Buy item 0
curl -X PUT localhost:3000/inventory/0   # {"quantity":1}
# Check inventory
curl localhost:3000/inventory   # [4, 5, 5]
```

## Endpoints

| Method   | Endpoint         | Description             | Response              |
| -------- | ---------------- | ----------------------- | --------------------- |
| `PUT`    | `/`              | Insert quarter          | `204, X-Coins: N`     |
| `DELETE` | `/`              | Cancel & refund coins   | `204, X-Coins: N`     |
| `GET`    | `/inventory`     | All item quantities     | `[5,5,5]`             |
| `GET`    | `/inventory/:id` | Single item quantity    | `5`                   |
| `PUT`    | `/inventory/:id` | Purchase item (2 coins) | `200, {"quantity":1}` |

## Testing

```bash
npm test
```

## Technical Decisions

1. Prevented test state leaks by adding `beforeEach(() => resetState())` to prevent shared state leaks between tests.
2. Fixed Jest "did not exit" error by exporting `app` from `server.js`, and used `index.js` as entry point.
