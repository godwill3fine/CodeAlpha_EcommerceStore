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

    for (let product of products) {
        const productCard = document.createElement("li");
        productCard.className = "product-card";

        if(product.imageUrl !== null) {
            const img = document.createElement("img");
            img.src = product.imageUrl;
            img.alt = product.altText || "";
            productCard.appendChild(img);
        }

        const title = document.createElement("h2");
        title.textContent = product.title;
        productCard.appendChild(title);

        if(product.brand !== null){
            const brand = document.createElement("p");
            brand.textContent = product.brand;
            productCard.appendChild(brand);
        }

        const price = document.createElement("p");
        price.textContent = "$" + product.price;
        productCard.appendChild(price);

        const stock = document.createElement("p");
        if(product.stockQuantity > 0) {
            stock.textContent = "In stock";
        } else {
            stock.textContent = "Out of stock";
        }
        productCard.appendChild(stock);

        grid.appendChild(productCard);
    }
    
}

function setStatus (text){
    statusEl.textContent = text;
    
}

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    currentSearch = searchInput.value.trim();
    currentPage = 1;
    loadProducts();
});

function renderPagination(pagination) {
    page.textContent = `Page ${pagination.page} of ${pagination.totalPages}`;
        previousBtn.disabled =  pagination.page <= 1;
        nextBtn.disabled = pagination.page >= pagination.totalPages;
        pageNav.hidden = pagination.totalPages <= 1;
}

previousBtn.addEventListener("click", () => {
    currentPage--;
    loadProducts();
    window.scrollTo({ top: 0 });
});

nextBtn.addEventListener("click", () => {
    currentPage++;
    loadProducts();
    window.scrollTo({ top: 0 });
});

async function loadProducts() {

    try {
        
        const params = new URLSearchParams();
        if(currentSearch !== "") {
            params.set("search", currentSearch);
        }
        params.set("page", currentPage);

        setStatus("Loading products...");
        retryBtn.hidden = true;
        previousBtn.disabled = true;
        nextBtn.disabled = true;

        const response = await fetch("/api/products?" + params.toString());

        if(!response.ok){
            throw new Error (`HTTP Error: ${response.status}`);
        }

        const result = await response.json();
        renderProducts(result.data);
        renderPagination(result.pagination);
        if(result.data.length) {
            setStatus("");
        } else {
            setStatus("No products found.")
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


loadProducts()