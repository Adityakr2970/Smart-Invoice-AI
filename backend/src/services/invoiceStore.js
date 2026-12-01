
const temporaryInvoices = new Map();

export function addTemporaryInvoice(invoice) {
  temporaryInvoices.set(invoice.id, invoice);
}

export function getTemporaryInvoice(id) {
  return temporaryInvoices.get(id) || null;
}

export function getAllTemporaryInvoices() {
  return Array.from(temporaryInvoices.values());
}

export function removeTemporaryInvoice(id) {
  temporaryInvoices.delete(id);
}
