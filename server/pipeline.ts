import { GoogleGenAI, Type } from '@google/genai';
import { 
  AppSchema, 
  CompileResult, 
  IntentExtraction, 
  PipelineStageLog, 
  SystemDesign, 
  ValidationIssue 
} from '../src/types';

// Initialize Gemini SDK with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const MODEL_NAME = 'gemini-3.5-flash';

// Pricing: $0.075 / 1M input, $0.30 / 1M output
const PRICE_INPUT_PER_TOKEN = 0.075 / 1000000;
const PRICE_OUTPUT_PER_TOKEN = 0.30 / 1000000;

function calculateCost(inputTokens: number, outputTokens: number): number {
  return (inputTokens * PRICE_INPUT_PER_TOKEN) + (outputTokens * PRICE_OUTPUT_PER_TOKEN);
}

// Resilient API Call wrapper with automatic backoff retry and model fallback
async function generateContentResilient(params: Parameters<typeof ai.models.generateContent>[0], maxRetries = 3, initialDelayMs = 1000): ReturnType<typeof ai.models.generateContent> {
  let attempt = 0;
  let currentModel = params.model || MODEL_NAME;
  
  while (true) {
    try {
      const response = await ai.models.generateContent({
        ...params,
        model: currentModel
      });
      return response;
    } catch (err: any) {
      attempt++;
      const errStr = String(err?.message || err || '').toLowerCase();
      const isTransient = errStr.includes('503') || 
                          errStr.includes('high demand') || 
                          errStr.includes('busy') || 
                          errStr.includes('unavailable') || 
                          errStr.includes('overloaded') || 
                          errStr.includes('429') || 
                          errStr.includes('rate limit');
      
      if (isTransient && attempt <= maxRetries) {
        // Calculate backoff delay with standard decay
        const delay = initialDelayMs * Math.pow(1.5, attempt - 1) + Math.random() * 300;
        console.warn(`[Pipeline Resiliency] Transient Gemini error encountered: "${err?.message || err}". Retrying in ${delay.toFixed(0)}ms (attempt ${attempt}/${maxRetries})...`);
        
        // Immediately switch to stable 'gemini-3.1-flash-lite' to guarantee pipeline execution
        if (currentModel !== 'gemini-3.1-flash-lite') {
          console.warn(`[Pipeline Resiliency] Switching fallback model to 'gemini-3.1-flash-lite' to bypass capacity/high-demand errors.`);
          currentModel = 'gemini-3.1-flash-lite';
        }
        
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw err;
    }
  }
}

/**
 * Stage 1: Intent Extraction
 */
async function runIntentExtraction(userPrompt: string): Promise<{ intent: IntentExtraction, log: PipelineStageLog }> {
  const startTime = Date.now();
  
  const systemInstruction = `You are a requirements analyst. Your job is to extract the user's intent from an open-ended software prompt.
Analyze the user's prompt and extract structured requirements.
If the prompt is vague (e.g., "make a website"), conflicting, or incomplete, document these assumptions clearly under a warnings/assumptions context, but still produce a viable set of features, entities, and roles that would satisfy a basic interpretation.

You MUST respond strictly in JSON matching the following schema structure:
{
  "appName": "string (a descriptive name)",
  "description": "string (short description)",
  "features": ["string (key feature descriptions)"],
  "userRoles": ["string (roles like Admin, Customer, etc.)"],
  "entities": ["string (data entities like Contact, Product, Order, etc.)"],
  "hasPremiumFeatures": boolean,
  "warnings": ["string (flags regarding ambiguity, conflicting requests, or incomplete details)"]
}`;

  try {
    const response = await generateContentResilient({
      model: MODEL_NAME,
      contents: `Extract intent for this software project request: "${userPrompt}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.1,
      }
    });

    const latencyMs = Date.now() - startTime;
    const text = response.text || '{}';
    const parsed = JSON.parse(text);
    
    // Fallback if role is empty
    if (!parsed.userRoles || parsed.userRoles.length === 0) {
      parsed.userRoles = ['User', 'Admin'];
    }

    const inputTokens = response.usageMetadata?.promptTokenCount || 0;
    const outputTokens = response.usageMetadata?.candidatesTokenCount || 0;
    const cost = calculateCost(inputTokens, outputTokens);

    return {
      intent: parsed as IntentExtraction,
      log: {
        stage: 'intent',
        status: 'completed',
        latencyMs,
        tokensUsed: inputTokens + outputTokens,
        cost,
        outputSummary: `Extracted app: ${parsed.appName}. Identified ${parsed.userRoles.length} roles, ${parsed.features.length} features, ${parsed.entities?.length || 0} entities.`
      }
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    return {
      intent: {
        appName: 'Fallback App',
        description: 'Failed to extract requirements automatically',
        features: ['Basic CRUD operation'],
        userRoles: ['User', 'Admin'],
        entities: ['Item'],
        hasPremiumFeatures: false
      },
      log: {
        stage: 'intent',
        status: 'failed',
        latencyMs,
        error: err?.message || 'Unknown error'
      }
    };
  }
}

/**
 * Stage 2: System Design
 */
async function runSystemDesign(userPrompt: string, intent: IntentExtraction): Promise<{ design: SystemDesign, log: PipelineStageLog }> {
  const startTime = Date.now();

  const systemInstruction = `You are a Principal Software Architect. Given an extracted Intent structure, create a high-level system design architecture.
Design the pattern, define roles hierarchies (e.g. who inherits what or is read-only), set up core data flow sequences for the primary actions, and outline the security model.

You MUST respond strictly in JSON matching the following schema structure:
{
  "architecturePattern": "string (e.g., RESTful full-stack with Simulated Memory Runtime)",
  "rolesHierarchy": ["string (e.g. Guest -> User -> Admin)"],
  "dataFlows": [
    {
      "name": "string (e.g., Create Contact Flow)",
      "trigger": "string (e.g., Form Submission)",
      "steps": ["string (e.g., 1. Client form validation, 2. API POST request, 3. Role check, 4. DB insertion)"]
    }
  ],
  "securityModel": "string (e.g., Role-Based Access Control on pages and API endpoints)"
}`;

  try {
    const response = await generateContentResilient({
      model: MODEL_NAME,
      contents: `Design a system for the following app:
Name: ${intent.appName}
Description: ${intent.description}
Roles: ${JSON.stringify(intent.userRoles)}
Entities: ${JSON.stringify(intent.entities)}
Features: ${JSON.stringify(intent.features)}

Original User Prompt: "${userPrompt}"`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.1,
      }
    });

    const latencyMs = Date.now() - startTime;
    const parsed = JSON.parse(response.text || '{}');

    const inputTokens = response.usageMetadata?.promptTokenCount || 0;
    const outputTokens = response.usageMetadata?.candidatesTokenCount || 0;
    const cost = calculateCost(inputTokens, outputTokens);

    return {
      design: parsed as SystemDesign,
      log: {
        stage: 'design',
        status: 'completed',
        latencyMs,
        tokensUsed: inputTokens + outputTokens,
        cost,
        outputSummary: `Designed ${parsed.architecturePattern} architecture with ${parsed.dataFlows.length} core data flows.`
      }
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    return {
      design: {
        architecturePattern: 'Standard Full-Stack',
        rolesHierarchy: ['User', 'Admin'],
        dataFlows: [],
        securityModel: 'RBAC'
      },
      log: {
        stage: 'design',
        status: 'failed',
        latencyMs,
        error: err?.message || 'Unknown error'
      }
    };
  }
}

/**
 * Stage 3: Schema Generation
 */
async function runSchemaGeneration(intent: IntentExtraction, design: SystemDesign): Promise<{ schema: AppSchema, log: PipelineStageLog }> {
  const startTime = Date.now();

  const systemInstruction = `You are a Senior Fullstack Compiler. Convert the requirements intent and architectural design into a strict, complete, and robust AppSchema JSON object.
This schema will be executed directly in our browser preview runtime. No placeholder fields, no omissions, no ellipses (...), no code blocks.

YOUR OUTPUT MUST strictly conform to the following schema contract:
{
  "ui": {
    "pages": [
      {
        "id": "string",
        "name": "string",
        "path": "string (e.g. /contacts)",
        "roles": ["string"],
        "components": [
          {
            "id": "string",
            "type": "table | form | chart | stats | details | nav",
            "title": "string",
            "dataSource": "string (MUST correspond exactly to a database table name for data-fetching, e.g., 'contacts')",
            "fields": [
              {
                "name": "string (lowercase_with_underscores, matches database column names)",
                "label": "string",
                "type": "text | number | boolean | date | select",
                "required": boolean,
                "options": ["string"]
              }
            ],
            "actions": [
              {
                "name": "string",
                "apiEndpoint": "string (MUST correspond exactly to an endpoint path in api.endpoints, e.g., '/api/contacts')",
                "method": "POST | PUT | DELETE",
                "requiresRole": "string"
              }
            ]
          }
        ]
      }
    ]
  },
  "api": {
    "endpoints": [
      {
        "id": "string",
        "path": "string (e.g. /api/contacts)",
        "method": "GET | POST | PUT | DELETE",
        "description": "string",
        "requestFields": [
          {
            "name": "string",
            "type": "string",
            "required": boolean
          }
        ],
        "responseFields": [
          {
            "name": "string",
            "type": "string",
            "required": boolean
          }
        ],
        "requiredRole": "string"
      }
    ]
  },
  "database": {
    "tables": [
      {
        "name": "string (lowercase plural matching components dataSource)",
        "columns": [
          {
            "name": "string",
            "type": "VARCHAR | INTEGER | BOOLEAN | TIMESTAMP | DECIMAL",
            "primaryKey": boolean,
            "nullable": boolean,
            "referencesTable": "string (optional reference)",
            "referencesColumn": "string (optional reference)"
          }
        ]
      }
    ]
  },
  "auth": {
    "roles": ["string"],
    "permissions": [
      {
        "role": "string",
        "resource": "string (table name or endpoint)",
        "actions": ["CREATE", "READ", "UPDATE", "DELETE"]
      }
    ]
  },
  "logic": {
    "rules": [
      {
        "id": "string",
        "name": "string (e.g., Premium Limit Contact)",
        "trigger": "string (e.g., before_create_contacts)",
        "condition": "string (JS condition code evaluated on database rows count, e.g. 'db.contacts.length >= 5 && activeRole === \"User\"')",
        "action": "string (simulated gate error message, e.g., 'Upgrade to Premium Plan to add more contacts!')"
      }
    ]
  }
}

CRITICAL RULES FOR INTEGRITY:
1. Every roles reference in ui, api, auth, or logic MUST exist in auth.roles!
2. All components of type "table", "form", "chart", "stats" or "details" MUST have a dataSource matching an actual table in database.tables!
3. All button actions with apiEndpoint MUST match an actual path and method in api.endpoints!
4. All component fields 'name' MUST match a column 'name' in the corresponding database table.
5. Create a dynamic dashboard (stats, chart, table components) and CRUD forms for entities! Include at least 1 restriction rule if 'hasPremiumFeatures' is true.`;

  try {
    const response = await generateContentResilient({
      model: MODEL_NAME,
      contents: `Generate the complete, robust AppSchema JSON conforming EXACTLY to the guidelines for the following specifications:
AppName: ${intent.appName}
Description: ${intent.description}
Entities: ${JSON.stringify(intent.entities)}
Roles: ${JSON.stringify(intent.userRoles)}
Features: ${JSON.stringify(intent.features)}
System Design Data Flows: ${JSON.stringify(design.dataFlows)}
Has Premium Features: ${intent.hasPremiumFeatures}`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.1,
      }
    });

    const latencyMs = Date.now() - startTime;
    const parsed = JSON.parse(response.text || '{}');

    const inputTokens = response.usageMetadata?.promptTokenCount || 0;
    const outputTokens = response.usageMetadata?.candidatesTokenCount || 0;
    const cost = calculateCost(inputTokens, outputTokens);

    return {
      schema: parsed as AppSchema,
      log: {
        stage: 'schemas',
        status: 'completed',
        latencyMs,
        tokensUsed: inputTokens + outputTokens,
        cost,
        outputSummary: `Generated ${parsed.ui?.pages?.length || 0} pages, ${parsed.api?.endpoints?.length || 0} API endpoints, ${parsed.database?.tables?.length || 0} DB tables.`
      }
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    return {
      schema: {
        ui: { pages: [] },
        api: { endpoints: [] },
        database: { tables: [] },
        auth: { roles: [], permissions: [] },
        logic: { rules: [] }
      },
      log: {
        stage: 'schemas',
        status: 'failed',
        latencyMs,
        error: err?.message || 'Unknown error'
      }
    };
  }
}

/**
 * Programmatic Schema Validator
 */
export function validateAppSchema(schema: AppSchema): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!schema) {
    issues.push({ layer: 'cross', severity: 'error', message: 'Schema object is completely null or undefined' });
    return issues;
  }

  // Extract reference structures for verification
  const roles = new Set(schema.auth?.roles || []);
  const dbTables = new Set((schema.database?.tables || []).map(t => t.name));
  const apiEndpoints = new Map<string, string[]>(); // Map path -> list of methods

  (schema.api?.endpoints || []).forEach(ep => {
    if (!apiEndpoints.has(ep.path)) {
      apiEndpoints.set(ep.path, []);
    }
    apiEndpoints.get(ep.path)!.push(ep.method.toUpperCase());
  });

  // 1. Auth Validation
  if (roles.size === 0) {
    issues.push({ layer: 'auth', severity: 'error', message: 'Auth layer does not define any roles.' });
  }

  (schema.auth?.permissions || []).forEach((p, idx) => {
    if (!roles.has(p.role)) {
      issues.push({ 
        layer: 'auth', 
        severity: 'error', 
        message: `Permission rule references unknown role: "${p.role}"`,
        field: `auth.permissions[${idx}].role`
      });
    }
  });

  // 2. Database Validation
  if (!schema.database?.tables || schema.database.tables.length === 0) {
    issues.push({ layer: 'database', severity: 'error', message: 'Database schema is empty (no tables generated)' });
  }

  (schema.database?.tables || []).forEach((table, tIdx) => {
    if (!table.name) {
      issues.push({ layer: 'database', severity: 'error', message: `Table at index ${tIdx} is missing a name.` });
    }
    if (!table.columns || table.columns.length === 0) {
      issues.push({ layer: 'database', severity: 'error', message: `Table "${table.name}" has no columns.` });
    }
    (table.columns || []).forEach((col, cIdx) => {
      if (col.referencesTable && !dbTables.has(col.referencesTable)) {
        issues.push({
          layer: 'database',
          severity: 'warning',
          message: `Foreign key reference in "${table.name}.${col.name}" points to non-existent table "${col.referencesTable}"`,
          field: `database.tables[${tIdx}].columns[${cIdx}].referencesTable`
        });
      }
    });
  });

  // 3. API Endpoints Validation
  if (!schema.api?.endpoints || schema.api.endpoints.length === 0) {
    issues.push({ layer: 'api', severity: 'error', message: 'API schema is empty (no endpoints generated)' });
  }

  (schema.api?.endpoints || []).forEach((ep, eIdx) => {
    if (ep.requiredRole && !roles.has(ep.requiredRole)) {
      issues.push({
        layer: 'api',
        severity: 'error',
        message: `API endpoint "${ep.method} ${ep.path}" requires unknown role: "${ep.requiredRole}"`,
        field: `api.endpoints[${eIdx}].requiredRole`
      });
    }
  });

  // 4. UI Layer & Cross-Layer Validation
  if (!schema.ui?.pages || schema.ui.pages.length === 0) {
    issues.push({ layer: 'ui', severity: 'error', message: 'UI layer has no pages' });
  }

  (schema.ui?.pages || []).forEach((page, pIdx) => {
    // Page role security checks
    (page.roles || []).forEach((role, rIdx) => {
      if (!roles.has(role)) {
        issues.push({
          layer: 'cross',
          severity: 'error',
          message: `Page "${page.name}" references non-existent role: "${role}"`,
          field: `ui.pages[${pIdx}].roles[${rIdx}]`
        });
      }
    });

    (page.components || []).forEach((comp, cIdx) => {
      // Validate component datasource matches database tables
      if (comp.type !== 'nav' && comp.dataSource && !dbTables.has(comp.dataSource)) {
        issues.push({
          layer: 'cross',
          severity: 'error',
          message: `UI Component "${comp.title}" on page "${page.name}" references non-existent database/dataSource table: "${comp.dataSource}"`,
          field: `ui.pages[${pIdx}].components[${cIdx}].dataSource`
        });
      }

      // Check fields count
      if (comp.type === 'form' && (!comp.fields || comp.fields.length === 0)) {
        issues.push({
          layer: 'ui',
          severity: 'error',
          message: `Form component "${comp.title}" on page "${page.name}" is missing inputs/fields.`,
          field: `ui.pages[${pIdx}].components[${cIdx}].fields`
        });
      }

      // Validate component actions link correctly to existing API paths & methods
      (comp.actions || []).forEach((act, aIdx) => {
        const matchingMethods = apiEndpoints.get(act.apiEndpoint);
        if (!matchingMethods) {
          issues.push({
            layer: 'cross',
            severity: 'error',
            message: `UI Component action "${act.name}" on page "${page.name}" references non-existent API endpoint: "${act.apiEndpoint}"`,
            field: `ui.pages[${pIdx}].components[${cIdx}].actions[${aIdx}].apiEndpoint`
          });
        } else if (!matchingMethods.includes(act.method.toUpperCase())) {
          issues.push({
            layer: 'cross',
            severity: 'error',
            message: `UI Component action "${act.name}" on page "${page.name}" calls method "${act.method}" on "${act.apiEndpoint}", but that endpoint only supports methods: [${matchingMethods.join(', ')}]`,
            field: `ui.pages[${pIdx}].components[${cIdx}].actions[${aIdx}].method`
          });
        }

        if (act.requiresRole && !roles.has(act.requiresRole)) {
          issues.push({
            layer: 'cross',
            severity: 'error',
            message: `UI Action "${act.name}" requires non-existent role: "${act.requiresRole}"`,
            field: `ui.pages[${pIdx}].components[${cIdx}].actions[${aIdx}].requiresRole`
          });
        }
      });
    });
  });

  // 5. Business Logic Validation
  (schema.logic?.rules || []).forEach((rule, rIdx) => {
    if (!rule.condition) {
      issues.push({
        layer: 'logic',
        severity: 'warning',
        message: `Business rule "${rule.name}" is missing a logic validation condition.`,
        field: `logic.rules[${rIdx}].condition`
      });
    }
  });

  return issues;
}

/**
 * Intelligent targeted Repair Engine (Stage 4)
 */
async function runRepairEngine(
  schema: AppSchema, 
  issues: ValidationIssue[], 
  attempt: number
): Promise<{ repairedSchema: AppSchema, log: PipelineStageLog }> {
  const startTime = Date.now();

  const errorsText = issues
    .map((issue, idx) => `${idx + 1}. [${issue.layer.toUpperCase()}] (${issue.severity}): ${issue.message} ${issue.field ? `(at path: ${issue.field})` : ''}`)
    .join('\n');

  const systemInstruction = `You are an automated compiler debugging and repair agent.
You are given a broken AppSchema object that has compilation/validation errors.
Your job is to REPAIR the schema by fixing the specific issues described, ensuring strict cross-layer consistency.

CRITICAL RULES FOR REPAIR:
1. Preserve all working aspects of the schema. DO NOT delete pages, tables, or endpoints unless they are directly violating rules or completely redundant.
2. Fix the roles so that all roles mentioned in ui, api, auth, or logic exist in auth.roles.
3. Fix the dataSources so that they correspond to actual database.tables name fields.
4. Fix the apiEndpoints in the UI components so they match actual api.endpoints path and methods.
5. Do not add ellipses or truncations. Output the entire valid corrected AppSchema JSON document.

Respond STRICTLY in JSON matching the full AppSchema contract.`;

  try {
    const response = await generateContentResilient({
      model: MODEL_NAME,
      contents: `REPAIR ATTEMPT #${attempt}.
Here is the current schema:
${JSON.stringify(schema, null, 2)}

Here are the specific validation errors identified by the programmatic compiler:
${errorsText}

Please correct the schema and return the complete, repaired AppSchema JSON.`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.1,
      }
    });

    const latencyMs = Date.now() - startTime;
    const parsed = JSON.parse(response.text || '{}');

    const inputTokens = response.usageMetadata?.promptTokenCount || 0;
    const outputTokens = response.usageMetadata?.candidatesTokenCount || 0;
    const cost = calculateCost(inputTokens, outputTokens);

    return {
      repairedSchema: parsed as AppSchema,
      log: {
        stage: 'repair',
        status: 'repaired',
        latencyMs,
        tokensUsed: inputTokens + outputTokens,
        cost,
        outputSummary: `Executed repair attempt #${attempt} targeting ${issues.length} compiler issues.`
      }
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startTime;
    return {
      repairedSchema: schema,
      log: {
        stage: 'repair',
        status: 'failed',
        latencyMs,
        error: err?.message || 'Unknown error'
      }
    };
  }
}

/**
 * Main Compiler Pipeline orchestration
 */
export async function compileSoftware(userPrompt: string): Promise<CompileResult> {
  const overallStartTime = Date.now();
  const stages: PipelineStageLog[] = [];
  
  // 1. Stage 1: Intent Extraction
  const intentRes = await runIntentExtraction(userPrompt);
  stages.push(intentRes.log);
  
  if (intentRes.log.status === 'failed') {
    return {
      success: false,
      intent: null,
      design: null,
      rawSchema: null,
      refinedSchema: null,
      validationIssues: [{ layer: 'cross', severity: 'error', message: 'Failed to extract requirements intent: ' + intentRes.log.error }],
      stages,
      metrics: {
        totalLatencyMs: Date.now() - overallStartTime,
        totalCost: intentRes.log.cost || 0,
        totalTokens: intentRes.log.tokensUsed || 0,
        repairAttempts: 0
      }
    };
  }

  // 2. Stage 2: System Design Layer
  const designRes = await runSystemDesign(userPrompt, intentRes.intent);
  stages.push(designRes.log);

  if (designRes.log.status === 'failed') {
    return {
      success: false,
      intent: intentRes.intent,
      design: null,
      rawSchema: null,
      refinedSchema: null,
      validationIssues: [{ layer: 'cross', severity: 'error', message: 'Failed to generate architectural system design: ' + designRes.log.error }],
      stages,
      metrics: {
        totalLatencyMs: Date.now() - overallStartTime,
        totalCost: (intentRes.log.cost || 0) + (designRes.log.cost || 0),
        totalTokens: (intentRes.log.tokensUsed || 0) + (designRes.log.tokensUsed || 0),
        repairAttempts: 0
      }
    };
  }

  // 3. Stage 3: Schema Generation
  const schemaRes = await runSchemaGeneration(intentRes.intent, designRes.design);
  stages.push(schemaRes.log);

  if (schemaRes.log.status === 'failed') {
    return {
      success: false,
      intent: intentRes.intent,
      design: designRes.design,
      rawSchema: null,
      refinedSchema: null,
      validationIssues: [{ layer: 'cross', severity: 'error', message: 'Failed to compile initial application schemas: ' + schemaRes.log.error }],
      stages,
      metrics: {
        totalLatencyMs: Date.now() - overallStartTime,
        totalCost: (intentRes.log.cost || 0) + (designRes.log.cost || 0) + (schemaRes.log.cost || 0),
        totalTokens: (intentRes.log.tokensUsed || 0) + (designRes.log.tokensUsed || 0) + (schemaRes.log.tokensUsed || 0),
        repairAttempts: 0
      }
    };
  }

  let currentSchema = schemaRes.schema;
  let validationIssues = validateAppSchema(currentSchema);
  let repairAttempts = 0;

  // Programmatic verification log
  stages.push({
    stage: 'validate',
    status: 'completed',
    latencyMs: 5, // client validation is near instant (programmatic)
    outputSummary: `Programmatic validation detected ${validationIssues.filter(i => i.severity === 'error').length} blocking errors, ${validationIssues.filter(i => i.severity === 'warning').length} warnings.`
  });

  // 4. Stage 4: Repair Engine if errors are found
  while (validationIssues.some(i => i.severity === 'error') && repairAttempts < 3) {
    repairAttempts++;
    const repairRes = await runRepairEngine(currentSchema, validationIssues.filter(i => i.severity === 'error'), repairAttempts);
    stages.push(repairRes.log);

    if (repairRes.log.status === 'repaired') {
      currentSchema = repairRes.repairedSchema;
      validationIssues = validateAppSchema(currentSchema);
      
      stages.push({
        stage: 'validate',
        status: 'completed',
        latencyMs: 5,
        outputSummary: `Post-repair programmatic validation: ${validationIssues.filter(i => i.severity === 'error').length} blocking errors remaining.`
      });
    } else {
      break;
    }
  }

  const success = !validationIssues.some(i => i.severity === 'error');

  // Stage refinement confirmation
  stages.push({
    stage: 'refinement',
    status: success ? 'completed' : 'failed',
    latencyMs: 10,
    outputSummary: success 
      ? `Refinement complete. All schemas verified and locked down successfully.`
      : `Refinement locked with remaining validation errors. Compilation marked unsuccessful.`
  });

  const totalTokens = stages.reduce((acc, s) => acc + (s.tokensUsed || 0), 0);
  const totalCost = stages.reduce((acc, s) => acc + (s.cost || 0), 0);
  const totalLatencyMs = Date.now() - overallStartTime;

  return {
    success,
    intent: intentRes.intent,
    design: designRes.design,
    rawSchema: schemaRes.schema,
    refinedSchema: currentSchema,
    validationIssues,
    stages,
    metrics: {
      totalLatencyMs,
      totalCost,
      totalTokens,
      repairAttempts
    }
  };
}
