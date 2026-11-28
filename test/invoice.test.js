'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function compareCalculators(order) {
  const invoiceFigures = invoice.computeInvoiceFigures(order);
  const checkoutFigures = pricing.computeTotals(order.items, order.coupon);
  return { invoiceFigures, checkoutFigures };
}

function assertInvoiceFigures(actual, expected) {
  assert.deepEqual(
    {
      subtotal: actual.subtotal,
      discount: actual.discount,
      tax: actual.tax,
      cgst: actual.cgst,
      sgst: actual.sgst,
      total: actual.total,
      rows: actual.rows.map(({ hsn, gstPercent, line, lineTax }) => ({ hsn, gstPercent, line, lineTax }))
    },
    expected
  );
}

test('CURRENT BEHAVIOUR: order #1001, mixed 18% and 5% items without a coupon', () => {
  const order = {
    id: 1001,
    coupon: '',
    items: [
      { id: 8, name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', price: 140, qty: 2, gstRate: 18 },
      { id: 2, name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', hsn: '0713', price: 165, qty: 2, gstRate: 5 }
    ]
  };
  const { invoiceFigures, checkoutFigures } = compareCalculators(order);

  assertInvoiceFigures(invoiceFigures, {
    subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9,
    rows: [
      { hsn: '0902', gstPercent: 18, line: 280, lineTax: 50.4 },
      { hsn: '0713', gstPercent: 5, line: 330, lineTax: 16.5 }
    ]
  });
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 }
  );
});

test('INVOICE MATCHES CHECKOUT: order #1002, SAVE10 on a 5% item', () => {
  const order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { id: 1, name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', hsn: '1006', price: 640, qty: 1, gstRate: 5 }
    ]
  };
  const { invoiceFigures, checkoutFigures } = compareCalculators(order);

  assertInvoiceFigures(invoiceFigures, {
    subtotal: 640, discount: 64, tax: 28.8, cgst: 14.4, sgst: 14.4, total: 604.8,
    rows: [{ hsn: '1006', gstPercent: 5, line: 640, lineTax: 28.8 }]
  });
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 640, discount: 64, tax: 28.8, total: 604.8 }
  );
});

test('INVOICE MATCHES CHECKOUT: order #1004, SAVE10 on ₹2,240 respects the ₹150 cap', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    total: 2194.5,
    items: [
      { id: 5, name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2, gstRate: 5 }
    ]
  };
  const { invoiceFigures, checkoutFigures } = compareCalculators(order);

  assertInvoiceFigures(invoiceFigures, {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
    rows: [{ hsn: '1508', gstPercent: 5, line: 2240, lineTax: 104.5 }]
  });
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 }
  );
});

