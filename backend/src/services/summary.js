
import OpenAI from "openai";
import { config } from "../config.js";

const client = config.openaiApiKey
  ? new OpenAI({ apiKey: config.openaiApiKey })
  : null;

export async function generateInvoiceSummary(inv) {
  if (!client) {
    return "AI summary unavailable because the OpenAI API key is not configured.";
  }

  const prompt = `
You are an expert Finance and Accounts Payable invoice analyst.

Analyze the following invoice processing results and write a clear,
professional summary for a finance reviewer.

INVOICE DETAILS:
${JSON.stringify({
  invoiceNumber: inv.extracted?.invoiceNumber,
  vendor: inv.extracted?.vendor,
  date: inv.extracted?.date,
  poNumber: inv.extracted?.poNumber,
  subtotal: inv.extracted?.subtotal,
  tax: inv.extracted?.tax,
  total: inv.extracted?.total,
  extractionMethod: inv.extracted?.method,
  po: inv.po,
  comparison: inv.comparison,
  status: inv.status,
  confidence: inv.confidence,
  issues: inv.issues,
  processingSteps: inv.steps?.map((s) => ({
    step: s.label,
    status: s.status,
    message: s.message,
  })),
  rawText: inv.rawText?.slice(0, 5000),
}, null, 2)}

INSTRUCTIONS:
1. Explain the invoice status and why it was approved or sent for review.
2. Explain every validation issue in simple language.
3. Mention missing PO numbers, duplicate invoices, amount mismatches,
   tax calculation errors and extraction problems when present.
4. Mention document quality problems only when supported by the OCR
   text or processing results. Never assume a document is blurry.
5. Include important invoice amounts and PO comparison when available.
6. If approved, explain why it passed validation.
7. If in Review, explain exactly what needs human verification.
8. Never invent missing information or claim a check passed without evidence.
9. Do not make the approval decision yourself. Explain the existing decision.

Return a concise summary in 100-150 words.
Return plain text only, without JSON.
`;

  const response = await client.chat.completions.create({
    model: config.model,
    messages: [
      {
        role: "system",
        content: "You are a precise Finance and Accounts Payable analyst.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    temperature: 1,
  });

  const summary = response.choices[0]?.message?.content?.trim();

  if (!summary) {
    throw new Error("AI failed to generate invoice summary.");
  }

  return summary;
}
