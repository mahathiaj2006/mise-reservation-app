// In-memory lock for single-process MVP.
// Replace with Redis SET NX PX for multi-process deployments.
const locks = new Map();
const LOCK_TTL_MS = 5000;

function acquireLock(tableId, startTime) {
  const key = `lock:${tableId}:${new Date(startTime).toISOString()}`;
  if (locks.has(key)) return false;
  const timer = setTimeout(() => locks.delete(key), LOCK_TTL_MS);
  locks.set(key, timer);
  return key;
}

function releaseLock(key) {
  if (!key) return;
  clearTimeout(locks.get(key));
  locks.delete(key);
}

module.exports = { acquireLock, releaseLock };
