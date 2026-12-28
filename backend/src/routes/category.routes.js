import express from "express";
import { protect, authorize } from "../middleware/auth.middleware.js";
import { uploadImage, validateUploadedImage } from "../middleware/upload.middleware.js";
import {
  listCategoriesController,
  syncCategoriesController,
  getCategoryByIdController,
  createCategoryController,
  updateCategoryController,
  uploadCategoryImageController,
  deleteCategoryController,
} from "../controllers/category.controller.js";

const router = express.Router();

router.use(protect);

router.get("/", listCategoriesController);
router.post("/sync", authorize("admin"), syncCategoriesController);
router.get("/:id", getCategoryByIdController);
router.post("/", authorize("admin"), createCategoryController);
router.patch("/:id", authorize("admin"), updateCategoryController);
router.post(
  "/:id/image",
  authorize("admin"),
  uploadImage.single("image"),
  validateUploadedImage,
  uploadCategoryImageController
);
router.delete("/:id", authorize("admin"), deleteCategoryController);

export default router;
