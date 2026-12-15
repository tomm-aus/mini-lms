import { z } from "zod";
import { loginSchema, signupSchema } from "@/features/auth/schemas";
import {
  createConsultationSchema,
  listAllConsultationsSchema,
  listConsultationsSchema,
  updateConsultationSchema,
} from "@/features/consultations/schemas";
import {
  consultationPageSchema,
  consultationSchema,
  consultationStatsSchema,
} from "@/features/consultations/types";
import { PROBLEM_TYPE_BASE } from "@/lib/api/api-error";
import { API_BASE } from "@/lib/api/client";
import { Permission } from "@/lib/auth/permissions";

type Schema = Record<string, unknown>;

/** Makes a JSON Schema from a Zod schema. Requests use the input form. */
function toJsonSchema(schema: z.ZodType, io: "input" | "output"): Schema {
  const jsonSchema: Schema = z.toJSONSchema(schema, { io });
  // OpenAPI 3.1 sets the JSON Schema dialect for the full document.
  delete jsonSchema.$schema;
  return jsonSchema;
}

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: Schema) => ({ "application/json": { schema } });

/** Makes a response with a problem body, as RFC 9457 specifies. */
const problem = (description: string) => ({
  description,
  content: { "application/problem+json": { schema: ref("Problem") } },
});

const PROBLEMS = {
  400: problem("The request is not valid. errors gives each invalid value."),
  401: problem("You are not logged in, or your session ended."),
  403: problem("You do not have the permission, or the Origin is wrong."),
  404: problem("The consultation does not exist or is not yours."),
  413: problem("The request body is larger than 16 KB."),
  503: problem("Supabase Auth cannot answer now. Try again later."),
};

const ETAG_HEADER = {
  ETag: {
    description: "The version of the consultation. Send it in If-Match.",
    schema: { type: "string", example: '"1"' },
  },
};

const ID_PARAMETER = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};

/** Makes query parameters from the fields of a Zod object. */
function queryParameters(schema: z.ZodObject) {
  const { properties = {}, required = [] } = toJsonSchema(schema, "input") as {
    properties?: Record<string, Schema>;
    required?: string[];
  };
  return Object.entries(properties).map(([name, property]) => ({
    name,
    in: "query",
    required: required.includes(name),
    schema: property,
  }));
}

/**
 * Tells who can use an operation. If there is no permission, login is not
 * necessary.
 */
function needs(permission?: Permission) {
  if (!permission) return { security: [] };
  return {
    "x-permission": permission,
    description: `Needs the \`${permission}\` permission.`,
  };
}

function dataOf(name: string): Schema {
  return {
    type: "object",
    required: ["data"],
    properties: { data: ref(name) },
  };
}

const PROBLEM_SCHEMA: Schema = {
  type: "object",
  description: "An error, as RFC 9457 specifies.",
  required: ["type", "title", "status"],
  properties: {
    type: {
      type: "string",
      format: "uri",
      description: `Identifies the error. It starts with ${PROBLEM_TYPE_BASE}.`,
    },
    title: { type: "string", description: "A message for the user." },
    status: { type: "integer" },
    detail: { type: "string" },
    instance: {
      type: "string",
      description: "Identifies this error. Give it when you report a problem.",
      example: "urn:uuid:7f1e0c3a-1b2c-4d5e-8f90-1a2b3c4d5e6f",
    },
    errors: {
      type: "array",
      description: "Each invalid value. Only in a 400 response.",
      items: {
        type: "object",
        required: ["detail"],
        properties: {
          detail: { type: "string" },
          pointer: {
            type: "string",
            description: "A JSON Pointer to the field in the body.",
            example: "#/scheduledAt",
          },
          parameter: {
            type: "string",
            description: "The name of the query parameter.",
          },
        },
      },
    },
  },
};

/**
 * Each route can send 500. The proxy can send 503 for each route if Supabase
 * Auth does not answer.
 */
function addSharedResponses<Paths extends Record<string, object>>(
  paths: Paths,
): Paths {
  const shared = {
    500: problem("An error that the server did not expect."),
    503: PROBLEMS[503],
  };
  Object.values(paths).forEach((pathItem) =>
    Object.values(pathItem)
      .filter((operation) => "responses" in operation)
      .forEach((operation: { responses: object }) => {
        operation.responses = { ...operation.responses, ...shared };
      }),
  );
  return paths;
}

