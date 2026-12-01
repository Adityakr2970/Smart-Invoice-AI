const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const LABEL = {
  invoiceNumber: "the invoice number",
  vendor: "the vendor name",
  total: "the total amount",
};

const inr = (n) => "₹" + Number(n).toLocaleString("en-IN");

// STEP 4: Purchase Order Matching

export function matchPO(ex, pos) {
  let po = null;
  let matchedBy = null;

  // 1. Match using explicit PO number
  if (ex.poNumber) {
    po = pos.find((p) => norm(p.number) === norm(ex.poNumber));

    if (po) matchedBy = "po_number";
  }

  // 2. If explicit PO number is missing or unmatched,
  // try matching invoice number with PO number
  if (!po && ex.invoiceNumber) {
    po = pos.find((p) => norm(p.number) === norm(ex.invoiceNumber));

    if (po) matchedBy = "invoice_number";
  }

  // 3. Fallback: vendor matching only if exactly one PO exists
  if (!po && ex.vendor) {
    const vendorPOs = pos.filter((p) => norm(p.vendor) === norm(ex.vendor));

    if (vendorPOs.length === 1) {
      po = vendorPOs[0];
      matchedBy = "vendor";
    }
  }

  const result = po
    ? {
        found: true,
        number: po.number,
        vendor: po.vendor,
        amount: Number(po.amount),
        matchedBy,
      }
    : { found: false };

  console.log("\\n========== PO MATCHING ==========");
  console.log("Invoice PO Number:", ex.poNumber);
  console.log("Invoice Number:", ex.invoiceNumber);
  console.log("Invoice Vendor:", ex.vendor);
  console.log("Matching Result:", JSON.stringify(result, null, 2));
  console.log("=================================\\n");

  return result;
}

