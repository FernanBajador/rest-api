const express = require('express');
const {
  createExpenseHandler,
  listExpensesHandler,
  getExpenseByIdHandler,
  updateExpenseHandler,
  deleteExpenseHandler,
} = require('../controllers/expenseController');

const router = express.Router();

// Collection endpoints: /api/v1/expenses
router.post('/', createExpenseHandler);
router.get('/', listExpensesHandler);

// Single-resource endpoints: /api/v1/expenses/:id
router.get('/:id', getExpenseByIdHandler);
router.put('/:id', updateExpenseHandler);
router.delete('/:id', deleteExpenseHandler);

module.exports = router;
