const { ALLOWED_CATEGORIES } = require('../validators/expenseValidator');

/**
 * Complete OpenAPI 3.0.3 Specification for the Expense / Budget Tracker RESTful API.
 * Documents every CRUD endpoint, request payload schema, success response schema,
 * and 400 / 404 / 500 error response examples.
 */
const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Expense / Budget Tracker RESTful API',
    version: '1.0.0',
    description:
      'A RESTful API for recording, categorizing, updating, and tracking personal or project expenses. Built with Node.js (Express), Supabase (PostgreSQL), and deployed on Vercel Serverless Functions.',
    contact: {
      name: 'API Support',
    },
  },
  servers: [
    {
      url: '/',
      description: 'Current Environment (Local or Vercel Deployment)',
    },
  ],
  tags: [
    {
      name: 'Expenses',
      description: 'Full CRUD operations on expense records',
    },
    {
      name: 'System',
      description: 'Health check and API metadata endpoints',
    },
  ],
  components: {
    parameters: {
      ExpenseIdParam: {
        name: 'id',
        in: 'path',
        required: true,
        description: 'Unique UUID v4 identifier of the expense record.',
        schema: {
          type: 'string',
          format: 'uuid',
          example: '550e8400-e29b-41d4-a716-446655440000',
        },
      },
      CategoryQueryParam: {
        name: 'category',
        in: 'query',
        required: false,
        description: 'Optional category filter to return only expenses in a specific category.',
        schema: {
          type: 'string',
          enum: ALLOWED_CATEGORIES,
          example: 'food',
        },
      },
    },
    schemas: {
      Expense: {
        type: 'object',
        required: ['id', 'title', 'amount', 'category', 'expense_date', 'created_at'],
        properties: {
          id: {
            type: 'string',
            format: 'uuid',
            description: 'Auto-generated UUID primary key.',
            example: '550e8400-e29b-41d4-a716-446655440000',
          },
          title: {
            type: 'string',
            minLength: 1,
            maxLength: 255,
            description: 'Short descriptive title for the expense.',
            example: 'Grocery Run',
          },
          amount: {
            type: 'number',
            format: 'double',
            exclusiveMinimum: true,
            minimum: 0,
            description: 'Monetary expense amount (must be strictly greater than 0).',
            example: 54.75,
          },
          category: {
            type: 'string',
            enum: ALLOWED_CATEGORIES,
            description: 'Expense category classification.',
            example: 'food',
          },
          expense_date: {
            type: 'string',
            format: 'date',
            description: 'Date the expense occurred (YYYY-MM-DD). Defaults to current date.',
            example: '2026-12-30',
          },
          notes: {
            type: 'string',
            nullable: true,
            maxLength: 2000,
            description: 'Optional notes or receipt details.',
            example: 'Weekly vegetables, fruit, and milk',
          },
          created_at: {
            type: 'string',
            format: 'date-time',
            description: 'ISO-8601 timestamp with timezone when the record was created.',
            example: '2026-12-30T14:22:54.000Z',
          },
        },
      },
      ExpenseInput: {
        type: 'object',
        required: ['title', 'amount', 'category'],
        properties: {
          title: {
            type: 'string',
            minLength: 1,
            maxLength: 255,
            description: 'Short descriptive title for the expense.',
            example: 'Grocery Run',
          },
          amount: {
            type: 'number',
            exclusiveMinimum: true,
            minimum: 0,
            description: 'Expense amount (must be > 0).',
            example: 54.75,
          },
          category: {
            type: 'string',
            enum: ALLOWED_CATEGORIES,
            description: 'Allowed category name.',
            example: 'food',
          },
          expense_date: {
            type: 'string',
            format: 'date',
            description: 'Optional ISO date (YYYY-MM-DD). Defaults to today on creation.',
            example: '2026-12-30',
          },
          notes: {
            type: 'string',
            nullable: true,
            maxLength: 2000,
            description: 'Optional notes.',
            example: 'Weekly vegetables, fruit, and milk',
          },
        },
      },
      ValidationErrorResponse: {
        type: 'object',
        required: ['error', 'message'],
        properties: {
          error: {
            type: 'string',
            example: 'Bad Request',
          },
          message: {
            type: 'string',
            example: 'Expense validation failed.',
          },
          details: {
            type: 'array',
            items: {
              type: 'string',
            },
            example: ['Field "amount" must be a number greater than 0.'],
          },
        },
      },
      NotFoundErrorResponse: {
        type: 'object',
        required: ['error', 'message'],
        properties: {
          error: {
            type: 'string',
            example: 'Not Found',
          },
          message: {
            type: 'string',
            example: 'Expense with ID "550e8400-e29b-41d4-a716-446655440099" was not found.',
          },
        },
      },
    },
  },
  paths: {
    '/api/v1/health': {
      get: {
        tags: ['System'],
        summary: 'Health check endpoint',
        description: 'Verifies that the REST API service is online and responsive.',
        responses: {
          200: {
            description: 'Service is healthy.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    version: { type: 'string', example: '1.0.0' },
                    timestamp: {
                      type: 'string',
                      format: 'date-time',
                      example: '2026-12-30T14:22:54.000Z',
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/expenses': {
      post: {
        tags: ['Expenses'],
        summary: 'Create a new expense',
        description:
          'Validates and inserts a new expense record into Supabase PostgreSQL. Rejects missing required fields or non-positive amounts.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ExpenseInput',
              },
              examples: {
                groceryExpense: {
                  summary: 'Valid grocery expense',
                  value: {
                    title: 'Grocery Run',
                    amount: 54.75,
                    category: 'food',
                    expense_date: '2026-12-30',
                    notes: 'Weekly vegetables, fruit, and milk',
                  },
                },
                internetBill: {
                  summary: 'Valid utility bill (default date)',
                  value: {
                    title: 'Internet Bill',
                    amount: 69.99,
                    category: 'utilities',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Expense created successfully.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: {
                      type: 'string',
                      example: 'Expense created successfully.',
                    },
                    data: {
                      $ref: '#/components/schemas/Expense',
                    },
                  },
                },
              },
            },
          },
          400: {
            description: 'Validation error (e.g., negative amount, invalid category, missing title).',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ValidationErrorResponse',
                },
                examples: {
                  negativeAmount: {
                    summary: 'Negative or zero amount',
                    value: {
                      error: 'Bad Request',
                      message: 'Expense validation failed.',
                      details: ['Field "amount" must be a number greater than 0.'],
                    },
                  },
                  missingFields: {
                    summary: 'Missing required fields',
                    value: {
                      error: 'Bad Request',
                      message: 'Expense validation failed.',
                      details: [
                        'Field "title" is required.',
                        'Field "category" is required.',
                      ],
                    },
                  },
                },
              },
            },
          },
        },
      },
      get: {
        tags: ['Expenses'],
        summary: 'List all expenses',
        description:
          'Retrieves all expenses ordered by most recent `expense_date` and `created_at`. Supports optional filtering via `?category=`.',
        parameters: [
          {
            $ref: '#/components/parameters/CategoryQueryParam',
          },
        ],
        responses: {
          200: {
            description: 'List of expenses returned successfully.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    count: {
                      type: 'integer',
                      example: 1,
                    },
                    data: {
                      type: 'array',
                      items: {
                        $ref: '#/components/schemas/Expense',
                      },
                    },
                  },
                },
              },
            },
          },
          400: {
            description: 'Invalid category filter supplied in query string.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ValidationErrorResponse',
                },
                example: {
                  error: 'Bad Request',
                  message:
                    'Invalid category "luxury". Allowed values: food, transport, utilities, entertainment, other.',
                  details: [
                    'Invalid category "luxury". Allowed values: food, transport, utilities, entertainment, other.',
                  ],
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/expenses/{id}': {
      get: {
        tags: ['Expenses'],
        summary: 'Retrieve a single expense by ID',
        description: 'Fetches a single expense record by its UUID primary key.',
        parameters: [
          {
            $ref: '#/components/parameters/ExpenseIdParam',
          },
        ],
        responses: {
          200: {
            description: 'Expense found and returned.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      $ref: '#/components/schemas/Expense',
                    },
                  },
                },
              },
            },
          },
          400: {
            description: 'Malformed UUID supplied in path.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ValidationErrorResponse',
                },
                example: {
                  error: 'Bad Request',
                  message: 'Invalid expense ID format. Expected a valid UUID.',
                  details: ['Parameter "id" ("abc-123") is not a valid UUID.'],
                },
              },
            },
          },
          404: {
            description: 'No expense exists with the given UUID.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/NotFoundErrorResponse',
                },
              },
            },
          },
        },
      },
      put: {
        tags: ['Expenses'],
        summary: 'Update an existing expense',
        description:
          'Replaces/updates fields on an existing expense record identified by UUID.',
        parameters: [
          {
            $ref: '#/components/parameters/ExpenseIdParam',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/ExpenseInput',
              },
              example: {
                title: 'Updated Grocery Run',
                amount: 62.4,
                category: 'food',
                expense_date: '2026-12-30',
                notes: 'Added extra household supplies',
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Expense updated successfully.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: {
                      type: 'string',
                      example: 'Expense updated successfully.',
                    },
                    data: {
                      $ref: '#/components/schemas/Expense',
                    },
                  },
                },
              },
            },
          },
          400: {
            description: 'Invalid UUID format or payload validation failure.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ValidationErrorResponse',
                },
                example: {
                  error: 'Bad Request',
                  message: 'Expense validation failed.',
                  details: ['Field "amount" must be a number greater than 0.'],
                },
              },
            },
          },
          404: {
            description: 'Expense with specified UUID was not found.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/NotFoundErrorResponse',
                },
              },
            },
          },
        },
      },
      delete: {
        tags: ['Expenses'],
        summary: 'Delete an expense',
        description: 'Permanently deletes an expense record by UUID and returns confirmation.',
        parameters: [
          {
            $ref: '#/components/parameters/ExpenseIdParam',
          },
        ],
        responses: {
          200: {
            description: 'Expense deleted successfully.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: {
                      type: 'string',
                      example: 'Expense deleted successfully.',
                    },
                    data: {
                      $ref: '#/components/schemas/Expense',
                    },
                  },
                },
              },
            },
          },
          400: {
            description: 'Invalid UUID format supplied in path.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ValidationErrorResponse',
                },
              },
            },
          },
          404: {
            description: 'Expense with specified UUID was not found.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/NotFoundErrorResponse',
                },
              },
            },
          },
        },
      },
    },
  },
};

module.exports = openApiSpec;
