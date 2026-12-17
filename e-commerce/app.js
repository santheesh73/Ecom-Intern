import { $, $$, api, closeDialogs, esc, formatDate, message, money, openDialog, runForm, sessionDialog } from "/shared/ui.js";

const cartDialog = $("#cart");
const orderDialog = $("#order-dialog");
const adminDialog = $("#admin-dialog");
const editor = $("#product-editor");
const orderStates = ["Placed", "Processing", "Shipped", "Delivered"];
const state = { products: [], category: "", user: null, cart: readCart(), returnToCart: false, editing: null };
let toastTimer;
let checkout = {};

function readCart() {
  try {
    const value = JSON.parse(localStorage.getItem("fieldwork-cart") || "{}");
    return Object.fromEntries(Object.entries(value).filter(([key, quantity]) => /^\d+$/.test(key) && Number.isInteger(quantity) && quantity > 0 && quantity <= 99));
  } catch {
    return {};
  }
}

function updateCart(id, quantity) {
  if (quantity > 0) state.cart[id] = quantity;
  else delete state.cart[id];
  try { localStorage.setItem("fieldwork-cart", JSON.stringify(state.cart)); } catch { /* Cart stays in memory. */ }
  $("#bag-count").textContent = Object.values(state.cart).reduce((total, value) => total + value, 0);
}

function notify(value) {
  message($("#toast"), value);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => message($("#toast")), 3000);
}

function renderProducts() {
  const sort = $("#sort").value;
  const products = state.products.filter(item => !state.category || item.category === state.category);
  if (sort === "low") products.sort((a, b) => a.price - b.price);
  if (sort === "high") products.sort((a, b) => b.price - a.price);
  $("#product-count").textContent = `${products.length} ${products.length === 1 ? "product" : "products"}`;
  $("#products").innerHTML = products.map(item => `<article class="product">
    <div class="product-image photo-${item.image}" role="img" aria-label="${esc(item.name)}"></div>
    <div class="product-top"><h3>${esc(item.name)}</h3><strong>${money(item.price)}</strong></div>
    <p>${esc(item.description)}</p>
    <button class="secondary" data-add="${item.id}" ${item.stock ? "" : "disabled"}>${item.stock ? "Add to bag" : "Sold out"}</button>
  </article>`).join("") || "<p>No products in this category.</p>";
  $$("[data-category]").forEach(button => button.setAttribute("aria-pressed", button.dataset.category === state.category));
}

async function loadProducts() {
  state.products = await api("/shop/products");
  renderProducts();
}

function renderCart() {
  let total = 0;
  let valid = true;
  const entries = Object.entries(state.cart);
  const items = entries.map(([id, quantity]) => {
    const product = state.products.find(item => item.id === Number(id));
    const available = product?.stock ?? 0;
    if (available < quantity) valid = false;
    if (product) total += product.price * quantity;
    return `<div class="cart-item"><div><b>${esc(product?.name ?? "Unavailable product")}</b>
      <div class="quiet">${available >= quantity ? money(product.price) : `Available stock: ${available}`}</div></div>
      <div class="cart-actions">
        <input type="number" min="1" max="${Math.min(99, Math.max(available, 1))}" value="${quantity}" data-quantity="${id}" aria-label="Quantity for ${esc(product?.name ?? "unavailable product")}" ${available ? "" : "disabled"}>
        <button type="button" class="text-button" data-remove="${id}">Remove</button>
      </div></div>`;
  });
  $("#cart-items").innerHTML = items.join("") || "<p>Your bag is empty.</p>";
  $("#cart-total").textContent = entries.length ? `Total ${money(total)}` : "";
  $("#address-row").hidden = !entries.length || !state.user;
  $("textarea", cartDialog).required = Boolean(entries.length && state.user);
  $("#checkout-note").hidden = !entries.length;
  $("#checkout").hidden = !entries.length;
  $("#checkout").disabled = !valid;
  $("#checkout").textContent = state.user ? "Place demo order" : "Sign in to check out";
}

function setUser(user) {
  state.user = user;
  checkout = {};
  $("#login").textContent = user ? "Sign out" : "Sign in";
  $("#orders").hidden = !user;
  $("#admin").hidden = user?.role !== "admin";
  if (state.returnToCart) {
    state.returnToCart = false;
    renderCart();
    openDialog(cartDialog);
  }
}

async function showOrders(note = "") {
  message($("#order-note"), note);
  $("#order-list").textContent = "Loading orders…";
  openDialog(orderDialog);
  try {
    const orders = await api("/shop/orders");
    $("#order-list").innerHTML = orders.map(order => `<article class="order">
      <div class="order-heading"><b>Order #${order.id}</b><time>${formatDate(order.created_at)}</time><span class="status">${esc(order.status)}</span></div>
      <ul>${order.items.map(item => `<li>${esc(item.name)} × ${item.quantity}</li>`).join("")}</ul>
      <p><b>${money(order.total)}</b></p></article>`).join("") || "<p>No orders yet.</p>";
  } catch (error) {
    message($("#order-note"), error.message);
    $("#order-list").textContent = "";
  }
}

