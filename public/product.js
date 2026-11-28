const statusMsg = document.getElementById("status");
const retryBtn = document.getElementById("retry-btn");
const productArticle = document.getElementById("product-detail");
const productMedia = document.getElementById("product-media");
const productTitle = document.getElementById("product-title");
const productPrice = document.getElementById("product-price");
const productStock =document.getElementById("product-stock");
const productDescription = document.getElementById("product-description");
const productBrand = document.getElementById("product-brand");

let quantity = 1;
let maxQuantity = 1;

const increase = document.getElementById("quantity-increase");
const decrease = document.getElementById("quantity-decrease");
const output = document.getElementById("quantity");
const addToCartBtn = document.getElementById("add-to-cart-btn");

function updateQuantity() {
    output.textContent = quantity;
    decrease.disabled = quantity <= 1;
    increase.disabled = quantity >= maxQuantity;
}

increase.addEventListener("click", () => {
    quantity++;
    updateQuantity();
});

decrease.addEventListener("click", () => {
    quantity--;
    updateQuantity();
});
addToCartBtn.addEventListener("click", async () => {
    await addToCart(Number(id), quantity);
    
});


const params = new URLSearchParams(window.location.search);
const id =params.get("id");


async function loadProduct() {
    if(!id) {
        statusMsg.textContent = "Product not found.";
        retryBtn.hidden = true;
        productArticle.hidden = true;
        return;
    }

    statusMsg.textContent = "Loading product...";
    retryBtn.hidden = true;
    productArticle.hidden = true;

    try {
        const response = await fetch(`/api/products/${encodeURIComponent(id)}`);

        if(response.status === 400 || response.status === 404) {
            statusMsg.textContent = "Product not found.";
            return;
        }

        if(!response.ok){
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const result = await response.json();
        renderProduct(result.data);
    } catch(err) {
        console.error("Failed to load product.", err);
        statusMsg.textContent = "We are having trouble loading this product right now.";
        retryBtn.hidden = false;
    }
}

function renderProduct(product) {
    statusMsg.textContent = "";
    productArticle.hidden = false;
    document.title = product.title;

    productMedia.replaceChildren();

    if(product.imageUrl !== null) {
        const img = document.createElement("img");
        img.src = product.imageUrl;
        img.alt = product.altText || "";
        img.loading = "lazy";
        img.addEventListener("error", () => img.remove());
        productMedia.appendChild(img);
    }

    productBrand.textContent = product.brand || "";
    productTitle.textContent = product.title;
    productPrice.textContent = "$" + product.price;
    productDescription.textContent = product.description || "";
    
    if(product.stockQuantity < 1) {
        productStock.className = "stock out-of-stock";
        productStock.textContent = "Out of stock";
    } else {
        productStock.className = "stock in-stock";
        productStock.textContent = "In stock";
    }

    maxQuantity = product.stockQuantity;
    quantity = product.stockQuantity === 0 ? 0 : 1;
    updateQuantity();

    addToCartBtn.disabled = product.stockQuantity < 1;
}

retryBtn.addEventListener("click", loadProduct);

loadProduct();