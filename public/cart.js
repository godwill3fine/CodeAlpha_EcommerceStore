const CART_KEY = "cart";

function loadCart(){
    try{
        const raw = localStorage.getItem(CART_KEY);
        if(raw === null) return [];
        const parsed = JSON.parse(raw);
        if(!Array.isArray(parsed)) return [];

        return parsed.filter((entry) => 
            entry !== null &&
            Number.isInteger(entry.productId) && entry.productId >= 1 &&
            Number.isInteger(entry.quantity) && entry.quantity >= 1
        );
    } catch {
        return [];
    }
}

function saveCart(items) {
    try{
        localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
        console.error("Could not save cart");
    }
}

async function requestCartSummary(items) {
    try {
        const response = await fetch("/api/cart/summary", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items }),
        });
        const body = await response.json();
        return response.ok ? { ok: true, summary: body.data } : { ok: false, status: response.status, error: body.error };

    } catch (err){
        return {
            ok: false,
            status: 0,
            error: { code: "NETWORK_ERROR", message: "Could not reach the server. Please try again." }
        }
    }
}

function cartErrorMessage(error) {
    if (error && error.details) {
        return Object.values(error.details).join(" ");
    }
    if (error && error.message) {
        return error.message;
    }
    return "Something went wrong with your cart.";
}

const CART_PANEL_HTML = `
    <div id="cart-overlay"></div>
    <aside id="cart-panel" aria-label="Shopping cart">
        <div class="cart-header">
            <h2>Your cart</h2>
            <button type="button" id="cart-close" aria-label="Close cart">&times;</button>
        </div>
        <p id="cart-message" role="alert" hidden></p>
        <p id="cart-empty">Your cart is empty.</p>
        <ul id="cart-items"></ul>
        <div class="cart-footer">
            <p class="cart-subtotal"><span>Subtotal</span> <strong id="cart-subtotal">$0.00</strong></p>
        </div>
    </aside>
    <div id="cart-toast" role="alert"></div>
`;

document.body.insertAdjacentHTML("beforeend", CART_PANEL_HTML);

const cartToggle = document.getElementById("cart-toggle");
const cartPanel = document.getElementById("cart-panel");
const cartOverlay = document.getElementById("cart-overlay");
const cartClose = document.getElementById("cart-close");
const cartItemsList = document.getElementById("cart-items");
const cartEmpty = document.getElementById("cart-empty");
const cartSubtotal = document.getElementById("cart-subtotal");
const cartMessage = document.getElementById("cart-message");
const cartCount = document.getElementById("cart-count");
const cartToast = document.getElementById("cart-toast");

function openCart(){
    cartPanel.classList.add("is-open");
    cartOverlay.classList.add("is-open");
    cartToggle.setAttribute("aria-expanded", "true");
    cartClose.focus();
    document.body.classList.add("cart-open");
}
function closeCart() {
    cartPanel.classList.remove("is-open");
    cartOverlay.classList.remove("is-open");
    cartToggle.setAttribute("aria-expanded", "false");
    cartToggle.focus();
    document.body.classList.remove("cart-open");
}

cartToggle.addEventListener("click", openCart);
cartOverlay.addEventListener("click", closeCart);
cartClose.addEventListener("click", closeCart);
document.addEventListener("keydown", (event) => {
    if(event.key === "Escape" && cartPanel.classList.contains("is-open")){
        closeCart();
    }
})

function renderCartSummary(summary) {
    cartItemsList.replaceChildren();

    summary.items.forEach((item) => {
        cartItemsList.appendChild(buildCartLine(item));
    })
    cartEmpty.hidden = summary.items.length > 0;
    cartSubtotal.textContent = "$" + summary.subtotal;

    cartCount.textContent = summary.itemCount;
    cartCount.hidden = summary.itemCount === 0;

}

