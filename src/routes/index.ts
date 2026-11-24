import { Router } from "express";

import { getHealth } from "../controllers/health.controller.js";
import { listProducts } from "../controllers/product.controller.js";

import { AppError } from "../middleware/error.middleware.js";

const router = Router();

router.get("/health", getHealth);
router.get("/products", listProducts);


export default router;


