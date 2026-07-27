const { HttpError } = require('../middleware/error');

const STATUSES = ['pending','confirmed','processing','shipped','delivered','completed','rejected','cancelled'];
const TRANSITIONS = Object.freeze({
  pending: ['confirmed','rejected','cancelled'],
  confirmed: ['processing'],
  processing: ['shipped'],
  shipped: ['delivered'],
  delivered: ['completed'],
  completed: [],
  rejected: [],
  cancelled: [],
});

function assertTransition(from, to) {
  if (!STATUSES.includes(to)) throw new HttpError(400, 'Invalid order status');
  if (!(TRANSITIONS[from] || []).includes(to)) {
    throw new HttpError(409, `Order cannot move from ${from} to ${to}`);
  }
}

function nextForActor(order, user) {
  const isBuyer = order.buyer_id === user.id;
  const isSeller = order.seller_id === user.id;
  if (isBuyer && order.status === 'pending') return ['cancelled'];
  if (isBuyer && order.status === 'delivered') return ['completed'];
  if (isSeller && order.status === 'pending') return ['confirmed','rejected'];
  if (isSeller && order.status === 'confirmed') return ['processing'];
  if (isSeller && order.status === 'processing') return ['shipped'];
  if (isSeller && order.status === 'shipped') return ['delivered'];
  return [];
}

module.exports = { STATUSES, TRANSITIONS, assertTransition, nextForActor };

