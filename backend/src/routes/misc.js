
import { Router } from 'express';

import {
  get,
  saveSettings,
  createPurchaseOrder,
  deletePurchaseOrder,
  deleteInvoice,
} from '../db.js';

import { config } from '../config.js';
import { summary } from './invoices.js';

const router = Router();

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// GET: Backend health check
router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    ai: config.openaiApiKey ? 'OpenAI' : 'Rule-based',
    ocr: 'Tesseract + PDF text + Scanned PDF OCR',
    timestamp: new Date().toISOString(),
  });
});

// GET: Dashboard statistics
router.get('/stats', async (_req, res, next) => {
  try {
    const db = await get();
    const invoices = db.invoices;

    const count = (status) =>
      invoices.filter((inv) => inv.status === status).length;

    const weekly = [];

    for (let d = 6; d >= 0; d--) {
      const date = new Date();
      date.setDate(date.getDate() - d);

      const rows = invoices.filter((inv) => {
        const created = new Date(inv.createdAt);
        return created.toDateString() === date.toDateString();
      });

      weekly.push({
        day: DAYS[date.getDay()],
        approved: rows.filter(
          (inv) => inv.status === 'Approved'
        ).length,
        pending: rows.filter(
          (inv) => ['Review', 'Processing'].includes(inv.status)
        ).length,
        rejected: rows.filter(
          (inv) => inv.status === 'Rejected'
        ).length,
      });
    }

    const sorted = [...invoices].sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt)
    );

    res.json({
      total: invoices.length,
      approved: count('Approved'),
      pending: count('Review') + count('Processing'),
      rejected: count('Rejected'),

      totalAmount: invoices.reduce(
        (sum, inv) => sum + (Number(inv.extracted?.total) || 0),
        0
      ),

      weekly,
      recent: sorted.slice(0, 5).map(summary),
    });
  } catch (error) {
    next(error);
  }
});

// GET: Application settings
router.get('/settings', async (_req, res, next) => {
  try {
    const db = await get();
    res.json(db.settings);
  } catch (error) {
    next(error);
  }
});

// PUT: Update application settings
router.put('/settings', async (req, res, next) => {
  try {
    const { tolerancePercent, autoApprove } = req.body || {};

    const db = await get();
    const settings = db.settings;

    if (tolerancePercent !== undefined) {
      const tolerance = Number(tolerancePercent);

      if (!Number.isFinite(tolerance) || tolerance < 0 || tolerance > 100) {
        return res.status(400).json({
          error: 'Tolerance must be a number between 0 and 100.',
        });
      }

      settings.tolerancePercent = tolerance;
    }

    if (autoApprove !== undefined) {
      if (typeof autoApprove !== 'boolean') {
        return res.status(400).json({
          error: 'autoApprove must be true or false.',
        });
      }

      settings.autoApprove = autoApprove;
    }

    const updated = await saveSettings(settings);
    res.json(updated);
  } catch (error) {
    next(error);
  }
});

// GET: All purchase orders
router.get('/purchase-orders', async (_req, res, next) => {
  try {
    const db = await get();
    res.json(db.purchaseOrders);
  } catch (error) {
    next(error);
  }
});

// POST: Create a purchase order
router.post('/purchase-orders', async (req, res, next) => {
  try {
    const { number, vendor, amount } = req.body || {};

    if (
      typeof number !== 'string' ||
      !number.trim() ||
      typeof vendor !== 'string' ||
      !vendor.trim()
    ) {
      return res.status(400).json({
        error: 'Valid PO number and vendor name are required.',
      });
    }

    const parsedAmount = Number(amount);

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        error: 'Purchase order amount must be a positive number.',
      });
    }

    const db = await get();
    const normalizedNumber = number.trim().toUpperCase();

    const duplicate = db.purchaseOrders.some(
      (po) => po.number.toUpperCase() === normalizedNumber
    );

    if (duplicate) {
      return res.status(409).json({
        error: `${normalizedNumber} already exists.`,
      });
    }

    const newPO = {
      number: normalizedNumber,
      vendor: vendor.trim(),
      amount: parsedAmount,
    };

    const created = await createPurchaseOrder(newPO);

    res.status(201).json({
      message: 'Purchase order created successfully.',
      purchaseOrder: created,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'This purchase order number already exists.',
      });
    }

    next(error);
  }
});

// DELETE: Remove a purchase order
router.delete('/purchase-orders/:number', async (req, res, next) => {
  try {
    const db = await get();
    const number = req.params.number.toUpperCase();

    const exists = db.purchaseOrders.some(
      (po) => po.number.toUpperCase() === number
    );

    if (!exists) {
      return res.status(404).json({
        error: 'Purchase order not found.',
      });
    }

    const referenced = db.invoices.some(
      (inv) => inv.po?.number?.toUpperCase() === number
    );

    if (referenced) {
      return res.status(409).json({
        error: 'Cannot delete this PO because it is referenced by an invoice.',
      });
    }

    await deletePurchaseOrder(number);

    const updated = await get();

    res.json({
      message: 'Purchase order deleted successfully.',
      purchaseOrders: updated.purchaseOrders,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
