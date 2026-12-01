import { Router } from "express";
import multer from "multer";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import { generateInvoiceSummary } from "../services/summary.js";

import {
  addTemporaryInvoice,
  getTemporaryInvoice,
  getAllTemporaryInvoices,
  removeTemporaryInvoice,
} from "../services/invoiceStore.js";

import { get, saveInvoice, deleteInvoice, UPLOAD_DIR } from "../db.js";

import { runPipeline, newSteps } from "../services/pipeline.js";
import cloudinary from "../config/cloudinary.js";

const router = Router();

const ALLOWED = ["application/pdf", "image/jpeg", "image/png"];

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),

    filename: (_req, file, cb) => {
      cb(
        null,
        crypto.randomUUID() + path.extname(file.originalname).toLowerCase(),
      );
    },
  }),

  limits: {
    fileSize: 10 * 1024 * 1024,
  },

  fileFilter: (_req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) {
      return cb(null, true);
    }

    cb(new Error("Only PDF, JPG or PNG files are allowed."));
  },
});

export const summary = (inv) => ({
  id: inv.id,
  invoiceNumber: inv.extracted?.invoiceNumber || inv.fileName,
  vendor: inv.extracted?.vendor || "—",
  amount: inv.extracted?.total ?? null,
  date: inv.extracted?.date || inv.createdAt?.slice(0, 10),
  status: inv.status,
  createdAt: inv.createdAt,
  progress: inv.progress,
  confidence: inv.confidence,
});

// Find invoice from MongoDB
const find = async (id) => {
  const db = await get();
  const savedInvoice = db.invoices.find((inv) => inv.id === id);

  const temporaryInvoice = getTemporaryInvoice(id);

  // Prefer the temporary invoice only while it is processing.
  if (temporaryInvoice?.status === "Processing") {
    return temporaryInvoice;
  }

  return savedInvoice || temporaryInvoice || null;
};
// GET: List invoices
router.get("/", async (req, res, next) => {
  try {
    const { status = "", q = "", page = 1, limit = 10 } = req.query;

    const db = await get();
    const term = String(q).trim().toLowerCase();

    // Combine approved invoices from MongoDB
    // with Processing and Review invoices from memory.
   const invoiceMap = new Map();

db.invoices.forEach((inv) => invoiceMap.set(inv.id, inv));

// Temporary records override older database copies.
getAllTemporaryInvoices().forEach((inv) => {
  invoiceMap.set(inv.id, inv);
});

let rows = [...invoiceMap.values()].sort(
  (a, b) =>
    new Date(b.createdAt).getTime() -
    new Date(a.createdAt).getTime(),
);

    if (status && status !== "All") {
      rows = rows.filter((inv) => inv.status === status);
    }

    if (term) {
      rows = rows.filter((inv) =>
        [
          inv.extracted?.invoiceNumber,
          inv.extracted?.vendor,
          String(inv.extracted?.total ?? ""),
          inv.fileName,
        ].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(term),
        ),
      );
    }

    const requestedLimit = Math.floor(Number(limit));
    const requestedPage = Math.floor(Number(page));

    const lim = Math.min(Math.max(requestedLimit || 10, 1), 100);
    const pages = Math.max(1, Math.ceil(rows.length / lim));
    const pg = Math.min(Math.max(requestedPage || 1, 1), pages);

    res.json({
      items: rows.slice((pg - 1) * lim, pg * lim).map(summary),
      total: rows.length,
      page: pg,
      pages,
    });
  } catch (error) {
    next(error);
  }
});

// GET: Individual invoice details
router.get("/:id", async (req, res, next) => {
  try {
    const inv = await find(req.params.id);

    if (!inv) {
      return res.status(404).json({ error: "Invoice not found" });
    }

    const { rawText, ...rest } = inv;

    res.json({
      ...rest,
      hasFile: !!inv.storedName,
    });
  } catch (error) {
    next(error);
  }
});

// GET: Original uploaded invoice file
// GET: Original uploaded invoice file
router.get("/:id/file", async (req, res, next) => {
  try {
    const inv = await find(req.params.id);

    if (!inv) {
      return res.status(404).json({
        error: "Invoice not found",
      });
    }

    // Prefer the original locally uploaded file.
    if (inv.storedName) {
      const filePath = path.join(UPLOAD_DIR, inv.storedName);

      if (fs.existsSync(filePath)) {
        return res.sendFile(path.resolve(filePath));
      }
    }

    // Fall back to Cloudinary if the local file is unavailable.
    if (inv.cloudinaryUrl) {
      return res.redirect(inv.cloudinaryUrl);
    }

    return res.status(404).json({
      error: "Invoice file not found.",
    });
  } catch (error) {
    next(error);
  }
});

