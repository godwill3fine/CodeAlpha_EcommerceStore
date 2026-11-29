try {
    localStorage.removeItem("cart");
} catch {
    // storage unavailable: nothing to clean up
}

const EMPTY_CART = { items: [], subtotal: "0.00", itemCount: 0 };

async function cartRequest(url, options = {}) {
    try {
        const result = await apiRequest(url, options);
        if (result.status === 401) {
            redirectToLogin();
            return { ok: false, status: 401, handled: true, body: null };
        }
        return result;
    } catch {
        return {
            ok: false,
            status: 0,
            body: { error: { code: "NETWORK_ERROR", message: "Could not reach the server. Please try again." } },
        };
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
            <h2 id="cart-title">Your cart</h2>
            <button type="button" id="cart-close" aria-label="Close cart">&times;</button>
        </div>
        <p id="cart-message" role="alert" hidden></p>

        <div id="cart-view" class="cart-view">
            <p id="cart-empty">Your cart is empty.</p>
            <ul id="cart-items"></ul>
            <div class="cart-footer">
                <p class="cart-subtotal"><span>Subtotal</span> <strong id="cart-subtotal">$0.00</strong></p>
                <button type="button" id="checkout-button" class="cart-checkout" disabled>Checkout</button>
            </div>
        </div>

        <form id="checkout-form" class="cart-view" hidden novalidate>
            <div class="checkout-fields">
                <p class="checkout-intro">Where should we send your order?</p>

                <div class="form-row">
                    <label for="checkout-name">Full name</label>
                    <input type="text" id="checkout-name" name="fullName" autocomplete="name" maxlength="100">
                    <p class="field-error" data-error-for="fullName" role="alert"></p>
                </div>

                <div class="form-row">
                    <label for="checkout-address">Address</label>
                    <input type="text" id="checkout-address" name="address" autocomplete="street-address" maxlength="255">
                    <p class="field-error" data-error-for="address" role="alert"></p>
                </div>

                <div class="form-row">
                    <label for="checkout-city">City</label>
                    <input type="text" id="checkout-city" name="city" autocomplete="address-level2" maxlength="100">
                    <p class="field-error" data-error-for="city" role="alert"></p>
                </div>

                <div class="form-row">
                    <label for="checkout-postal">Postal code</label>
                    <input type="text" id="checkout-postal" name="postalCode" autocomplete="postal-code" maxlength="20">
                    <p class="field-error" data-error-for="postalCode" role="alert"></p>
                </div>

                <p class="form-error" data-form-error role="alert"></p>
            </div>

            <div class="cart-footer">
                <p class="cart-subtotal"><span>Total</span> <strong id="checkout-total">$0.00</strong></p>
                <button type="submit" id="checkout-submit" class="cart-checkout">Place order</button>
                <button type="button" id="checkout-back" class="cart-link">Back to cart</button>
            </div>
        </form>

        <div id="order-confirmation" class="cart-view" hidden>
            <div class="order-confirmation-body">
                <h3>Thank you for your order</h3>
                <p>Your order number is <strong id="order-number"></strong>.</p>
                <p>Total: <strong id="order-total"></strong></p>
                <p class="order-note">No payment has been taken.</p>
            </div>
            <div class="cart-footer">
                <button type="button" id="order-continue" class="cart-checkout">Continue shopping</button>
                <a id="order-view" class="cart-link" href="/orders.html">View order details</a>
            </div>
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
const cartTitle = document.getElementById("cart-title");
const cartView = document.getElementById("cart-view");
const checkoutForm = document.getElementById("checkout-form");
const checkoutButton = document.getElementById("checkout-button");
const checkoutBack = document.getElementById("checkout-back");
const checkoutSubmit = document.getElementById("checkout-submit");
const checkoutTotal = document.getElementById("checkout-total");
const orderConfirmation = document.getElementById("order-confirmation");
const orderNumber = document.getElementById("order-number");
const orderTotal = document.getElementById("order-total");
const orderContinue = document.getElementById("order-continue");
const orderView = document.getElementById("order-view");

const CART_VIEWS = { cart: cartView, checkout: checkoutForm, confirmation: orderConfirmation };
const CART_TITLES = { cart: "Your cart", checkout: "Shipping details", confirmation: "Order placed" };

function showCartView(name) {
    for (const [viewName, element] of Object.entries(CART_VIEWS)) {
        element.hidden = viewName !== name;
    }
    cartTitle.textContent = CART_TITLES[name];
    showCartMessage("");
}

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

cartToggle.addEventListener("click", async () => {
    await authReady;
    if (!currentUser) {
        redirectToLogin();
        return;
    }
    showCartView("cart");
    openCart();
    refreshCart();
});
cartOverlay.addEventListener("click", closeCart);
cartClose.addEventListener("click", closeCart);
checkoutButton.addEventListener("click", () => {
    clearFormErrors(checkoutForm);
    if (checkoutForm.elements.fullName.value === "" && currentUser) {
        checkoutForm.elements.fullName.value = currentUser.fullName;
    }
    showCartView("checkout");
    checkoutForm.elements.fullName.focus();
});

checkoutBack.addEventListener("click", () => {
    showCartView("cart");
});

orderContinue.addEventListener("click", closeCart);

function validateCheckoutForm() {
    const problems = {};
    const read = (name) => checkoutForm.elements[name].value.trim();

    if (read("fullName") === "") {
        problems.fullName = "Enter the recipient's full name.";
    }
    if (read("address") === "") {
        problems.address = "Enter the street address.";
    }
    if (read("city") === "") {
        problems.city = "Enter the city.";
    }

    const postalCode = read("postalCode");
    if (postalCode === "") {
        problems.postalCode = "Enter the postal code.";
    } else if (!/^[A-Za-z0-9 -]{3,20}$/.test(postalCode)) {
        problems.postalCode = "Postal code must be 3 to 20 letters, numbers, spaces or hyphens.";
    }

    return problems;
}

function setCheckoutBusy(busy) {
    checkoutSubmit.disabled = busy;
    checkoutSubmit.textContent = busy ? "Placing order..." : "Place order";
    checkoutBack.disabled = busy;
    checkoutForm.setAttribute("aria-busy", String(busy));
}

function showCheckoutFieldErrors(details) {
    let shown = 0;
    for (const [key, message] of Object.entries(details)) {
        const field = key.replace(/^shippingAddress\./, "");
        if (checkoutForm.elements[field]) {
            showFieldError(checkoutForm, field, message);
            shown++;
        }
    }
    return shown > 0;
}

async function handleCheckoutResult(result) {
    if (result.ok) {
        const order = result.body.data;
        orderNumber.textContent = "#" + order.id;
        orderTotal.textContent = "$" + order.total;
        orderView.href = "/orders.html?id=" + order.id;
        renderCartSummary(EMPTY_CART);
        showCartView("confirmation");
        orderContinue.focus();
        return;
    }

    if (result.handled) {
        return;
    }

    const error = result.body && result.body.error;
    const code = error && error.code;

    if (code === "INSUFFICIENT_STOCK") {
        await refreshCart();
        showCartView("cart");
        showCartMessage(cartErrorMessage(error));
        return;
    }

    if (code === "EMPTY_CART") {
        await refreshCart();
        showCartView("cart");
        showCartMessage("Your cart is empty.");
        return;
    }

    if (error && error.details && showCheckoutFieldErrors(error.details)) {
        return;
    }

    showFormError(checkoutForm, error && error.message ? error.message : "Something went wrong. Please try again.");
}

checkoutForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearFormErrors(checkoutForm);

    const problems = validateCheckoutForm();
    const fields = Object.keys(problems);
    if (fields.length > 0) {
        for (const field of fields) {
            showFieldError(checkoutForm, field, problems[field]);
        }
        checkoutForm.elements[fields[0]].focus();
        return;
    }

    const read = (name) => checkoutForm.elements[name].value.trim();

    setCheckoutBusy(true);
    try {
        const result = await cartRequest("/api/orders", {
            method: "POST",
            body: JSON.stringify({
                shippingAddress: {
                    fullName: read("fullName"),
                    address: read("address"),
                    city: read("city"),
                    postalCode: read("postalCode"),
                },
            }),
        });
        await handleCheckoutResult(result);
    } finally {
        setCheckoutBusy(false);
    }
});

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
    checkoutButton.disabled = summary.items.length === 0;
    checkoutTotal.textContent = "$" + summary.subtotal;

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
    minus.addEventListener("click", () => setCartQuantity(item.cartItemId, item.quantity - 1));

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
    plus.addEventListener("click", () => setCartQuantity(item.cartItemId, item.quantity + 1));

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
    remove.addEventListener("click", () => removeFromCart(item.cartItemId));

    line.appendChild(info);

    // Total
    const lineTotal = document.createElement("p");
    lineTotal.className = "cart-line-total";
    lineTotal.textContent = "$" + item.lineTotal;
    line.appendChild(lineTotal);

    return line;
}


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

