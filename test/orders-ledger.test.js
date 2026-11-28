'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function ledgerDb() {
  return {
    nextSettlementId: 501,
    settlements: [],
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }]
  };
}

test('orders.list sorts mixed DD/MM/YYYY dates newest first', () => {
  const result = orders.list(orderDb());
  assert.deepEqual(result.map((order) => order.id), [1, 2, 3]);
});

test('orders.list from filter accepts date-picker YYYY-MM-DD input', () => {
  const result = orders.list(orderDb(), { from: '2022-02-01' });
  assert.deepEqual(result.map((order) => order.id), [1]);
});

test('orders.list to filter accepts date-picker YYYY-MM-DD input', () => {
  const result = orders.list(orderDb(), { to: '2022-02-01' });
  assert.deepEqual(result.map((order) => order.id), [2, 3]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey converts ISO input to DD/MM/YYYY and trims strings', () => {
  assert.equal(dates.normalizeDateKey('2022-01-30'), '30/01/2022');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement 500 updates totalSettled and balance correctly', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 500, 'cash', 'counter payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.id, 501);
  assert.equal(result.settlement.amount, 500);
  assert.equal(result.settlement.mode, 'cash');
  assert.equal(result.settlement.note, 'counter payment');
  assert.match(result.settlement.date, /^\d{2}\/\d{2}\/\d{4}$/);
  assert.equal(db.settlements.length, 1);
  assert.equal(db.nextSettlementId, 502);
});

test('string settlement "500" is converted before updating totalSettled and balance', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.equal(result.settlement.mode, 'upi');
  assert.equal(result.settlement.note, 'Khata settlement');
  assert.equal(db.settlements.length, 1);
});

test('CURRENT BEHAVIOUR: zero and negative settlement amounts are rejected without changes', () => {
  for (const amount of [0, -500]) {
    const db = ledgerDb();
    const result = ledger.recordSettlement(db, 1, amount);

    assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
    assert.equal(db.nextSettlementId, 501);
  }
});

test('non-numeric settlement text is rejected without changing the ledger', () => {
  const db = ledgerDb();
  const result = ledger.recordSettlement(db, 1, 'not-a-number');

  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('CORRECT BEHAVIOUR: orders sort and filter chronologically and settlement amounts are numeric', () => {
  const db = orderDb();
  assert.deepEqual(orders.list(db).map((order) => order.id), [1, 2, 3]);
  assert.deepEqual(orders.list(db, { from: '2022-02-01' }).map((order) => order.id), [1]);
  assert.deepEqual(orders.list(db, { to: '2022-02-01' }).map((order) => order.id), [2, 3]);

  const customerDb = ledgerDb();
  const settlement = ledger.recordSettlement(customerDb, 1, '500');
  assert.equal(settlement.ok, true);
  assert.equal(settlement.customer.totalSettled, 1700);
  assert.equal(settlement.customer.balance, 732.01);
  assert.equal(settlement.settlement.amount, 500);

  for (const amount of [0, -500, '', 'not-a-number']) {
    const invalidDb = ledgerDb();
    const result = ledger.recordSettlement(invalidDb, 1, amount);
    assert.equal(result.ok, false);
    assert.equal(invalidDb.customers[0].totalSettled, 1200);
    assert.equal(invalidDb.customers[0].balance, 1232.01);
    assert.equal(invalidDb.settlements.length, 0);
  }
});
