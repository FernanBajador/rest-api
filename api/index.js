/**
 * Vercel Serverless Function entrypoint.
 * Exports the configured Express application to run on Vercel Fluid Compute (Node.js runtime).
 */
const app = require('../src/app');

module.exports = app;
