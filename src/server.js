const path = require('path');
require('dotenv').config({
  path: [
    path.resolve(__dirname, '../.env.local'),
    path.resolve(__dirname, '../.env'),
  ],
});
const app = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Expense Tracker API listening on http://localhost:${PORT}`);
  console.log(`Swagger UI Documentation: http://localhost:${PORT}/docs`);
  console.log(`OpenAPI JSON Spec:        http://localhost:${PORT}/openapi.json`);
});
