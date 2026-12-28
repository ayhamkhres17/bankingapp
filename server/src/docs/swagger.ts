export const swaggerDocument = {
  openapi: "3.0.3",

  info: {
    title: "Banking Application API",
    version: "1.0.0",
    description:
      "REST API for the full-stack banking interview project.",
  },

  servers: [
    {
      url: "/",
      description: "Local development server",
    },
  ],

  tags: [
    {
      name: "System",
      description: "System health endpoints",
    },
    {
      name: "Authentication",
      description: "Registration, verification, and login",
    },
    {
      name: "Users",
      description: "Authenticated user operations",
    },
    {
      name: "Transactions",
      description: "Money transfers and transaction history",
    },
  ],

  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey", in: "cookie", name: "nb_access",
      },
    },

    schemas: {
      RegisterRequest: {
        type: "object",
        required: ["email", "password", "phone"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "user@example.com",
          },
          password: {
            type: "string",
            format: "password",
            example: "TestBank123!",
          },
          phone: {
            type: "string",
            example: "+972501234567",
          },
        },
      },

      VerifyRequest: {
        type: "object",
        required: ["email", "code"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "user@example.com",
          },
          code: {
            type: "string",
            example: "123456",
          },
        },
      },

      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "user@example.com",
          },
          password: {
            type: "string",
            format: "password",
            example: "TestBank123!",
          },
        },
      },

      TransferRequest: {
        type: "object",
        required: ["recipientEmail", "amount"],
        properties: {
          recipientEmail: {
            type: "string",
            format: "email",
            example: "receiver@example.com",
          },
          amount: {
            type: "integer",
            minimum: 1,
            example: 500,
          },
        },
      },

      User: {
        type: "object",
        properties: {
          id: {
            type: "string",
            example: "66d123456789abcdef123456",
          },
          email: {
            type: "string",
            format: "email",
          },
          phone: {
            type: "string",
          },
          balance: {
            type: "number",
          },
          isVerified: {
            type: "boolean",
          },
          createdAt: {
            type: "string",
            format: "date-time",
          },
        },
      },

      Error: {
        type: "object",
        properties: {
          message: {
            type: "string",
          },
        },
      },
    },
  },

  paths: {
    "/api/auth/session": { get: { tags: ["Authentication"], security: [{ cookieAuth: [] }],
      responses: { "204": { description: "Active" }, "401": { description: "Access required" } } } },
    "/api/auth/refresh": { post: { tags: ["Authentication"], summary: "Rotate nb_refresh cookie",
      responses: { "204": { description: "Cookies renewed" }, "401": { description: "Login required" } } } },
    "/api/auth/logout": { post: { tags: ["Authentication"],
      responses: { "204": { description: "Session revoked" } } } },
    "/api/chat": { post: {
      summary: "General banking customer support", security: [{ cookieAuth: [] }],
      requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["messages"], properties: { messages: { type: "array", items: { type: "object", properties: { role: { type: "string", enum: ["user", "assistant"] }, content: { type: "string" } } } } } } } } },
      responses: { "200": { description: "Chat reply" }, "400": { description: "Invalid request" }, "401": { description: "Unauthorized" }, "502": { description: "AI unavailable" } }
    } },
    "/api/assistant": { post: {
      summary: "Account-aware AI assistant", security: [{ cookieAuth: [] }],
      requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["message"], properties: { message: { type: "string" } } } } } },
      responses: { "200": { description: "Assistant reply" }, "400": { description: "Invalid request" }, "401": { description: "Unauthorized" }, "500": { description: "AI unavailable" } }
    } },
    "/api/transfers/{id}/video": { get: {
      summary: "Get video call link for a transfer participant", security: [{ cookieAuth: [] }],
      parameters: [{ in: "path", name: "id", required: true, schema: { type: "string" } }],
      responses: { "200": { description: "Video meeting URL" }, "401": { description: "Unauthorized" }, "404": { description: "Transfer not found" } }
    } },
    "/api/health": {
      get: {
        tags: ["System"],
        summary: "Check API health",

        responses: {
          "200": {
            description: "Server is running",
            content: {
              "application/json": {
                example: {
                  status: "ok",
                },
              },
            },
          },
        },
      },
    },

    "/api/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register a new user",

        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegisterRequest",
              },
            },
          },
        },

        responses: {
          "201": {
            description:
              "Registration started and verification email sent",
          },

          "400": {
            description: "Validation failed",
          },

          "409": {
            description: "Email already registered",
          },

          "502": {
            description:
              "Verification email could not be sent",
          },

          "500": {
            description: "Internal server error",
          },
        },
      },
    },

    "/api/auth/verify": {
      post: {
        tags: ["Authentication"],
        summary: "Verify account using OTP",

        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/VerifyRequest",
              },
            },
          },
        },

        responses: {
          "200": {
            description: "Account verified",
          },

          "400": {
            description:
              "Invalid, expired, or already-used verification code",
          },

          "404": {
            description: "User not found",
          },

          "500": {
            description: "Internal server error",
          },
        },
      },
    },

    "/api/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Login and set HttpOnly cookies",

        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/LoginRequest",
              },
            },
          },
        },

        responses: {
          "200": {
            description:
              "Login successful. Sets cookies and returns user data.",
          },

          "400": {
            description: "Invalid request data",
          },

          "401": {
            description: "Invalid email or password",
          },

          "403": {
            description: "Account not verified",
          },

          "500": {
            description: "Internal server error",
          },
        },
      },
    },

    "/api/users/me": {
      get: {
        tags: ["Users"],
        summary: "Get authenticated user",

        security: [
          {
            cookieAuth: [],
          },
        ],

        responses: {
          "200": {
            description: "Current user returned",
          },

          "401": {
            description:
              "Missing, invalid, or expired JWT",
          },

          "404": {
            description: "User not found",
          },

          "500": {
            description: "Internal server error",
          },
        },
      },
    },

    "/api/transfers": {
      post: {
        tags: ["Transactions"],
        summary: "Transfer money to another user",

        security: [
          {
            cookieAuth: [],
          },
        ],

        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/TransferRequest",
              },
            },
          },
        },

        responses: {
          "200": {
            description:
              "Transfer completed successfully",
          },

          "400": {
            description:
              "Invalid transfer, insufficient funds, or self-transfer",
          },

          "401": {
            description: "Authentication required",
          },

          "404": {
            description: "Recipient not found",
          },

          "500": {
            description: "Internal server error",
          },
        },
      },
    },

    "/api/transactions": {
      get: {
        tags: ["Transactions"],
        summary:
          "Get the authenticated user's recent transactions",

        security: [
          {
            cookieAuth: [],
          },
        ],

        responses: {
          "200": {
            description:
              "Transaction history returned",
          },

          "401": {
            description: "Authentication required",
          },

          "500": {
            description: "Internal server error",
          },
        },
      },
    },
  },
};