async function applyCartResult(result) {
    if (result.ok) {
        renderCartSummary(result.body.data);
        return true;
    }
    if (result.handled) {
        return false;
    }

    notifyCart(cartErrorMessage(result.body && result.body.error));
    if (result.status === 404) {
        await refreshCart();
    }
    return false;
}

async function addToCart(productId, quantity) {
    await authReady;
    if (!currentUser) {
        redirectToLogin();
        return false;
    }

    showCartMessage("");
    const result = await cartRequest("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity }),
    });
    return applyCartResult(result);
}

async function setCartQuantity(cartItemId, quantity) {
    showCartMessage("");
    const result = await cartRequest(`/api/cart/items/${cartItemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
    });
    return applyCartResult(result);
}

async function removeFromCart(cartItemId) {
    showCartMessage("");
    const result = await cartRequest(`/api/cart/items/${cartItemId}`, {
        method: "DELETE",
    });
    return applyCartResult(result);
}

async function refreshCart() {
    await authReady;
    if (!currentUser) {
        renderCartSummary(EMPTY_CART);
        return;
    }

    const result = await cartRequest("/api/cart");
    if (result.ok) {
        renderCartSummary(result.body.data);
    } else if (!result.handled) {
        notifyCart(cartErrorMessage(result.body && result.body.error));
    }
}

refreshCart();
