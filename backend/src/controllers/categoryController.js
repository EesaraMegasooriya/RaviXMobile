import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

const createSlug = (value) =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const getCategories = async (req, res, next) => {
  try {
    const [categories, counts] = await Promise.all([
      Category.find().sort({ name: 1 }),
      // One grouped count instead of one query per category.
      Product.aggregate([
        { $match: req.admin ? {} : { isActive: true } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
    ]);
    const countByName = new Map(counts.map(({ _id, count }) => [_id, count]));

    return res.status(200).json({
      success: true,
      categories: categories.map((category) => ({
        ...category.toObject(),
        productCount: countByName.get(category.name) || 0,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Category name is required.",
      });
    }

    const slug = createSlug(name);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid category name.",
      });
    }

    const existingCategory = await Category.findOne({
      slug,
    });

    if (existingCategory) {
      return res.status(409).json({
        success: false,
        message: "This category already exists.",
      });
    }

    const category = await Category.create({
      name,
      slug,
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully.",
      category,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    const assignedProducts = await Product.countDocuments({
      category: category.name,
    });

    if (assignedProducts > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete this category because ${assignedProducts} product${
          assignedProducts === 1 ? " is" : "s are"
        } using it.`,
      });
    }

    await category.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
// Renaming also moves every product to the new name, because products store
// their category by name.
export const renameCategory = async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const slug = createSlug(name);
    if (!name || !slug) return res.status(400).json({ success: false, message: "Enter a valid category name." });
    if (name.length > 50) return res.status(400).json({ success: false, message: "Category name cannot exceed 50 characters." });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ success: false, message: "Category not found." });

    const category = await Category.findById(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found." });
    const duplicate = await Category.findOne({ slug, _id: { $ne: category._id } });
    if (duplicate) return res.status(409).json({ success: false, message: "Another category already uses this name." });

    const oldName = category.name;
    category.name = name;
    category.slug = slug;
    await category.save();
    const moved = oldName === name ? { modifiedCount: 0 } : await Product.updateMany({ category: oldName }, { $set: { category: name } });

    return res.status(200).json({
      success: true,
      message: "Category renamed.",
      category,
      productsUpdated: moved.modifiedCount || 0,
    });
  } catch (error) {
    next(error);
  }
};
