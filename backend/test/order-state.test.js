const test = require('node:test');
const assert = require('node:assert/strict');
const { STATUSES, TRANSITIONS, assertTransition, nextForActor } = require('../src/services/order-state');

test('canonical statuses match the order contract', () => {
  assert.deepEqual(STATUSES, ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'completed', 'rejected', 'cancelled']);
});

test('only canonical forward transitions are accepted', () => {
  for (const [from, targets] of Object.entries(TRANSITIONS)) {
    for (const to of targets) assert.doesNotThrow(() => assertTransition(from, to));
  }
  assert.throws(() => assertTransition('pending', 'shipped'), /cannot move/);
  assert.throws(() => assertTransition('completed', 'pending'), /cannot move/);
  assert.throws(() => assertTransition('pending', 'refunded'), /Invalid/);
});

test('buyers and sellers receive role-scoped actions', () => {
  const pending = { status: 'pending', buyer_id: 'buyer', seller_id: 'seller' };
  assert.deepEqual(nextForActor(pending, { id: 'buyer' }), ['cancelled']);
  assert.deepEqual(nextForActor(pending, { id: 'seller' }), ['confirmed', 'rejected']);
  assert.deepEqual(nextForActor({ ...pending, status: 'delivered' }, { id: 'buyer' }), ['completed']);
  assert.deepEqual(nextForActor({ ...pending, status: 'processing' }, { id: 'seller' }), ['shipped']);
  assert.deepEqual(nextForActor(pending, { id: 'other' }), []);
});
