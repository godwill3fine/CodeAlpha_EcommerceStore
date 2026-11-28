import { Router } from "express";

import { getHealth } from "../controllers/health.controller.js";
import { listProducts, getProduct } from "../controllers/product.controller.js";
import { summarizeCart } from "../controllers/cart.controller.js";

import { AppError } from "../middleware/error.middleware.js";

const router = Router();

router.get("/health", getHealth);
router.get("/products", listProducts);
router.get("/products/:id", getProduct);
router.post("/cart/summary", summarizeCart);


export default router;