/** Makes the OpenAPI 3.1 document for the API from the Zod schemas. */
export function buildOpenApiDocument() {
  return {
    openapi: "3.1.0",
    info: {
      title: "Mini LMS API",
      version: "1.0.0",
      license: { name: "Proprietary. All rights reserved." },
      description:
        "The API for the Mini LMS web app. All error responses use RFC 9457. docs/api.md gives the rules.",
    },
    servers: [{ url: API_BASE }],
    security: [{ sessionCookie: [] }],
    tags: [
      { name: "Auth", description: "Accounts and sessions." },
      { name: "Consultations", description: "A student's own consultations." },
      { name: "Admin", description: "All consultations. Read only." },
    ],
    paths: addSharedResponses({
      "/auth/signup": {
        post: {
          tags: ["Auth"],
          operationId: "signUp",
          summary: "Make an account and log in",
          ...needs(),
          requestBody: { required: true, content: json(ref("SignupRequest")) },
          responses: {
            201: {
              description: "The account exists. The session cookie is set.",
              content: json(dataOf("UserId")),
            },
            400: PROBLEMS[400],
            409: problem("An account with this email exists."),
            413: PROBLEMS[413],
            429: problem("Too many signups. Try again later."),
            503: PROBLEMS[503],
          },
        },
      },
      "/auth/login": {
        post: {
          tags: ["Auth"],
          operationId: "logIn",
          summary: "Log in",
          ...needs(),
          requestBody: { required: true, content: json(ref("LoginRequest")) },
          responses: {
            200: {
              description: "The session cookie is set.",
              content: json(dataOf("UserId")),
            },
            400: PROBLEMS[400],
            401: problem("The email or password is incorrect."),
            413: PROBLEMS[413],
            429: problem("Too many attempts. Try again later."),
            503: PROBLEMS[503],
          },
        },
      },
      "/auth/logout": {
        post: {
          tags: ["Auth"],
          operationId: "logOut",
          summary: "Log out",
          description: "Ends this session at once. Other sessions continue.",
          responses: {
            204: { description: "The session ended." },
            403: PROBLEMS[403],
          },
        },
      },
      "/consultations": {
        get: {
          tags: ["Consultations"],
          operationId: "listConsultations",
          summary: "List your consultations",
          ...needs(Permission.ManageOwnConsultations),
          parameters: queryParameters(listConsultationsSchema),
          responses: {
            200: {
              description: "One page of your consultations.",
              content: json(ref("ConsultationPage")),
            },
            400: PROBLEMS[400],
            401: PROBLEMS[401],
            403: PROBLEMS[403],
          },
        },
        post: {
          tags: ["Consultations"],
          operationId: "createConsultation",
          summary: "Book a consultation",
          ...needs(Permission.ManageOwnConsultations),
          requestBody: {
            required: true,
            content: json(ref("CreateConsultationRequest")),
          },
          responses: {
            201: {
              description: "The consultation is booked.",
              content: json(dataOf("Consultation")),
            },
            400: PROBLEMS[400],
            401: PROBLEMS[401],
            403: PROBLEMS[403],
            409: problem("You have a consultation at this time."),
            413: PROBLEMS[413],
          },
        },
      },
      "/consultations/stats": {
        get: {
          tags: ["Consultations"],
          operationId: "getConsultationStats",
          summary: "Count your consultations",
          ...needs(Permission.ManageOwnConsultations),
          responses: {
            200: {
              description: "The totals.",
              content: json(dataOf("ConsultationStats")),
            },
            401: PROBLEMS[401],
            403: PROBLEMS[403],
          },
        },
      },
      "/consultations/{id}": {
        parameters: [ID_PARAMETER],
        get: {
          tags: ["Consultations"],
          operationId: "getConsultation",
          summary: "Get one of your consultations",
          ...needs(Permission.ManageOwnConsultations),
          responses: {
            200: {
              description: "The consultation.",
              headers: ETAG_HEADER,
              content: json(dataOf("Consultation")),
            },
            401: PROBLEMS[401],
            403: PROBLEMS[403],
            404: PROBLEMS[404],
          },
        },
        patch: {
          tags: ["Consultations"],
          operationId: "updateConsultation",
          summary: "Reschedule, complete, reopen or cancel a consultation",
          ...needs(Permission.ManageOwnConsultations),
          parameters: [
            {
              name: "If-Match",
              in: "header",
              required: true,
              description:
                "The ETag of the version that you change. If the consultation changed after you got it, the API sends 412.",
              schema: { type: "string", example: '"1"' },
            },
          ],
          requestBody: {
            required: true,
            content: json(ref("UpdateConsultationRequest")),
          },
          responses: {
            200: {
              description: "The changed consultation, with its new ETag.",
              headers: ETAG_HEADER,
              content: json(dataOf("Consultation")),
            },
            400: PROBLEMS[400],
            401: PROBLEMS[401],
            403: PROBLEMS[403],
            404: PROBLEMS[404],
            409: problem("The change is not possible in the current status."),
            412: problem("The consultation changed after you got it."),
            413: PROBLEMS[413],
            428: problem("The If-Match header is missing."),
          },
        },
      },
      "/admin/consultations": {
        get: {
          tags: ["Admin"],
          operationId: "listAllConsultations",
          summary: "List all consultations",
          ...needs(Permission.ReadAllConsultations),
          parameters: queryParameters(listAllConsultationsSchema),
          responses: {
            200: {
              description: "One page of all consultations, latest first.",
              content: json(ref("ConsultationPage")),
            },
            400: PROBLEMS[400],
            401: PROBLEMS[401],
            403: PROBLEMS[403],
          },
        },
      },
    }),
    components: {
      securitySchemes: {
        sessionCookie: {
          type: "apiKey",
          in: "cookie",
          name: "sb-<project>-auth-token",
          description:
            "An httpOnly cookie. Login and signup set it. Browser JavaScript cannot read it.",
        },
      },
      schemas: {
        Problem: PROBLEM_SCHEMA,
        UserId: {
          type: "object",
          required: ["id"],
          properties: { id: { type: "string", format: "uuid" } },
        },
        Consultation: toJsonSchema(consultationSchema, "output"),
        ConsultationPage: toJsonSchema(consultationPageSchema, "output"),
        ConsultationStats: toJsonSchema(consultationStatsSchema, "output"),
        SignupRequest: toJsonSchema(signupSchema, "input"),
        LoginRequest: toJsonSchema(loginSchema, "input"),
        CreateConsultationRequest: toJsonSchema(
          createConsultationSchema,
          "input",
        ),
        UpdateConsultationRequest: {
          ...toJsonSchema(updateConsultationSchema, "input"),
          description: "Send scheduledAt or status. Do not send both.",
          minProperties: 1,
          maxProperties: 1,
        },
      },
    },
  };
}
