const statusMsg = document.getElementById("status");
const retryBtn = document.getElementById("retry-btn");
const ordersTitle = document.getElementById("orders-title");
const ordersBack = document.getElementById("orders-back");
const ordersList = document.getElementById("orders-list");
const orderDetail = document.getElementById("order-detail");

const orderId = new URLSearchParams(window.location.search).get("id");

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) {
        node.className = className;
    }
    if (text !== undefined) {
        node.textContent = text;
    }
    return node;
}

function money(value) {
    return "$" + value;
}

function formatDate(value) {
    return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function statusLabel(status) {
    return status.charAt(0).toUpperCase() + status.slice(1);
}

function showStatus(text, canRetry = false) {
    statusMsg.textContent = text;
    retryBtn.hidden = !canRetry;
}

function buildOrderCard(order) {
    const card = el("li", "order-card");

    const link = el("a", "order-card-link", "Order #" + order.id);
    link.href = "orders.html?id=" + order.id;

    const items = order.itemCount === 1 ? "1 item" : order.itemCount + " items";

    card.append(
        link,
        el("span", "order-status", statusLabel(order.status)),
        el("p", "order-card-date", formatDate(order.createdAt)),
        el("p", "order-card-items", items),
        el("p", "order-card-total", money(order.total))
    );
    return card;
}

function renderOrderList(orders) {
    ordersList.replaceChildren();

    if (orders.length === 0) {
        showStatus("You have not placed any orders yet.");
        return;
    }

    showStatus("");
    for (const order of orders) {
        ordersList.appendChild(buildOrderCard(order));
    }
    ordersList.hidden = false;
}

async function loadOrders() {
    ordersTitle.textContent = "My orders";
    setPageTitle("My orders")
    ordersList.hidden = true;
    orderDetail.hidden = true;
    showStatus("Loading your orders...");

    let result;
    try {
        result = await apiRequest("/api/orders");
    } catch {
        showStatus("We could not reach the server. Please try again.", true);
        return;
    }

    if (result.status === 401) {
        redirectToLogin();
        return;
    }
    if (!result.ok) {
        showStatus("We are having trouble loading your orders right now.", true);
        return;
    }

    renderOrderList(result.body.data);
}

function buildOrderItem(item) {
    const row = el("li", "order-item");
    row.append(
        el("span", "order-item-title", item.productTitle),
        el("span", "order-item-detail", item.quantity + " x " + money(item.unitPrice)),
        el("span", "order-item-total", money(item.subtotal))
    );
    return row;
}

function renderOrder(order) {
    setPageTitle("Order #" + order.id);
    ordersTitle.textContent = "Order #" + order.id;
    showStatus("");

    orderDetail.replaceChildren();
    orderDetail.appendChild(
        el("p", "order-meta", "Placed " + formatDate(order.createdAt) + " \u00b7 " + statusLabel(order.status))
    );

    const items = el("ul", "order-items");
    for (const item of order.items) {
        items.appendChild(buildOrderItem(item));
    }
    orderDetail.appendChild(items);

    const total = el("p", "order-total");
    total.append(el("span", "", "Total"), el("strong", "", money(order.total)));
    orderDetail.appendChild(total);

    const ship = order.shippingAddress;
    const shipping = el("section", "order-shipping");
    shipping.append(
        el("h2", "", "Shipped to"),
        el("p", "", ship.fullName),
        el("p", "", ship.address),
        el("p", "", ship.city + " " + ship.postalCode)
    );
    orderDetail.appendChild(shipping);

    orderDetail.hidden = false;
}

async function loadOrder(id) {
    ordersList.hidden = true;
    orderDetail.hidden = true;
    showStatus("Loading your order...");

    let result;
    try {
        result = await apiRequest("/api/orders/" + encodeURIComponent(id));
    } catch {
        showStatus("We could not reach the server. Please try again.", true);
        return;
    }

    if (result.status === 401) {
        redirectToLogin();
        return;
    }
    if (result.status === 400 || result.status === 404) {
        ordersTitle.textContent = "Order not found";
        showStatus("We could not find that order.");
        return;
    }
    if (!result.ok) {
        showStatus("We are having trouble loading this order right now.", true);
        return;
    }

    renderOrder(result.body.data);
}

async function start() {
    await authReady;
    if (!currentUser) {
        redirectToLogin();
        return;
    }

    if (orderId) {
        ordersBack.hidden = false;
        await loadOrder(orderId);
    } else {
        await loadOrders();
    }
}

retryBtn.addEventListener("click", start);
start();