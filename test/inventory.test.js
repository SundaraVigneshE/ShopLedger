const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

test('inventory.check allows exactly one sellable unit but rejects more', function () {
  const product = { id: 1, name: 'Rice', stock: 1, reserved: 0 };

  assert.deepEqual(inventory.check([product], [{ id: 1, qty: 1 }]), { ok: true });
  assert.deepEqual(inventory.check([product], [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Rice is out of stock (1 sellable available)'
  });
  assert.deepEqual(inventory.check([product], [{ id: 1, qty: 0 }]), { ok: true });
});

test('inventory.check uses stock minus reserved to determine sellable quantity', function () {
  const product = { id: 4, name: 'Oil', stock: 4, reserved: 3 };

  assert.deepEqual(inventory.check([product], [{ id: 4, qty: 1 }]), { ok: true });
  assert.deepEqual(inventory.check([product], [{ id: 4, qty: 0 }]), { ok: true });
});

test('cancelling a pending order restores its quantity to physical stock', function () {
  const product = {
    id: 7,
    sku: 'OIL-007',
    name: 'Cooking Oil',
    hsn: '1512',
    price: 190,
    stock: 8,
    reserved: 3
  };
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 2
  }];
  const db = {
    products: [product],
    orders: [{ id: 42, status: 'pending', paymentMode: 'cash', items: items, total: 380 }]
  };

  const before = { stock: product.stock, reserved: product.reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };
  const result = orders.cancel(db, 42, 'Test cancellation');
  const afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual(before, { stock: 8, reserved: 3 });
  assert.deepEqual(afterReserve, { stock: 6, reserved: 3 });
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 8, reserved: 3 });
});

test('CORRECT BEHAVIOUR: exact sellable quantity can be bought and cancellation restores it once', function () {
  const product = {
    id: 9,
    sku: 'GRAIN-009',
    name: 'Rice',
    hsn: '1006',
    price: 100,
    stock: 3,
    reserved: 1
  };
  const items = [{
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty: 2
  }];
  const db = {
    products: [product],
    orders: [{ id: 43, status: 'pending', paymentMode: 'cash', items: items, total: 200 }]
  };

  assert.deepEqual(inventory.check(db.products, items), { ok: true });
  assert.equal(inventory.check(db.products, [{ id: product.id, qty: 3 }]).ok, false);
  assert.equal(inventory.check(db.products, [
    { id: product.id, qty: 1 },
    { id: product.id, qty: 2 }
  ]).ok, false);

  inventory.reserve(db.products, items);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 1, reserved: 1 });

  const result = orders.cancel(db, 43, 'Test cancellation');
  assert.equal(result.ok, true);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 3, reserved: 1 });

  const repeated = orders.cancel(db, 43, 'Repeated cancellation');
  assert.equal(repeated.ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 3, reserved: 1 });
});
