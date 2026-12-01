
import OpenAI from 'openai';
import { config } from '../config.js';

const client = config.openaiApiKey
  ? new OpenAI({ apiKey: config.openaiApiKey })
  : null;

const PROMPT = `Extract the fields from this invoice text.
Return ONLY a valid JSON object with this exact structure:
{
  "invoiceNumber": null,
  "vendor": null,
  "date": null,
  "poNumber": null,
  "subtotal": null,
  "tax": null,
  "total": null,
  "items": [
    {
      "description": null,
      "qty": null,
      "rate": null,
      "amount": null
    }
  ]
}

Rules:
- vendor is the company that issued the invoice.
- Use null for missing information.
- Numbers must not contain currency symbols or commas.
- Date should be YYYY-MM-DD.
- Do not guess missing values.

Invoice text:
`;

const num = (s) => {
  if (s == null || s === '') return null;
  const n = parseFloat(String(s).replace(/[^\d.]/g, ''));
  return Number.isNaN(n) ? null : n;
};

const normPO = (s) =>
  s ? String(s).toUpperCase().replace(/\s+/g, '-').replace(/^PO(\d)/, 'PO-$1') : null;

const isoDate = (s) => {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime())
    ? s
    : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function normalize(r, method) {
  return {
    invoiceNumber: r.invoiceNumber || null,
    vendor: r.vendor || null,
    date: isoDate(r.date),
    poNumber: normPO(r.poNumber),
    subtotal: num(r.subtotal),
    tax: num(r.tax),
    total: num(r.total),
    items: Array.isArray(r.items)
      ? r.items.map((item) => ({
          description: item.description || null,
          qty: num(item.qty),
          rate: num(item.rate),
          amount: num(item.amount),
        }))
      : [],
    method,
  };
}

export function ruleExtract(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  const pick = (re) => {
    const m = text.match(re);
    return m ? m[1].trim() : null;
  };

  const totals = [
    ...text.matchAll(/(?<!sub)total(?:\s*amount)?(?:\s*due)?[^\d\n]{0,15}([\d,]+(?:\.\d{1,2})?)/gi),
  ];

  const vendorLine = lines.find((l) => !/invoice|bill to|date|^\d/i.test(l));

  return normalize({
    invoiceNumber: pick(/invoice\s*(?:no\.?|number|#)\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-\/]+)/i),
    vendor: pick(/(?:vendor|supplier|from)\s*[:\-]\s*(.+)/i) || vendorLine,
    date: pick(/\b((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})\b/i),
    poNumber: pick(/\b(PO[-\s]?\d{2,})\b/i),
    subtotal: pick(/sub\s*total[^\d\n]{0,15}([\d,]+(?:\.\d+)?)/i),
    tax: pick(/(?:gst|tax|vat)(?:\s*\(\d+%\))?[^\d\n]{0,15}([\d,]+(?:\.\d+)?)/i),
    total: totals.length ? totals[totals.length - 1][1] : null,
  }, 'rules');
}

async function openAIExtract(text) {
  const response = await client.chat.completions.create({
    model: config.model,
    messages: [
      {
        role: 'system',
        content: 'You are an accurate invoice data extraction assistant. Return only valid JSON.',
      },
      {
        role: 'user',
        content: PROMPT + text.slice(0, 12000),
      },
    ],
    response_format: { type: 'json_object' },
  });

  const output = response.choices[0]?.message?.content;

  if (!output) {
    throw new Error('OpenAI returned an empty response');
  }

  const parsed = JSON.parse(output);
  return normalize(parsed, 'openai');
}


export async function extractFields(text) {
  if (client) {
    try {
      const extractedData = await openAIExtract(text);

      console.log('\n========================================');
      console.log('       OPENAI INVOICE EXTRACTION');
      console.log('========================================');
      console.log(JSON.stringify(extractedData, null, 2));
      console.log('========================================\n');

      return extractedData;
    } catch (e) {
      console.warn(
        'OpenAI extraction failed, falling back to rules:',
        e.message
      );
    }
  }

  const extractedData = ruleExtract(text);

  console.log('\n========================================');
  console.log('       RULE-BASED INVOICE EXTRACTION');
  console.log('========================================');
  console.log(JSON.stringify(extractedData, null, 2));
  console.log('========================================\n');

  return extractedData;
}

