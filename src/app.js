const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const openApiSpec = require('./docs/openapi');
const expenseRoutes = require('./routes/expenseRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Global middleware
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Root discovery endpoint
app.get('/', (_req, res) => {
  res.status(200).json({
    name: 'Expense / Budget Tracker RESTful API',
    version: '1.0.0',
    documentation_url: '/docs',
    openapi_spec_url: '/openapi.json',
    endpoints: {
      health: '/api/v1/health',
      expenses: '/api/v1/expenses',
    },
  });
});

// System health check
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Raw OpenAPI 3.0 JSON specification
app.get('/openapi.json', (_req, res) => {
  res.status(200).json(openApiSpec);
});

// Interactive Swagger UI documentation (uses CDN assets so it works reliably on Vercel Serverless)
const SWAGGER_CDN_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2';
app.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, {
    customSiteTitle: 'Expense Tracker API — Swagger Docs',
    customCssUrl: `${SWAGGER_CDN_BASE}/swagger-ui.min.css`,
    customJs: [
      `${SWAGGER_CDN_BASE}/swagger-ui-bundle.min.js`,
      `${SWAGGER_CDN_BASE}/swagger-ui-standalone-preset.min.js`,
    ],
  })
);

// Primary versioned REST resource routes
app.use('/api/v1/expenses', expenseRoutes);

// 404 fallback & centralized error middleware
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
