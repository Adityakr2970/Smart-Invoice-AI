import {
  addTemporaryInvoice,
  removeTemporaryInvoice,
  getAllTemporaryInvoices,
} from "./invoiceStore.js";
import {
  get,
  saveInvoice,
  deleteInvoice,
  UPLOAD_DIR,
  STEP_DEFS,
} from "../db.js";
import { generateInvoiceSummary } from "./summary.js";

import { extractText } from "./ocr.js";
import { extractFields } from "./extract.js";
import { matchPO, validate, decide } from "./matching.js";

import path from "path";

// Create initial processing steps
export function newSteps() {
  return STEP_DEFS.map(([key, label]) => ({
    key,
    label,
    status: "pending",
    startedAt: null,
    completedAt: null,
    message: "",
  }));
}

// Update processing stage and save progress to MongoDB
async function mark(inv, key, status, message = "") {
  const step = inv.steps.find((s) => s.key === key);

  if (step) {
    step.status = status;
    step.message = message;

    if (status === "active") {
      step.startedAt = new Date().toISOString();
    }

    if (status === "done" || status === "failed") {
      step.completedAt = new Date().toISOString();
    }
  }

  const completed = inv.steps.filter((s) => s.status === "done").length;

  inv.progress = Math.round((completed / inv.steps.length) * 100);

  // Keep temporary copy for processing and duplicate detection.
  addTemporaryInvoice(inv);

  // Persist current processing progress in MongoDB.
  // Persist processing, review and approved invoices.
// Rejected invoices must not remain in MongoDB.
if (inv.status === "Rejected") {
  await deleteInvoice(inv.id);
} else {
  await saveInvoice(inv);
}
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Main invoice processing pipeline
export async function runPipeline(inv) {
  try {
    // Load settings, purchase orders and existing invoices
    const { settings, purchaseOrders, invoices } = await get();

    const filePath = path.join(UPLOAD_DIR, inv.storedName);

    // =========================================
    // STEP 1: DOCUMENT UPLOADED
    // =========================================

    await mark(inv, "uploaded", "active", "Invoice received");

    await delay(200);

    await mark(inv, "uploaded", "done", "File uploaded successfully");

    // =========================================
    // STEP 2: OCR / TEXT EXTRACTION
    // =========================================

    await mark(inv, "ocr", "active", "Extracting document text");

    const rawText = await extractText(filePath, inv.mimeType);

    inv.rawText = rawText;

    console.log("\n========== RAW INVOICE TEXT ==========");
    console.log(rawText);
    console.log("======================================\n");

    await mark(inv, "ocr", "done", `Extracted ${rawText.length} characters`);

    await delay(200);

    // =========================================
    // STEP 3: AI DATA EXTRACTION
    // =========================================

    await mark(
      inv,
      "extraction",
      "active",
      "Extracting invoice details using AI",
    );

    const extracted = await extractFields(rawText);

    inv.extracted = extracted;

    await mark(
      inv,
      "extraction",
      "done",
      "Invoice data extracted successfully",
    );

    await delay(200);

    // =========================================
    // STEP 4: PURCHASE ORDER MATCHING
    // =========================================

    await mark(inv, "po_matching", "active", "Matching purchase order");

    const poResult = matchPO(extracted, purchaseOrders);

    inv.po = poResult;

    await mark(
      inv,
      "po_matching",
      "done",
      poResult.found
        ? `Matched with ${poResult.number}`
        : "No matching purchase order found",
    );

    await delay(200);

    // =========================================
    // STEP 5: INVOICE VALIDATION
    // =========================================

    await mark(inv, "validation", "active", "Validating invoice details");

    const allInvoices = [...invoices, ...getAllTemporaryInvoices()];

    const validation = validate(inv, settings, allInvoices);

    inv.comparison = validation.comparison;
    inv.issues = validation.issues;
    inv.confidence = validation.confidence;

    await mark(
      inv,
      "validation",
      "done",
      validation.issues.length
        ? `${validation.issues.length} issue(s) found`
        : "Validation successful",
    );

    await delay(200);

    // =========================================
    // STEP 6: FINAL APPROVAL DECISION
    // =========================================

    await mark(inv, "decision", "active", "Determining invoice status");

    const finalDecision = decide(validation.issues, settings);

    inv.decision = {
      status: finalDecision,
    };

    inv.status = finalDecision;

    await mark(inv, "decision", "done", `Invoice ${finalDecision}`);

    inv.progress = 100;

    // Generate AI summary for every invoice
    console.log("STARTING AI SUMMARY FOR:", inv.id);
    try {
      inv.aiSummary = await generateInvoiceSummary(inv);
      console.log("\n========== AI INVOICE SUMMARY ==========");
      console.log(inv.aiSummary);
      console.log("========================================\n");
    } catch (error) {
      console.error("AI summary generation failed:", error.message);

      inv.aiSummary =
        "AI summary could not be generated. Please review the validation results.";
    }

    if (inv.status === "Rejected") {
  await deleteInvoice(inv.id);
  removeTemporaryInvoice(inv.id);

  console.log("Rejected invoice removed from MongoDB.");
} else {
  await saveInvoice(inv);
  removeTemporaryInvoice(inv.id);

  console.log(`${inv.status} invoice saved to MongoDB.`);
}

    console.log("\n========================================");
    console.log("       INVOICE PROCESSING COMPLETED");
    console.log("========================================");
    console.log("Invoice ID:", inv.id);
    console.log("Invoice Number:", inv.extracted?.invoiceNumber);
    console.log("Status:", inv.status);
    console.log("Confidence:", inv.confidence);
    console.log("========================================\n");
  } catch (error) {
    console.error(`Pipeline error for invoice ${inv.id}:`, error.message);

    inv.status = "Review";

    inv.issues = [
      ...(inv.issues || []),
      {
        severity: "error",
        code: "PROCESSING_ERROR",
        message: error.message,
      },
    ];

    const activeStep = inv.steps?.find((step) => step.status === "active");

    if (activeStep) {
      await mark(inv, activeStep.key, "failed", error.message);
    }

    addTemporaryInvoice(inv);
  }
}