async function loadAdmin() {
  const [products, orders] = await Promise.all([api("/shop/admin/products"), api("/shop/admin/orders")]);
  $("#admin-products").innerHTML = products.map(item => `<div class="admin-product">
    <div><b>${esc(item.name)}</b><div class="quiet">${money(item.price)} · ${item.stock} in stock</div></div>
    <div class="admin-actions"><button class="text-button" data-edit="${item.id}">Edit</button><button class="text-button" data-delete="${item.id}">Remove</button></div>
  </div>`).join("") || "<p>No active products.</p>";
  $("#admin-orders").innerHTML = orders.map(order => `<article class="order">
    <div class="order-heading"><b>#${order.id} · ${esc(order.customer)}</b><strong>${money(order.total)}</strong></div>
    <p class="quiet">${esc(order.address)}</p>
    <ul>${order.items.map(item => `<li>${esc(item.name)} × ${item.quantity}</li>`).join("")}</ul>
    <select aria-label="Status for order ${order.id}" data-order="${order.id}">${orderStates.map(status =>
      `<option ${order.status === status ? "selected" : ""}>${status}</option>`).join("")}</select>
  </article>`).join("") || "<p>No orders yet.</p>";
}

function editProduct(product) {
  const form = $("form", editor);
  form.reset();
  message($("[data-error]", editor));
  state.editing = product?.id ?? null;
  $("#editor-title").textContent = product ? "Edit product" : "Add product";
  if (product) {
    for (const key of ["name", "description", "category", "stock", "image"]) form.elements[key].value = product[key];
    form.elements.price.value = (product.price / 100).toFixed(2);
  }
  openDialog(editor);
}

const openAuth = sessionDialog($("#auth"), setUser);
closeDialogs();
$("#auth").addEventListener("close", () => { state.returnToCart = false; });
$("#login").addEventListener("click", async () => {
  if (!state.user) return openAuth();
  try {
    await api("/auth/logout", "POST");
    setUser(null);
  } catch (error) {
    notify(error.message);
  }
});
$("#sort").addEventListener("change", renderProducts);
$("#categories").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  state.category = button.dataset.category;
  renderProducts();
});
$("#products").addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (!button) return;
  const product = state.products.find(item => item.id === Number(button.dataset.add));
  const quantity = (state.cart[product.id] ?? 0) + 1;
  if (quantity > Math.min(product.stock, 99)) return notify("You’ve reached the available quantity.");
  updateCart(product.id, quantity);
  notify(`Added ${product.name} to your bag.`);
});
$("#bag").addEventListener("click", () => {
  message($("[data-error]", cartDialog));
  renderCart();
  openDialog(cartDialog);
});
$("#cart-items").addEventListener("click", event => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  updateCart(button.dataset.remove, 0);
  renderCart();
});
$("#cart-items").addEventListener("change", event => {
  const field = event.target.closest("[data-quantity]");
  if (!field) return;
  updateCart(field.dataset.quantity, Math.min(Number(field.max), Math.max(1, Math.floor(Number(field.value)) || 1)));
  renderCart();
  $(`[data-quantity="${field.dataset.quantity}"]`)?.focus();
});
$("form", cartDialog).addEventListener("submit", event => runForm(event, async data => {
  if (!state.user) {
    state.returnToCart = true;
    cartDialog.close();
    openAuth();
    return;
  }
  const items = Object.entries(state.cart).map(([id, quantity]) => ({ id: Number(id), quantity }));
  const payload = JSON.stringify({ address: data.address, items });
  if (checkout.payload !== payload) checkout = { payload, key: crypto.randomUUID() };
  const order = await api("/shop/orders", "POST", { address: data.address, items, request_id: checkout.key });
  checkout = {};
  Object.keys(state.cart).forEach(id => updateCart(id, 0));
  $("form", cartDialog).reset();
  cartDialog.close();
  await showOrders(`Order #${order.id} placed.`);
  await loadProducts().catch(error => message($("#page-error"), error.message));
}));
$("#orders").addEventListener("click", () => showOrders());
$("#admin").addEventListener("click", async () => {
  openDialog(adminDialog);
  message($("#admin-error"));
  try { await loadAdmin(); } catch (error) { message($("#admin-error"), error.message); }
});
$("#add-product").addEventListener("click", () => editProduct(null));
$("#admin-products").addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  try {
    if (button.dataset.edit) {
      editProduct(state.products.find(item => item.id === Number(button.dataset.edit)));
      return;
    }
    if (button.dataset.delete && confirm("Remove this product from the catalog?")) {
      await api(`/shop/admin/products/${button.dataset.delete}`, "DELETE");
      await Promise.all([loadProducts(), loadAdmin()]);
    }
  } catch (error) {
    message($("#admin-error"), error.message);
  }
});
$("#admin-orders").addEventListener("change", async event => {
  const select = event.target.closest("[data-order]");
  if (!select) return;
  select.disabled = true;
  message($("#admin-error"));
  try {
    await api(`/shop/admin/orders/${select.dataset.order}`, "PATCH", { status: select.value });
  } catch (error) {
    message($("#admin-error"), error.message);
    await loadAdmin().catch(() => {});
  } finally {
    select.disabled = false;
  }
});
$("form", editor).addEventListener("submit", event => runForm(event, async data => {
  const item = { ...data, price: Math.round(Number(data.price) * 100), stock: Number(data.stock), image: Number(data.image) };
  const id = state.editing;
  await api(id ? `/shop/admin/products/${id}` : "/shop/admin/products", id ? "PUT" : "POST", item);
  editor.close();
  await Promise.all([loadProducts(), loadAdmin()]).catch(error => message($("#admin-error"), error.message));
}));
$("#bag-count").textContent = Object.values(state.cart).reduce((total, value) => total + value, 0);
Promise.all([loadProducts(), api("/auth/me").then(({ user }) => setUser(user))])
  .catch(error => message($("#page-error"), error.message));
