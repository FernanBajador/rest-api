const request = require('supertest');
const app = require('../src/app');
const expenseRepository = require('../src/repositories/expenseRepository');

// Mock the Supabase repository layer so unit tests execute fast and deterministically offline
jest.mock('../src/repositories/expenseRepository');

describe('Expense / Budget Tracker RESTful API (/api/v1/expenses)', () => {
  const EXISTING_ID = '550e8400-e29b-41d4-a716-446655440000';
  const MISSING_ID = '550e8400-e29b-41d4-a716-446655440099';

  const sampleExpense = {
    id: EXISTING_ID,
    title: 'Grocery Run',
    amount: 54.75,
    category: 'food',
    expense_date: '2026-12-30',
    notes: 'Weekly vegetables and milk',
    created_at: '2026-12-30T14:22:54.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('1. POST /api/v1/expenses — creates a new expense (201) and rejects invalid payloads (400)', async () => {
    expenseRepository.createExpense.mockResolvedValue(sampleExpense);

    // Valid creation -> 201 Created
    const createRes = await request(app).post('/api/v1/expenses').send({
      title: 'Grocery Run',
      amount: 54.75,
      category: 'food',
      expense_date: '2026-12-30',
      notes: 'Weekly vegetables and milk',
    });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.message).toBe('Expense created successfully.');
    expect(createRes.body.data).toEqual(sampleExpense);
    expect(expenseRepository.createExpense).toHaveBeenCalledTimes(1);

    // Invalid payload (negative amount & missing category) -> 400 Bad Request
    const invalidRes = await request(app).post('/api/v1/expenses').send({
      title: 'Invalid Expense',
      amount: -15,
    });

    expect(invalidRes.statusCode).toBe(400);
    expect(invalidRes.body.error).toBe('Bad Request');
    expect(invalidRes.body.details).toEqual(
      expect.arrayContaining([
        'Field "amount" must be a number greater than 0.',
        'Field "category" is required.',
      ])
    );
  });

  test('2. GET /api/v1/expenses — fetches all expenses and supports ?category= filter (200)', async () => {
    const secondExpense = {
      id: '660e8400-e29b-41d4-a716-446655440001',
      title: 'Internet Bill',
      amount: 69.99,
      category: 'utilities',
      expense_date: '2026-12-29',
      notes: null,
      created_at: '2026-12-29T10:00:00.000Z',
    };

    // Unfiltered list
    expenseRepository.listExpenses.mockResolvedValueOnce([sampleExpense, secondExpense]);
    const listRes = await request(app).get('/api/v1/expenses');

    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.count).toBe(2);
    expect(listRes.body.data).toHaveLength(2);
    expect(expenseRepository.listExpenses).toHaveBeenCalledWith({ category: undefined });

    // Filtered by ?category=food
    expenseRepository.listExpenses.mockResolvedValueOnce([sampleExpense]);
    const filteredRes = await request(app).get('/api/v1/expenses?category=food');

    expect(filteredRes.statusCode).toBe(200);
    expect(filteredRes.body.count).toBe(1);
    expect(filteredRes.body.data[0].category).toBe('food');
    expect(expenseRepository.listExpenses).toHaveBeenCalledWith({ category: 'food' });
  });

  test('3. GET /api/v1/expenses/:id — retrieves an expense by ID (200) and handles non-existent ID (404)', async () => {
    // Existing ID -> 200 OK
    expenseRepository.getExpenseById.mockResolvedValueOnce(sampleExpense);
    const foundRes = await request(app).get(`/api/v1/expenses/${EXISTING_ID}`);

    expect(foundRes.statusCode).toBe(200);
    expect(foundRes.body.data).toEqual(sampleExpense);

    // Non-existent UUID -> 404 Not Found
    expenseRepository.getExpenseById.mockResolvedValueOnce(null);
    const missingRes = await request(app).get(`/api/v1/expenses/${MISSING_ID}`);

    expect(missingRes.statusCode).toBe(404);
    expect(missingRes.body.error).toBe('Not Found');
    expect(missingRes.body.message).toContain(MISSING_ID);
  });

  test('4. PUT /api/v1/expenses/:id — updates an existing expense (200) and handles 400 / 404', async () => {
    const updatedExpense = {
      ...sampleExpense,
      title: 'Updated Grocery Run',
      amount: 65.0,
    };

    // Valid update -> 200 OK
    expenseRepository.updateExpense.mockResolvedValueOnce(updatedExpense);
    const updateRes = await request(app).put(`/api/v1/expenses/${EXISTING_ID}`).send({
      title: 'Updated Grocery Run',
      amount: 65.0,
      category: 'food',
      expense_date: '2026-12-30',
      notes: 'Weekly vegetables and milk',
    });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.message).toBe('Expense updated successfully.');
    expect(updateRes.body.data.amount).toBe(65.0);

    // Zero amount -> 400 Bad Request
    const badUpdateRes = await request(app).put(`/api/v1/expenses/${EXISTING_ID}`).send({
      title: 'Zero Amount',
      amount: 0,
      category: 'food',
    });
    expect(badUpdateRes.statusCode).toBe(400);

    // Non-existent UUID -> 404 Not Found
    expenseRepository.updateExpense.mockResolvedValueOnce(null);
    const notFoundUpdateRes = await request(app).put(`/api/v1/expenses/${MISSING_ID}`).send({
      title: 'Ghost Expense',
      amount: 20.0,
      category: 'other',
    });
    expect(notFoundUpdateRes.statusCode).toBe(404);
  });

  test('5. DELETE /api/v1/expenses/:id — deletes an expense (200) and handles non-existent ID (404)', async () => {
    // Existing ID -> 200 OK
    expenseRepository.deleteExpense.mockResolvedValueOnce(sampleExpense);
    const deleteRes = await request(app).delete(`/api/v1/expenses/${EXISTING_ID}`);

    expect(deleteRes.statusCode).toBe(200);
    expect(deleteRes.body.message).toBe('Expense deleted successfully.');
    expect(deleteRes.body.data.id).toBe(EXISTING_ID);

    // Non-existent UUID -> 404 Not Found
    expenseRepository.deleteExpense.mockResolvedValueOnce(null);
    const missingDeleteRes = await request(app).delete(`/api/v1/expenses/${MISSING_ID}`);

    expect(missingDeleteRes.statusCode).toBe(404);
    expect(missingDeleteRes.body.error).toBe('Not Found');
  });

  test('6. GET /api/v1/health — returns 200 OK JSON health status for CI/CD smoke checks', async () => {
    const healthRes = await request(app).get('/api/v1/health');

    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.headers['content-type']).toMatch(/application\/json/);
    expect(healthRes.body).toEqual(
      expect.objectContaining({
        status: 'ok',
        version: '1.0.0',
        timestamp: expect.any(String),
      })
    );
  });
});
