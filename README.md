# Fieldwork

**An everyday-goods storefront with inventory and order management.**

Python 3.10+ · Vanilla JavaScript · SQLite · Responsive CSS

Fieldwork connects a responsive product catalog to a persistent shopping bag, account-based order history, and administrator tools. Checkout calculates prices on the server and writes the order and stock changes in a single SQLite transaction.

![Fieldwork storefront with its stoneware mug hero, category navigation, and product sorting](docs/images/storefront.jpg)

<details>
<summary>Shopping bag and demo checkout</summary>

![Fieldwork shopping bag with product quantity, calculated total, and sample shipping address field](docs/images/shopping-bag.jpg)

</details>

## Features

| Capability | What you can do |
| --- | --- |
| Product discovery | Browse six seeded products, filter categories, and sort by price |
| Shopping bag | Add products, change quantities, remove items, and retain the bag in browser storage |
| Demo checkout | Enter a sample shipping address and place a simulated order |
| Order history | View your purchases, item quantities, totals, and fulfillment status |
| Administration | Add, edit, and archive products and update order statuses |
| Role checks | Keep inventory and store-wide order tools restricted to administrators |
| Inventory consistency | Validate stock and commit order items and inventory changes together |

## Quick start

Install Python 3.10 or later with SQLite and scrypt support, plus Git to clone the source. The application uses the Python standard library and runs without a package installation or frontend build step.

```sh
git clone https://github.com/santheesh73/Ecom-Intern.git
cd Ecom-Intern
python run.py
```

Open the local application in your browser. On Windows, `py` can replace `python` when using the Python launcher.

[Open Fieldwork locally](http://127.0.0.1:8000/shop/)

On the first run, the server creates `projects.sqlite3` in the repository root and initializes the schema and sample content. Later runs reuse that database. Create an account in the app to sign in. Stop the server with **Ctrl+C**.

## Demo walkthrough

1. Browse the catalog and add an item to **Bag**.
2. Create an account, then open the bag and adjust the quantity.
3. Enter a sample shipping address and select **Place demo order**.
4. Open **Orders** to see the purchase and its status.

Prices use USD and the API represents money as integer cents. Demo checkout records an order without collecting payment. Tax, delivery fees, and payment-provider integration are outside the current implementation.

### Administrator setup

Register the account first, then promote its email from a terminal in the repository root.

```sh
python run.py --admin admin@example.com
```

Replace the example with the registered email. If the server uses a custom database, pass the same `--db` path to this command. Refresh the storefront and open **Admin** to manage inventory and orders.

Order statuses are **Placed**, **Processing**, **Shipped**, and **Delivered**. Removing a product archives it from the catalog while preserving its order history.

## Architecture

```mermaid
flowchart LR
    Browser[HTML, CSS, JavaScript] -->|JSON over HTTP| API[Python request handler]
    API -->|Parameterized queries| Database[(SQLite)]
    API -->|Session cookie| Browser
```

The frontend and API share one origin. `server.py` handles HTTP, static files, validation, sessions, and database connections. `features.py` contains catalog, order, article, and comment handlers inherited from the shared internship starter. Available frontend folders determine which application routes are enabled in this repository.

### Data model

`products` stores integer-cent prices and available stock. `orders` belongs to a user, and `order_items` keeps the product name and price at checkout. `checkout_requests` associates an optional request identifier with its completed order so retries using the same account and identifier return that order.

User accounts contain salted scrypt password hashes. Sessions expire after seven days, store a token hash in SQLite, and use an `HttpOnly` cookie with `SameSite=Lax`. The server validates input and applies ownership or role checks to protected resources.

### Repository layout

```text
Ecom-Intern/
├── run.py                 # Command-line entry point
├── server.py              # HTTP server, sessions, validation, and schema
├── features.py            # Shared application handlers and sample content
├── shared/
│   └── ui.js              # API client, forms, dialogs, and display helpers
├── e-commerce/
│   ├── index.html         # Application markup
│   ├── app.js             # Interaction and rendering logic
│   └── style.css          # Responsive styles
├── docs/images/           # Screenshots used in this README
└── README.md
```

## Configuration

```sh
python run.py --help
python run.py --port 8080 --db ./preview.sqlite3
```

| Argument | Default | Purpose |
| --- | --- | --- |
| `--host` | `127.0.0.1` | Bind address |
| `--port` | `8000` | HTTP port |
| `--db` | `projects.sqlite3` in the repository root | SQLite database location |
| `--secure-cookies` | Disabled | Add the Secure flag when serving through HTTPS |
| `--admin EMAIL` | Unset | Promote an existing account and exit |

Create the parent directory before selecting a database path in another folder. A relative `--db` path is resolved from the current working directory. If the default port is occupied, choose another port and update the browser URL.

## API reference

Requests that change data use `Content-Type: application/json`. Authentication uses the same-origin session cookie. Errors return a JSON object with an `error` message.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/auth/me` | Read the current session |
| POST | `/api/auth/register` | Create an account with name, email, and password |
| POST | `/api/auth/login` | Sign in with email and password |
| POST | `/api/auth/logout` | Clear the current session |
| GET | `/api/shop/products` | Browse active products |
| GET, POST | `/api/shop/orders` | List your orders or place a demo order |
| GET, POST | `/api/shop/admin/products` | List inventory or add a product as an administrator |
| PUT, DELETE | `/api/shop/admin/products/{id}` | Update or archive a product as an administrator |
| GET | `/api/shop/admin/orders` | List all orders as an administrator |
| PATCH | `/api/shop/admin/orders/{id}` | Update fulfillment status as an administrator |

## Verification

Place a demo order, confirm its total and stock change, and check its history. Try a quantity above available stock and confirm the order fails. Use an administrator to update fulfillment, then verify that a customer sees the change and cannot open administrator endpoints.

The initial project verification covered API workflows, validation failures, and access control. This repository includes a manual walkthrough for reproducing those checks. The README images were captured from the running application with sample content.

## Running beyond a local demo

The included runtime uses Python's `ThreadingHTTPServer` for local development and review. Public deployment requires a deployment review, HTTPS termination, request and login rate limiting, monitoring, and a persistent database volume with tested backups. Enable `--secure-cookies` when the browser accesses the app over HTTPS.

SQLite database files and their journal files are excluded by `.gitignore`. Preserve the selected database between restarts. Accounts use email as a sign-in identifier. Email verification and password recovery would require additional implementation before a public account service.

### Current behavior

Cart contents live in browser local storage, while catalog data and orders live in SQLite. Product images are selected from the six included catalog photographs. All new accounts start with the user role.

## Visual assets

The repository includes the catalog contact sheet at `e-commerce/catalog.png`. Its six product photographs were created with the built-in image generation tool. The prompt requested centered studio photos of a sage stoneware mug, olive linen notebook, amber glass candle, ivory tea towel, oak pencil tray, and cream bud vase against neutral backgrounds with no text. The screenshots in this README show the running application.

## Author

Built by Santheesh S for the Thiranex Full Stack Development internship.

[GitHub profile](https://github.com/santheesh73)
