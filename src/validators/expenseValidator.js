/**
 * Allowed expense categories enforced at both the API validation layer
 * and the PostgreSQL CHECK constraint layer.
 */
const ALLOWED_CATEGORIES = ['food', 'transport', 'utilities', 'entertainment', 'other'];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates whether a string is a properly formatted 36-character UUID.
 * @param {string} id
 * @returns {boolean}
 */
function isValidUuid(id) {
  return typeof id === 'string' && UUID_REGEX.test(id);
}

/**
 * Validates a YYYY-MM-DD calendar date string (rejects impossible dates like 2026-02-30).
 * @param {string} dateStr
 * @returns {boolean}
 */
function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !ISO_DATE_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Validates and normalizes request body payloads for POST and PUT /api/v1/expenses.
 *
 * Rules:
 * - `title`: required non-empty string (max 255 characters)
 * - `amount`: required finite positive number (> 0)
 * - `category`: required string matching ALLOWED_CATEGORIES
 * - `expense_date`: optional ISO date (YYYY-MM-DD); defaults to current UTC date on create
 * - `notes`: optional string or null (max 2000 characters)
 *
 * @param {unknown} payload
 * @param {{ isUpdate?: boolean }} options
 * @returns {{ isValid: boolean, errors: string[], sanitized?: object }}
 */
function validateExpensePayload(payload, { isUpdate = false } = {}) {
  const errors = [];

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      isValid: false,
      errors: ['Request body must be a valid JSON object.'],
    };
  }

  const sanitized = {};

  // 1. Validate `title` (required for both POST and full resource PUT)
  if (payload.title === undefined || payload.title === null) {
    errors.push('Field "title" is required.');
  } else if (typeof payload.title !== 'string' || payload.title.trim().length === 0) {
    errors.push('Field "title" must be a non-empty string.');
  } else if (payload.title.trim().length > 255) {
    errors.push('Field "title" must not exceed 255 characters.');
  } else {
    sanitized.title = payload.title.trim();
  }

  // 2. Validate `amount` (required, numeric, strictly > 0)
  if (payload.amount === undefined || payload.amount === null) {
    errors.push('Field "amount" is required.');
  } else if (typeof payload.amount === 'boolean' || payload.amount === '') {
    errors.push('Field "amount" must be a number greater than 0.');
  } else {
    const numericAmount = Number(payload.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      errors.push('Field "amount" must be a number greater than 0.');
    } else {
      // Round to 2 decimal places to match NUMERIC(12, 2)
      sanitized.amount = Number(numericAmount.toFixed(2));
    }
  }

  // 3. Validate `category` (required, must belong to ALLOWED_CATEGORIES)
  if (payload.category === undefined || payload.category === null) {
    errors.push('Field "category" is required.');
  } else if (typeof payload.category !== 'string') {
    errors.push(`Field "category" must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`);
  } else {
    const normalizedCategory = payload.category.trim().toLowerCase();
    if (!ALLOWED_CATEGORIES.includes(normalizedCategory)) {
      errors.push(`Field "category" must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`);
    } else {
      sanitized.category = normalizedCategory;
    }
  }

  // 4. Validate `expense_date` (optional; defaults to current YYYY-MM-DD on create)
  if (payload.expense_date !== undefined && payload.expense_date !== null) {
    if (!isValidIsoDate(payload.expense_date)) {
      errors.push('Field "expense_date" must be a valid calendar date in YYYY-MM-DD format.');
    } else {
      sanitized.expense_date = payload.expense_date;
    }
  } else if (!isUpdate) {
    sanitized.expense_date = new Date().toISOString().slice(0, 10);
  }

  // 5. Validate `notes` (optional text or null)
  if (payload.notes !== undefined) {
    if (payload.notes === null) {
      sanitized.notes = null;
    } else if (typeof payload.notes !== 'string') {
      errors.push('Field "notes" must be a string or null.');
    } else if (payload.notes.length > 2000) {
      errors.push('Field "notes" must not exceed 2000 characters.');
    } else {
      sanitized.notes = payload.notes.trim() || null;
    }
  } else if (!isUpdate) {
    sanitized.notes = null;
  }

  if (errors.length > 0) {
    return { isValid: false, errors };
  }

  return { isValid: true, errors: [], sanitized };
}

/**
 * Validates optional `?category=` query parameter on GET /api/v1/expenses.
 * @param {string | undefined} category
 * @returns {{ isValid: boolean, normalized?: string, error?: string }}
 */
function validateCategoryFilter(category) {
  if (category === undefined || category === '') {
    return { isValid: true, normalized: undefined };
  }
  if (typeof category !== 'string') {
    return {
      isValid: false,
      error: `Query parameter "category" must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`,
    };
  }
  const normalized = category.trim().toLowerCase();
  if (!ALLOWED_CATEGORIES.includes(normalized)) {
    return {
      isValid: false,
      error: `Invalid category "${category}". Allowed values: ${ALLOWED_CATEGORIES.join(', ')}.`,
    };
  }
  return { isValid: true, normalized };
}

module.exports = {
  ALLOWED_CATEGORIES,
  isValidUuid,
  isValidIsoDate,
  validateExpensePayload,
  validateCategoryFilter,
};