// STEP 5: Invoice Validation
export function validate(inv, settings, all) {
  const ex = inv.extracted;
  const po = inv.po || { found: false };
  const issues = [];

  // 1. Check mandatory fields
  for (const k of ["invoiceNumber", "vendor", "total"]) {
    if (ex[k] == null || ex[k] === "") {
      issues.push({
        severity: "error",
        code: "MISSING_FIELD",
        message: `Could not find ${LABEL[k]} in the document.`,
      });
    }
  }

  // 2. Duplicate invoice detection
  const dup = all.find((o) => {
    if (o.id === inv.id) return false;

    if (o.status === "Rejected") return false;

    // Allow re-upload if the previous invoice was sent to Review
    // specifically because its Purchase Order was not found.
    const previousPOIssue = o.issues?.some(
      (issue) => issue.code === "PO_NOT_FOUND",
    );

    if (o.status === "Review" && previousPOIssue) {
      return false;
    }

    return (
      ex.invoiceNumber &&
      norm(o.extracted?.invoiceNumber) === norm(ex.invoiceNumber) &&
      norm(o.extracted?.vendor) === norm(ex.vendor)
    );
  });
  // Add duplicate issue if an existing invoice is found
  if (dup) {
    issues.push({
      severity: "error",
      code: "DUPLICATE",
      message: `Invoice ${ex.invoiceNumber} from ${ex.vendor} already exists.`,
    });
  }
  let comparison = null;

  // 3. Purchase Order validation
  if (!po.found) {
    issues.push({
      severity: "warning",
      code: "PO_NOT_FOUND",
      message: "No unique matching purchase order was found.",
    });
  } else {
    // Vendor validation
    if (ex.vendor && norm(ex.vendor) !== norm(po.vendor)) {
      issues.push({
        severity: "warning",
        code: "VENDOR_MISMATCH",
        message: `Vendor "${ex.vendor}" differs from the PO vendor "${po.vendor}".`,
      });
    }

    // Amount validation

    // Amount validation with split-invoice support
    if (ex.total != null && Number.isFinite(Number(po.amount))) {
      const invoiceAmount = Number(ex.total);
      const poAmount = Number(po.amount);
      const currentPONumber = norm(po.number);

      // Previously approved invoices against this PO
      const approvedPreviously = all
        .filter(
          (o) =>
            o.id !== inv.id &&
            o.status === "Approved" &&
            norm(o.po?.number) === currentPONumber,
        )
        .reduce((sum, o) => sum + Number(o.extracted?.total || 0), 0);

      // Other invoices still being processed or reviewed
      const pendingAmount = all
        .filter(
          (o) =>
            o.id !== inv.id &&
            ["Processing", "Review"].includes(o.status) &&
            norm(o.po?.number) === currentPONumber,
        )
        .reduce((sum, o) => sum + Number(o.extracted?.total || 0), 0);

      // Cumulative approved amount including current invoice
      // Total amount committed to this PO
      const projectedTotal = approvedPreviously + pendingAmount + invoiceAmount;

      const difference = Math.round((projectedTotal - poAmount) * 100) / 100;

      const percent =
        poAmount !== 0
          ? Math.round((Math.abs(difference) / Math.abs(poAmount)) * 1000) / 10
          : null;

      comparison = {
        invoiceAmount,
        poAmount,
        approvedPreviously,
        pendingAmount,
        cumulativeAmount: projectedTotal,
        remainingBeforeInvoice: poAmount - approvedPreviously - pendingAmount,
        remainingAfterInvoice: poAmount - projectedTotal,
        difference,
        percent,
      };

      const tolerance = settings?.tolerancePercent ?? 1;

      const exceedsTolerance =
        difference > 0 && (percent !== null ? percent > tolerance : true);

      if (exceedsTolerance) {
        issues.push({
          severity: "error",
          code: "AMOUNT_MISMATCH",
          message:
            `Total committed invoice amount including this invoice ` +
            `is ${inr(projectedTotal)}, exceeding the PO amount ` +
            `${inr(poAmount)} by ${inr(difference)} (${percent}%).`,
        });
      }

      console.log("\n========== SPLIT INVOICE CHECK ==========");
      console.log("PO Number:", po.number);
      console.log("Previously Approved:", inr(approvedPreviously));
      console.log("Pending Invoices:", inr(pendingAmount));
      console.log("Current Invoice:", inr(invoiceAmount));
      console.log('Projected Total:', inr(projectedTotal));
      console.log('Remaining Balance:', inr(poAmount - projectedTotal));
      console.log("=========================================\n");
    }
  }

  // 4. Subtotal + Tax validation
  if (
    ex.subtotal != null &&
    ex.tax != null &&
    ex.total != null &&
    Math.abs(Number(ex.subtotal) + Number(ex.tax) - Number(ex.total)) > 1
  ) {
    issues.push({
      severity: "warning",
      code: "MATH",
      message: "Subtotal + tax does not equal the total.",
    });
  }

  // 5. Calculate confidence
  const errors = issues.filter((i) => i.severity === "error").length;

  const warnings = issues.filter((i) => i.severity === "warning").length;

  let confidence = Math.max(0, 100 - errors * 30 - warnings * 10);

  if (ex.method === "rules") {
    confidence = Math.min(confidence, 90);
  }

  const result = {
    issues,
    comparison,
    confidence,
  };

  console.log("\n========== INVOICE VALIDATION ==========");
  console.log("Invoice:", ex.invoiceNumber);
  console.log("PO Found:", po.found);
  console.log("Comparison:", JSON.stringify(comparison, null, 2));
  console.log("Issues:", JSON.stringify(issues, null, 2));
  console.log("Confidence:", confidence + "%");
  console.log("========================================\n");

  return result;
}

// STEP 6: Final Decision
export function decide(issues, settings) {
  const decision =
    issues.length > 0 ? "Review" : settings.autoApprove ? "Approved" : "Review";

  console.log("\n========== FINAL DECISION ==========");
  console.log("Decision:", decision);
  console.log("====================================\n");

  return decision;
}
