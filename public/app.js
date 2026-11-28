const grid = document.getElementById("product-grid");
const statusEl = document.getElementById("status");
const retryBtn = document.getElementById("retry-btn");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const pageNav = document.getElementById("pagination");
const previousBtn = document.getElementById("prev-btn");
const nextBtn = document.getElementById("next-btn");
const page = document.getElementById("page-info");

let currentSearch = "";
let currentPage = 1;


function renderProducts(products) {
    grid.replaceChildren();


    for (const product of products) {
        const productCard = document.createElement("li");
        productCard.className = "product-card";
        if (product.stockQuantity <= 0) {
            productCard.classList.add("is-out-of-stock");
        }

        // The media box always exists, so the card keeps its shape.
        // If the image is missing or fails to load, the box shows a placeholder icon.
        const media = document.createElement("div");
        media.className = "product-media";
        if (product.imageUrl !== null) {
            const img = document.createElement("img");
            img.src = product.imageUrl;
            img.alt = product.altText || "";
            img.loading = "lazy";
            img.addEventListener("error", () => img.remove());
            media.appendChild(img);
        }
        productCard.appendChild(media);

        const body = document.createElement("div");
        body.className = "product-body";

        // Always created, even when the brand is null, so every card has the same layout.
        const brand = document.createElement("p");
        brand.className = "product-brand";
        brand.textContent = product.brand || "";
        body.appendChild(brand);

        const title = document.createElement("h2");
        title.className = "product-title";
            
        const link = document.createElement("a");
        link.href = "product.html?id=" + product.id;
        link.textContent = product.title;
        link.title = product.title;
            
        title.appendChild(link);
        body.appendChild(title);

        const meta = document.createElement("div");
        meta.className = "product-meta";

        const price = document.createElement("p");
        price.className = "product-price";
        price.textContent = "$" + product.price;
        meta.appendChild(price);

        const stock = document.createElement("p");
        stock.className = "stock";
        if (product.stockQuantity > 0) {
            stock.textContent = "In stock";
            stock.classList.add("in-stock");
        } else {
            stock.textContent = "Out of stock";
            stock.classList.add("out-of-stock");
        }
        meta.appendChild(stock);
        body.appendChild(meta);

        const addToCartBtn = document.createElement("button");
        addToCartBtn.type = "button";
        addToCartBtn.className = "add-to-cart";
        addToCartBtn.textContent = "Add to cart";
        addToCartBtn.disabled = product.stockQuantity <= 0;
        body.appendChild(addToCartBtn);
        addToCartBtn.addEventListener("click", async () => {
            await addToCart(product.id, 1);
            
        });

        productCard.appendChild(body);
        grid.appendChild(productCard);
    }
}

function setStatus(text) {
    statusEl.textContent = text;
}

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    currentSearch = searchInput.value.trim();
    currentPage = 1;
    updateURL();
    loadProducts();
});

function renderPagination(pagination) {
    page.textContent = `Page ${pagination.page} of ${pagination.totalPages}`;
    previousBtn.disabled = pagination.page <= 1;
    nextBtn.disabled = pagination.page >= pagination.totalPages;
    pageNav.hidden = pagination.totalPages <= 1;
}

previousBtn.addEventListener("click", () => {
    currentPage--;
    updateURL();
    loadProducts();
    window.scrollTo({ top: 0 });
});

nextBtn.addEventListener("click", () => {
    currentPage++;
    updateURL;
    loadProducts();
    window.scrollTo({ top: 0 });
});

function readStateFromURL() {
    const params = new URLSearchParams(window.location.search);

    currentSearch = params.get("search") ?? "";

    searchInput.value = currentSearch;

    const rawPage = Number(params.get("page"));
    currentPage = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage: 1;

}

function updateURL() {
    const params = new URLSearchParams();

    if(currentSearch) {
        params.set("search", currentSearch);
    }
    params.set("page", currentPage);
    
    history.pushState(null, "", "?" + params.toString());
}

window.addEventListener("popstate", () => {
    readStateFromURL();
    loadProducts();
});

async function loadProducts() {

    try {

        const params = new URLSearchParams();
        if (currentSearch !== "") {
            params.set("search", currentSearch);
        }
        params.set("page", currentPage);

        setStatus("Loading products...");
        retryBtn.hidden = true;
        previousBtn.disabled = true;
        nextBtn.disabled = true;

        const response = await fetch("/api/products?" + params.toString());

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const result = await response.json();
        renderProducts(result.data);
        renderPagination(result.pagination);
        if (result.data.length) {
            setStatus("");
        } else {
            setStatus("No products found.");
        }

    } catch (err) {
        console.error("Failed to load products", err);
        setStatus("We are having trouble loading products right now.");
        grid.replaceChildren();
        retryBtn.hidden = false;
        pageNav.hidden = true;
    }
}

retryBtn.addEventListener("click", loadProducts);

readStateFromURL()
loadProducts();