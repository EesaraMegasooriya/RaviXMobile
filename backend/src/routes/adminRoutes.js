import { createReviewRateLimit } from "../middleware/reviewRateLimit.js";
import { getAdminSettings, updateSettings } from "../controllers/siteController.js";
import { deleteReview, replyToReview, deleteReviewReply, getAdminReviews, setReviewStatus } from "../controllers/reviewController.js";
import express from "express";

import { loginAdmin } from "../controllers/adminAuthController.js";

import {
  createProduct,
  deleteProduct,
  getAdminProducts,
  updateProduct,
  bulkUpdateProducts,
} from "../controllers/productController.js";

import {
  createCategory,
  deleteCategory,
  getCategories,
  renameCategory,
} from "../controllers/categoryController.js";

import { protectAdmin } from "../middleware/adminAuth.js";


const router = express.Router();

router.post("/login", createReviewRateLimit({ max: 15, message: "Too many login attempts. Please try again later." }), loginAdmin);
router.get("/settings", protectAdmin, getAdminSettings);
router.put("/settings", protectAdmin, updateSettings);
router.get("/reviews", protectAdmin, getAdminReviews);
router.patch("/reviews/:id/status", protectAdmin, setReviewStatus);
router.delete("/reviews/:id", protectAdmin, deleteReview);
router.put("/reviews/:id/reply", protectAdmin, replyToReview);
router.delete("/reviews/:id/reply", protectAdmin, deleteReviewReply);

/* Categories */

router.get(
  "/categories",
  protectAdmin,
  getCategories
);

router.post(
  "/categories",
  protectAdmin,
  createCategory
);

router.put("/categories/:id", protectAdmin, renameCategory);

router.delete(
  "/categories/:id",
  protectAdmin,
  deleteCategory
);

/* Products */

router.get(
  "/products",
  protectAdmin,
  getAdminProducts
);

router.post(
  "/products",
  protectAdmin,
  createProduct
);

router.post("/products/bulk", protectAdmin, bulkUpdateProducts);

router.put(
  "/products/:id",
  protectAdmin,
  updateProduct
);

router.delete(
  "/products/:id",
  protectAdmin,
  deleteProduct
);

export default router;