// POST: Upload a new invoice
router.post("/", upload.single("file"), async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      error: 'Please attach a file (field name "file").',
    });
  }

  const inv = {
    id: crypto.randomUUID(),
    fileName: req.file.originalname,
    storedName: req.file.filename,
    mimeType: req.file.mimetype,

    status: "Processing",
    createdAt: new Date().toISOString(),
    progress: 0,
    steps: newSteps(),

    extracted: {},
    po: { found: false },
    comparison: null,
    issues: [],
    confidence: null,
    decision: null,
  };

  try {
    // Upload invoice document to Cloudinary
    const cloudinaryResult = await cloudinary.uploader.upload(req.file.path, {
      resource_type: "auto",
      folder: "invoice-ai",
    });

    inv.cloudinaryUrl = cloudinaryResult.secure_url;
    inv.cloudinaryPublicId = cloudinaryResult.public_id;
    inv.cloudinaryResourceType = cloudinaryResult.resource_type;

    // Store temporarily instead of MongoDB
    // Save initial invoice record in MongoDB.
await saveInvoice(inv);

// Keep a temporary copy while processing.
addTemporaryInvoice(inv);
try {
  await saveInvoice(inv);
} catch (saveError) {
  console.error(
    "Failed to save invoice after pipeline error:",
    saveError.message,
  );
}

    // Start processing in the background
    runPipeline(inv).catch((error) => {
      console.error("Unexpected pipeline error:", error);
    });

    res.status(201).json({
      message: "Invoice uploaded successfully. Processing started.",
      id: inv.id,
      status: inv.status,
    });
  } catch (error) {
    fs.unlink(req.file.path, () => {});
    next(error);
  }
});

// POST: Manually approve or reject an invoice
router.post("/:id/decision", async (req, res, next) => {
  try {
    const inv = await find(req.params.id);

    if (!inv) {
      return res.status(404).json({
        error: "Invoice not found",
      });
    }

    if (inv.status === "Processing") {
      return res.status(409).json({
        error: "Please wait until invoice processing is complete.",
      });
    }

    // Prevent a second decision.
    if (["Approved", "Rejected"].includes(inv.status)) {
      return res.status(409).json({
        error: `This invoice has already been ${inv.status.toLowerCase()}.`,
      });
    }

    const { decision, note = "" } = req.body || {};

    if (!["Approved", "Rejected"].includes(decision)) {
      return res.status(400).json({
        error: "decision must be Approved or Rejected",
      });
    }

    // Duplicate invoices cannot be approved.
    if (
      decision === "Approved" &&
      inv.issues?.some((issue) => issue.code === "DUPLICATE")
    ) {
      return res.status(409).json({
        error: "Duplicate invoices cannot be approved.",
      });
    }

    const previousStatus = inv.status;
    const previousDecision = inv.decision;

    inv.status = decision;

    inv.decision = {
      by: "Manual Reviewer",
      note: String(note).slice(0, 500),
      at: new Date().toISOString(),
    };

    // Regenerate AI summary after manual decision
    try {
      inv.aiSummary = await generateInvoiceSummary(inv);
    } catch (error) {
      console.error("Manual decision summary failed:", error.message);

      inv.aiSummary =
        "AI summary could not be generated. Please review the decision details.";
    }

    // APPROVED: Save permanently in MongoDB.
    if (decision === "Approved") {
      try {
        await saveInvoice(inv);
        removeTemporaryInvoice(inv.id);
      } catch (error) {
        inv.status = previousStatus;
        inv.decision = previousDecision;
        throw error;
      }

      console.log("Manually approved invoice saved to MongoDB.");
    }

    // REJECTED: Do not save in MongoDB.
    else {
      await deleteInvoice(inv.id);
      removeTemporaryInvoice(inv.id);

      // Delete the document from Cloudinary.
      if (inv.cloudinaryPublicId) {
        try {
          await cloudinary.uploader.destroy(inv.cloudinaryPublicId, {
            resource_type: inv.cloudinaryResourceType || "image",
          });
        } catch (error) {
          console.error("Cloudinary deletion failed:", error.message);
        }
      }

      // Delete the local uploaded file.
      if (inv.storedName) {
        const filePath = path.join(UPLOAD_DIR, inv.storedName);

        fs.unlink(filePath, (error) => {
          if (error && error.code !== "ENOENT") {
            console.error("Local file deletion failed:", error.message);
          }
        });
      }

      console.log("Rejected invoice removed without MongoDB storage.");
    }

    const { rawText, ...response } = inv;
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// DELETE: Remove an invoice and its uploaded file
router.delete("/:id", async (req, res, next) => {
  try {
    const inv = await find(req.params.id);

    if (!inv) {
      return res.status(404).json({
        error: "Invoice not found",
      });
    }

    if (inv.status === "Processing") {
      return res.status(409).json({
        error: "Please wait until invoice processing is complete.",
      });
    }

    if (["Approved", "Rejected"].includes(inv.status)) {
      return res.status(409).json({
        error: `This invoice has already been ${inv.status.toLowerCase()}.`,
      });
    }

    // Delete from MongoDB.
    await deleteInvoice(inv.id);

    // Remove any temporary copy.
    removeTemporaryInvoice(inv.id);

    // Delete from Cloudinary.
    if (inv.cloudinaryPublicId) {
      await cloudinary.uploader.destroy(inv.cloudinaryPublicId, {
        resource_type: inv.cloudinaryResourceType || "image",
      });
    }

    // Delete local uploaded file.
    if (inv.storedName) {
      const filePath = path.join(UPLOAD_DIR, inv.storedName);

      fs.unlink(filePath, (error) => {
        if (error && error.code !== "ENOENT") {
          console.error("Uploaded file deletion failed:", error.message);
        }
      });
    }

    res.json({
      ok: true,
      message: "Invoice deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
});

export default router;