function buildCartLine(item) {

    // Line item
    const line = document.createElement("li");
    line.className = "cart-line";

    const media = document.createElement("div");
    media.className = "cart-line-media";
    if (item.imageUrl !== null) {
        const img = document.createElement("img");
        img.src = item.imageUrl;
        img.alt = item.altText || "";
        img.addEventListener("error", () => img.remove());
        media.appendChild(img);
    }
    line.appendChild(media);

    const info = document.createElement("div");
    info.className = "cart-line-info";

    // Title
    const title = document.createElement("a");
    title.className = "cart-line-title";
    title.href = "product.html?id=" + item.productId;
    title.textContent = item.title;
    info.appendChild(title);

    // Price 
    const price = document.createElement("p");
    price.className = "cart-line-price";
    price.textContent = "$" + item.unitPrice + " each";
    info.appendChild(price);

    // QUANTITY CONTROL
    const quantity = document.createElement("div");
    quantity.className = "quantity";
    // Decrease button
    const minus = document.createElement("button");
    minus.textContent = "-";
    minus.type = "button";
    minus.setAttribute("aria-label", "Decrease Quantity");
    quantity.appendChild(minus);
    minus.addEventListener("click", () => setCartQuantity(item.productId, item.quantity - 1));

    // Output
    const output = document.createElement("output");
    output.textContent = item.quantity;
    quantity.appendChild(output);

    // Increase button
    const plus = document.createElement("button");
    plus.textContent = "+";
    plus.type = "button";
    plus.setAttribute("aria-label", "Increase Quantity");
    quantity.appendChild(plus);
    plus.addEventListener("click", () => setCartQuantity(item.productId, item.quantity + 1));

    if(item.quantity <= 1){
        minus.disabled = true;
    }
    if(item.quantity >= item.stockQuantity) {
        plus.disabled = true;
    }

    info.appendChild(quantity);

    // Remove button
    const remove = document.createElement("button");
    remove.className = "cart-remove";
    remove.textContent = "Remove";
    remove.type = "button";
    info.appendChild(remove);
    remove.addEventListener("click", () => removeFromCart(item.productId));

    line.appendChild(info);

    // Total
    const lineTotal = document.createElement("p");
    lineTotal.className = "cart-line-total";
    lineTotal.textContent = "$" + item.lineTotal;
    line.appendChild(lineTotal);

    return line;
}

let cartEntries = loadCart();

function showCartMessage(text) {
    cartMessage.textContent = text;
    cartMessage.hidden = text === "";
}

let cartToastTimer;

function showToast(text) {
    cartToast.textContent = text;
    cartToast.classList.add("is-visible");
    clearTimeout(cartToastTimer);
    cartToastTimer = setTimeout(() => cartToast.classList.remove("is-visible"), 5000);
}

function notifyCart(text) {
    if (text === "") return;
    if (cartPanel.classList.contains("is-open")) {
        showCartMessage(text);
    } else {
        showToast(text);
    }
}

async function updateCart(newEntries){
    showCartMessage("");
    const result = await requestCartSummary(newEntries);
    if(result.ok){
        cartEntries = newEntries;
        saveCart(cartEntries);
        renderCartSummary(result.summary);
        return true;
    } else {
        notifyCart(cartErrorMessage(result.error));
        return false;
    }
}

async function addToCart(productId, quantity){
    const copy = cartEntries.map((entry) => ({ productId: entry.productId, quantity: entry.quantity }));
    const existing = copy.find((entry) => entry.productId === productId);
    if(existing){
        existing.quantity += quantity;
    } else {
        copy.push({ productId, quantity });
    }
    return updateCart(copy);
}

async function setCartQuantity(productId, quantity) {
    const copy = cartEntries.map((entry) => ({ productId: entry.productId, quantity: entry.quantity }));
    const existing = copy.find((entry) => entry.productId === productId);
    if (!existing) return false;
    existing.quantity = quantity;
    return updateCart(copy);
}

async function removeFromCart(productId){
    return updateCart(cartEntries.filter((entry) => entry.productId !== productId));
    
}

const EMPTY_SUMMARY = { items: [], subtotal: "0.00", itemCount: 0 };

async function refreshCart() {
    let notice = "";
    let result = cartEntries.length === 0 
        ? { ok: true, summary: EMPTY_SUMMARY } 
        : await requestCartSummary(cartEntries);
    for(let attempt=0; attempt<3 && !result.ok 
        && (result.status === 404 || result.status === 409); attempt++){
            cartEntries = await repairCart(cartEntries, result.error);
            saveCart(cartEntries);
            notice = "Your cart was updated because some items changed or are no longer available."
            result = cartEntries.length === 0
                ? { ok: true, summary: EMPTY_SUMMARY }
                : await requestCartSummary(cartEntries);
    }
    if(result.ok){
        renderCartSummary(result.summary);
        notifyCart(notice);
    } else {
        notifyCart(cartErrorMessage(result.error));
    }

}

refreshCart();

function problemIndexes(error) {
    const indexes = [];
    for (const key of Object.keys(error.details || {})) {
        const match = /^items\[(\d+)\]/.exec(key);
        if (match) indexes.push(Number(match[1]));
    }
    return indexes;
}

async function repairCart(entries, error){
    const bad = new Set(problemIndexes(error));
    const repaired = [];

    for(let i=0; i<entries.length; i++){
        const entry = entries[i];
        if(!bad.has(i)){
            repaired.push(entry);
            continue;
        }
        if(error.code === "PRODUCT_NOT_FOUND"){
            continue;
        }
        const response = await fetch(`/api/products/${entry.productId}`);
        if (!response.ok) continue;          
        const { data } = await response.json();
        if(data.stockQuantity >= 1){
            repaired.push({ productId: entry.productId, quantity: Math.min(entry.quantity, data.stockQuantity) });
        }
    }
    return repaired;
}
