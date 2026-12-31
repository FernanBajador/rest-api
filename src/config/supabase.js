const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Load .env.local first, falling back to .env
require('dotenv').config({
  path: [
    path.resolve(__dirname, '../../.env.local'),
    path.resolve(__dirname, '../../.env'),
  ],
});

let supabaseInstance = null;

/**
 * Returns a singleton Supabase client configured for stateless serverless execution.
 * Lazily initialized so unit tests and documentation routes can load without live DB credentials.
 */
function getSupabaseClient() {
  if (supabaseInstance) {
    return supabaseInstance;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    const error = new Error(
      'Missing SUPABASE_URL or SUPABASE_KEY environment variables. Check your .env file.'
    );
    error.statusCode = 500;
    throw error;
  }

  supabaseInstance = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return supabaseInstance;
}

module.exports = {
  getSupabaseClient,
};
