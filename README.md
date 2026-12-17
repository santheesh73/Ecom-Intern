# Fieldwork · E-Commerce Web Application

Fieldwork is a responsive home-goods store with a catalog, browser-persisted cart, demo checkout, order tracking, and an administrator interface.

## Run locally

In the folder containing `run.py`, run `python run.py` with Python 3.10 or later. Open [Fieldwork](http://127.0.0.1:8000/shop/) in Chrome. The first startup creates and seeds a local SQLite database. No additional packages are required.

## Customer walkthrough

Browse or sort the product catalog and add a product to your bag. Create an account, open the bag, enter a sample shipping address, and place a demo order. **Orders** shows the order and any status changes. The bag uses browser storage. The server prices orders from the catalog and updates inventory in the same SQLite transaction as order creation.

## Administrator walkthrough

1. Register an account using any valid-format test email.
2. Run `python run.py --admin admin@example.com`, replacing the email with the one just registered. Run the command in the same folder and use the same `--db` argument if you changed the default database path.
3. Refresh and open **Admin**. Add, edit, or remove catalog items and change order status. Use a second account to verify that customers cannot open these tools.

Checkout is a local simulation. No payment service collects funds or payment details.

## Catalog photography

The six product photos are included in `catalog.png`. They were generated as a single three-column by two-row contact sheet using the built-in image generation tool. The prompt specified centered studio photos of a sage stoneware mug, olive linen notebook, amber glass candle, ivory tea towel, oak pencil tray, and cream bud vase with neutral backgrounds and no text.
