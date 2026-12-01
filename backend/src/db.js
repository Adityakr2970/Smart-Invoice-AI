
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import Invoice from './models/Invoice.js';
import PurchaseOrder from './models/purchaseOrder.js';
import Settings from './models/Settings.js';

const root = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

export const DATA_DIR = path.join(root, 'data');
export const UPLOAD_DIR = path.join(root, 'uploads');

const FILE = path.join(DATA_DIR, 'db.json');

export const STEP_DEFS = [
  ['uploaded', 'Document Uploaded'],
  ['ocr', 'Text Extraction (OCR)'],
  ['extraction', 'AI Data Extraction'],
  ['po_matching', 'Purchase Order Matching'],
  ['validation', 'Invoice Validation'],
  ['decision', 'Final Decision'],
];

// Remove MongoDB internal fields from API data
function clean(document) {
  if (!document) return null;

  const { _id, __v, ...data } = document;
  return data;
}

// Initialize MongoDB and migrate existing JSON data
export async function load() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  let oldData = null;

  if (fs.existsSync(FILE)) {
    oldData = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  }

  // Initialize settings
  const settingsCount = await Settings.countDocuments();

  if (settingsCount === 0) {
    await Settings.create(
      oldData?.settings || {
        tolerancePercent: 1,
        autoApprove: true,
      }
    );
  }


  console.log('MongoDB database initialized successfully.');
}

// Get complete application data
export async function get() {
  const [settings, purchaseOrders, invoices] = await Promise.all([
    Settings.findOne().lean(),
    PurchaseOrder.find().lean(),
    Invoice.find().lean(),
  ]);

  return {
    settings: clean(settings),
    purchaseOrders: purchaseOrders.map(clean),
    invoices: invoices.map(clean),
  };
}

// Save or update an invoice
export async function saveInvoice(invoice) {
  const { _id, __v, ...data } = invoice;

  const result = await Invoice.findOneAndUpdate(
    { id: data.id },
    { $set: data },
    {
      upsert: true,
      new: true,
      runValidators: true,
    }
  ).lean();

  return clean(result);
}

// Save application settings
export async function saveSettings(settings) {
  let existing = await Settings.findOne();

  if (!existing) {
    existing = await Settings.create(settings);
  } else {
    existing.set(settings);
    await existing.save();
  }

  return clean(existing.toObject());
}

// Create a purchase order
export async function createPurchaseOrder(data) {
  const purchaseOrder = await PurchaseOrder.create(data);

  return clean(purchaseOrder.toObject());
}

// Delete a purchase order
export async function deletePurchaseOrder(number) {
  return PurchaseOrder.findOneAndDelete({
    number: number.toUpperCase(),
  });
}

// Delete an invoice
export async function deleteInvoice(id) {
  return Invoice.findOneAndDelete({ id });
}
