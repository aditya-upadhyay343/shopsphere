/**
 * Generates a human-readable, reasonably-unique order number like SS-20260823-4F7K2
 * (date + random base36 chunk). Uniqueness is enforced by the Order model's
 * unique index; a collision would fail the save and can be retried, but the
 * random suffix makes that astronomically unlikely in practice.
 */
const generateOrderNumber = () => {
  const date = new Date();
  const datePart = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(
    date.getDate()
  ).padStart(2, '0')}`;
  const randomPart = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `SS-${datePart}-${randomPart}`;
};

module.exports = generateOrderNumber;
