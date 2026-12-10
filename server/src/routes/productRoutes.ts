import { Router } from "express";
import {
  getProductById,
  getProductFacets,
  getProducts,
} from "../controllers/productController";

const router = Router();

router.get("/", getProducts);
// Before "/:id", otherwise "facets" would be read as a product id.
router.get("/facets", getProductFacets);
router.get("/:id", getProductById);

export default router;
