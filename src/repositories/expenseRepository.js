const { getSupabaseClient } = require('../config/supabase');

const TABLE_NAME = 'expenses';

/**
 * Inserts a new expense row into Supabase and returns the created record.
 * @param {object} expenseData
 */
async function createExpense(expenseData) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert([expenseData])
    .select('*')
    .single();

  if (error) {
    throw error;
  }
  return {
    ...data,
    amount: Number(data.amount),
  };
}

/**
 * Fetches all expenses ordered by most recent `expense_date` and `created_at`,
 * optionally filtered by `category`.
 * @param {{ category?: string }} filters
 */
async function listExpenses({ category } = {}) {
  const supabase = getSupabaseClient();
  let query = supabase
    .from(TABLE_NAME)
    .select('*')
    .order('expense_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data || []).map((row) => ({
    ...row,
    amount: Number(row.amount),
  }));
}

/**
 * Fetches a single expense by UUID. Returns `null` when not found.
 * @param {string} id
 */
async function getExpenseById(id) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    ...data,
    amount: Number(data.amount),
  };
}

/**
 * Updates an existing expense by UUID. Returns `null` if no matching row exists.
 * @param {string} id
 * @param {object} updates
 */
async function updateExpense(id, updates) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(updates)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    ...data,
    amount: Number(data.amount),
  };
}

/**
 * Deletes an expense by UUID. Returns the deleted row, or `null` if not found.
 * @param {string} id
 */
async function deleteExpense(id) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    ...data,
    amount: Number(data.amount),
  };
}

module.exports = {
  createExpense,
  listExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
};
