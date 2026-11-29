const STORE_NAME = "CircuitLine";

function setPageTitle(title) {
    document.title = title ? title + " | " + STORE_NAME : STORE_NAME;
}

function renderBrand() {
    const header = document.querySelector("header");
    if (!header || header.querySelector(".brand")) {
        return;
    }
    const brand = document.createElement("a");
    brand.className = "brand";
    brand.href = "/";
    brand.textContent = STORE_NAME;
    header.prepend(brand);
}

let currentUser = null;

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    });

    let body = null;
    if (response.status !== 204) {
        try {
            body = await response.json();
        } catch {
            body = null;
        }
    }

    return { ok: response.ok, status: response.status, body };
}

async function loadCurrentUser() {
    try {
        const result = await apiRequest("/api/auth/me");
        currentUser = result.ok ? result.body.data.user : null;
    } catch {
        currentUser = null;
    }
    return currentUser;
}

async function logout() {
    try {
        await apiRequest("/api/auth/logout", { method: "POST" });
    } finally {
        currentUser = null;
        window.location.href = "/";
    }
}

function loginUrl() {
    const here = window.location.pathname + window.location.search;
    return "/login.html?next=" + encodeURIComponent(here);
}

function redirectToLogin() {
    window.location.href = loginUrl();
}

function renderAuthNav() {
    const nav = document.getElementById("auth-nav");
    if (!nav) {
        return;
    }
    nav.textContent = "";

    if (currentUser) {
                const orders = document.createElement("a");
        orders.className = "auth-link";
        orders.href = "/orders.html";
        orders.textContent = "My orders";

        const button = document.createElement("button");
        button.type = "button";
        button.className = "auth-link";
        button.textContent = "Log out";
        button.setAttribute("aria-label", "Log out " + currentUser.fullName);
        button.addEventListener("click", logout);

        nav.append(orders, button);
    } else {
        const link = document.createElement("a");
        link.className = "auth-link";
        link.href = loginUrl();
        link.textContent = "Log in";
        nav.append(link);
    }
}

async function initAuth() {
    await loadCurrentUser();
    renderAuthNav();
}

const authReady = initAuth();
setPageTitle(document.title);
renderBrand();

function getNextUrl() {
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\")) {
        return next;
    }
    return "/";
}

function clearFormErrors(form) {
    form.querySelectorAll("[data-error-for], [data-form-error]").forEach((el) => {
        el.textContent = "";
    });
    form.querySelectorAll("input").forEach((input) => {
        input.removeAttribute("aria-invalid");
    });
}

function showFieldError(form, field, message) {
    const error = form.querySelector(`[data-error-for="${field}"]`);
    if (error) {
        error.textContent = message;
    }
    const input = form.elements[field];
    if (input) {
        input.setAttribute("aria-invalid", "true");
    }
}

function showFormError(form, message) {
    const error = form.querySelector("[data-form-error]");
    if (error) {
        error.textContent = message;
    }
}

function showServerError(form, result) {
    const error = result.body && result.body.error;

    if (error && error.details && typeof error.details === "object") {
        let shown = 0;
        for (const [field, message] of Object.entries(error.details)) {
            if (form.elements[field]) {
                showFieldError(form, field, message);
                shown++;
            }
        }
        if (shown > 0) {
            return;
        }
    }

    showFormError(form, error && error.message ? error.message : "Something went wrong. Please try again.");
}