test('CURRENT BEHAVIOUR: order #1008, all 18% items without a coupon', () => {
  const order = {
    id: 1008,
    coupon: '',
    items: [
      { id: 8, name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', price: 140, qty: 2, gstRate: 18 },
      { id: 9, name: 'Filter Coffee Decoction Blend 500g', sku: 'BEV-002', hsn: '0901', price: 310, qty: 1, gstRate: 18 }
    ]
  };
  const { invoiceFigures, checkoutFigures } = compareCalculators(order);

  assertInvoiceFigures(invoiceFigures, {
    subtotal: 590, discount: 0, tax: 106.2, cgst: 53.1, sgst: 53.1, total: 696.2,
    rows: [
      { hsn: '0902', gstPercent: 18, line: 280, lineTax: 50.4 },
      { hsn: '0901', gstPercent: 18, line: 310, lineTax: 55.8 }
    ]
  });
  assert.deepEqual(
    { subtotal: checkoutFigures.subtotal, discount: checkoutFigures.discount, tax: checkoutFigures.tax, total: checkoutFigures.total },
    { subtotal: 590, discount: 0, tax: 106.2, total: 696.2 }
  );
});

test('INVOICE MATCHES CHECKOUT: saved order #1004 resolves HSN and capped coupon without gstRate', () => {
  const order = {
    id: 1004,
    coupon: 'SAVE10',
    subtotal: 2240,
    discount: 150,
    tax: 104.5,
    total: 2194.5,
    items: [
      { id: 5, name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2 }
    ]
  };
  const { invoiceFigures, checkoutFigures } = compareCalculators(order);

  assert.deepEqual(
    {
      subtotal: invoiceFigures.subtotal,
      discount: invoiceFigures.discount,
      tax: invoiceFigures.tax,
      cgst: invoiceFigures.cgst,
      sgst: invoiceFigures.sgst,
      total: invoiceFigures.total,
      rows: invoiceFigures.rows.map(({ hsn, gstPercent, line, lineTax }) => ({ hsn, gstPercent, line, lineTax }))
    },
    {
      subtotal: checkoutFigures.subtotal,
      discount: checkoutFigures.discount,
      tax: checkoutFigures.tax,
      cgst: checkoutFigures.cgst,
      sgst: checkoutFigures.sgst,
      total: checkoutFigures.total,
      rows: checkoutFigures.lines.map(({ hsn, gstPercent, gross, tax }) => ({ hsn, gstPercent, line: gross, lineTax: tax }))
    }
  );

  const historicalOrder = { ...order, discount: 180, tax: 103, total: 2163 };
  const historicalFigures = invoice.computeInvoiceFigures(historicalOrder);
  assert.deepEqual(
    {
      subtotal: historicalFigures.subtotal,
      discount: historicalFigures.discount,
      tax: historicalFigures.tax,
      cgst: historicalFigures.cgst,
      sgst: historicalFigures.sgst,
      total: historicalFigures.total
    },
    { subtotal: 2240, discount: 180, tax: 103, cgst: 51.5, sgst: 51.5, total: 2163 }
  );
  assert.equal(historicalFigures.rows.reduce((sum, row) => sum + row.lineTax, 0), historicalFigures.tax);
  assert.equal(historicalFigures.rows[0].lineTax, 103);
  assert.match(invoice.render(historicalOrder), /Invoice totals show the recorded order figures/);
  const inconsistentOrder = { ...historicalOrder, total: 2150 };
  assert.match(invoice.render(inconsistentOrder), /recorded total is ₹2150\.00/);

  const mixedHistoricalOrder = {
    id: 1010,
    coupon: 'SAVE10',
    subtotal: 2520,
    discount: 180,
    tax: 155,
    total: 2495,
    items: [
      { id: 5, name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', hsn: '1508', price: 1120, qty: 2 },
      { id: 8, name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', hsn: '0902', price: 140, qty: 2 }
    ]
  };
  const mixedFigures = invoice.computeInvoiceFigures(mixedHistoricalOrder);
  assert.deepEqual(mixedFigures.rows.map(({ gstPercent, lineTax }) => ({ gstPercent, lineTax })), [
    { gstPercent: 5, lineTax: 104 },
    { gstPercent: 18, lineTax: 46.8 }
  ]);
  assert.equal(mixedFigures.rows.reduce((sum, row) => sum + row.lineTax, 0), 150.8);
  const mixedHtml = invoice.render(mixedHistoricalOrder);
  assert.match(mixedHtml, /item GST rows sum to ₹150\.80, while recorded GST is ₹155\.00/);
  assert.match(mixedHtml, /Recorded GST reconciliation adjustment<\/strong><\/td><td class="r">\+₹4\.20/);

  const recordedSubtotalOrder = { ...order, coupon: '', subtotal: 2300, discount: 0, tax: 115, total: 2415 };
  const recordedSubtotalFigures = invoice.computeInvoiceFigures(recordedSubtotalOrder);
  assert.equal(recordedSubtotalFigures.subtotal, 2300);
  assert.equal(recordedSubtotalFigures.rows[0].lineTax, 112);
  assert.match(invoice.render(recordedSubtotalOrder), /Recorded subtotal reconciliation adjustment<\/strong><\/td><td class="r">\+₹60\.00/);

  const legacyOrder = { ...order };
  delete legacyOrder.tax;
  assert.doesNotMatch(invoice.render(legacyOrder), /Accountant Reconciliation Notice/);
});
