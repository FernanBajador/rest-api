const { metric } = require('@vercel/functions');
const expenseRepository = require('../repositories/expenseRepository');
const {
  isValidUuid,
  validateExpensePayload,
  validateCategoryFilter,
} = require('../validators/expenseValidator');

/**
 * Helper to emit low-cardinality Vercel Custom Metrics (no-op outside Vercel).
 */
function recordOperationMetric(operation, outcome, startedAt) {
  metric('expenses.operation', 1, { operation, outcome });
  metric('expenses.duration_ms', performance.now() - startedAt, { operation });
}

/**
 * POST /api/v1/expenses
 * Creates a new expense entry.
 */
async function createExpenseHandler(req, res, next) {
  const startedAt = performance.now();
  try {
    const validation = validateExpensePayload(req.body, { isUpdate: false });
    if (!validation.isValid) {
      recordOperationMetric('create', 'validation_error', startedAt);
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Expense validation failed.',
        details: validation.errors,
      });
    }

    const created = await expenseRepository.createExpense(validation.sanitized);
    recordOperationMetric('create', 'success', startedAt);

    return res.status(201).json({
      message: 'Expense created successfully.',
      data: created,
    });
  } catch (err) {
    recordOperationMetric('create', 'error', startedAt);
    return next(err);
  }
}

/**
 * GET /api/v1/expenses
 * Lists all expenses, supporting optional `?category=` filtering.
 */
async function listExpensesHandler(req, res, next) {
  const startedAt = performance.now();
  try {
    const categoryCheck = validateCategoryFilter(req.query.category);
    if (!categoryCheck.isValid) {
      recordOperationMetric('list', 'validation_error', startedAt);
      return res.status(400).json({
        error: 'Bad Request',
        message: categoryCheck.error,
        details: [categoryCheck.error],
      });
    }

    const expenses = await expenseRepository.listExpenses({
      category: categoryCheck.normalized,
    });
    recordOperationMetric('list', 'success', startedAt);

    return res.status(200).json({
      count: expenses.length,
      data: expenses,
    });
  } catch (err) {
    recordOperationMetric('list', 'error', startedAt);
    return next(err);
  }
}

/**
 * GET /api/v1/expenses/:id
 * Retrieves a single expense by UUID.
 */
async function getExpenseByIdHandler(req, res, next) {
  const startedAt = performance.now();
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      recordOperationMetric('get_by_id', 'validation_error', startedAt);
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid expense ID format. Expected a valid UUID.',
        details: [`Parameter "id" ("${id}") is not a valid UUID.`],
      });
    }

    const expense = await expenseRepository.getExpenseById(id);
    if (!expense) {
      recordOperationMetric('get_by_id', 'not_found', startedAt);
      return res.status(404).json({
        error: 'Not Found',
        message: `Expense with ID "${id}" was not found.`,
      });
    }

    recordOperationMetric('get_by_id', 'success', startedAt);
    return res.status(200).json({
      data: expense,
    });
  } catch (err) {
    recordOperationMetric('get_by_id', 'error', startedAt);
    return next(err);
  }
}

/**
 * PUT /api/v1/expenses/:id
 * Updates an existing expense by UUID.
 */
async function updateExpenseHandler(req, res, next) {
  const startedAt = performance.now();
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      recordOperationMetric('update', 'validation_error', startedAt);
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid expense ID format. Expected a valid UUID.',
        details: [`Parameter "id" ("${id}") is not a valid UUID.`],
      });
    }

    const validation = validateExpensePayload(req.body, { isUpdate: true });
    if (!validation.isValid) {
      recordOperationMetric('update', 'validation_error', startedAt);
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Expense validation failed.',
        details: validation.errors,
      });
    }

    const updated = await expenseRepository.updateExpense(id, validation.sanitized);
    if (!updated) {
      recordOperationMetric('update', 'not_found', startedAt);
      return res.status(404).json({
        error: 'Not Found',
        message: `Expense with ID "${id}" was not found.`,
      });
    }

    recordOperationMetric('update', 'success', startedAt);
    return res.status(200).json({
      message: 'Expense updated successfully.',
      data: updated,
    });
  } catch (err) {
    recordOperationMetric('update', 'error', startedAt);
    return next(err);
  }
}

/**
 * DELETE /api/v1/expenses/:id
 * Deletes an expense by UUID.
 */
async function deleteExpenseHandler(req, res, next) {
  const startedAt = performance.now();
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      recordOperationMetric('delete', 'validation_error', startedAt);
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid expense ID format. Expected a valid UUID.',
        details: [`Parameter "id" ("${id}") is not a valid UUID.`],
      });
    }

    const deleted = await expenseRepository.deleteExpense(id);
    if (!deleted) {
      recordOperationMetric('delete', 'not_found', startedAt);
      return res.status(404).json({
        error: 'Not Found',
        message: `Expense with ID "${id}" was not found.`,
      });
    }

    recordOperationMetric('delete', 'success', startedAt);
    return res.status(200).json({
      message: 'Expense deleted successfully.',
      data: deleted,
    });
  } catch (err) {
    recordOperationMetric('delete', 'error', startedAt);
    return next(err);
  }
}

module.exports = {
  createExpenseHandler,
  listExpensesHandler,
  getExpenseByIdHandler,
  updateExpenseHandler,
  deleteExpenseHandler,
};
