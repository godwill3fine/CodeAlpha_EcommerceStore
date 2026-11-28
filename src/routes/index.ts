import { Router } from "express";

import { getHealth } from "../controllers/health.controller.js";
import { listProducts, getProduct } from "../controllers/product.controller.js";
import { summarizeCart, viewCart, addCartItem, changeCartItem, deleteCartItem } from "../controllers/cart.controller.js";
import { register, login, logout, me } from "../controllers/auth.controller.js";

import { AppError } from "../middleware/error.middleware.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/health", getHealth);
router.get("/products", listProducts);
router.get("/products/:id", getProduct);
router.post("/cart/summary", summarizeCart);
router.post("/auth/register", register);
router.post("/auth/login", login);
router.post("/auth/logout", logout);
router.get("/auth/me",requireAuth, me);
router.get("/cart", requireAuth, viewCart);
router.post("/cart/items", requireAuth, addCartItem);
router.patch("/cart/items/:itemId", requireAuth, changeCartItem);
router.delete("/cart/items/:itemId", requireAuth, deleteCartItem);


export default router;


