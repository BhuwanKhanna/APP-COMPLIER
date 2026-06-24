export type ComponentType = 'table' | 'form' | 'chart' | 'stats' | 'details' | 'nav';
export type ColumnType = 'VARCHAR' | 'INTEGER' | 'BOOLEAN' | 'TIMESTAMP' | 'DECIMAL';
export type FieldType = 'text' | 'number' | 'boolean' | 'date' | 'select';

export interface ComponentField {
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string[];
}

export interface ComponentAction {
  name: string;
  apiEndpoint: string;
  method: 'POST' | 'PUT' | 'DELETE';
  requiresRole: string;
}

export interface UIComponent {
  id: string;
  type: ComponentType;
  title: string;
  dataSource: string; // API endpoint or database table name
  fields: ComponentField[];
  actions?: ComponentAction[];
}

export interface Page {
  id: string;
  name: string;
  path: string;
  roles: string[];
  components: UIComponent[];
}

export interface UIConfig {
  pages: Page[];
}

export interface FieldValidation {
  name: string;
  type: string;
  required: boolean;
}

export interface APIEndpoint {
  id: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  description: string;
  requestFields: FieldValidation[];
  responseFields: FieldValidation[];
  requiredRole: string;
}

export interface APIConfig {
  endpoints: APIEndpoint[];
}

export interface DBColumn {
  name: string;
  type: ColumnType;
  primaryKey: boolean;
  nullable: boolean;
  referencesTable?: string;
  referencesColumn?: string;
}

export interface DBTable {
  name: string;
  columns: DBColumn[];
}

export interface DBConfig {
  tables: DBTable[];
}

export interface RolePermission {
  role: string;
  resource: string;
  actions: ('CREATE' | 'READ' | 'UPDATE' | 'DELETE')[];
}

export interface AuthConfig {
  roles: string[];
  permissions: RolePermission[];
}

export interface BusinessRule {
  id: string;
  name: string;
  trigger: string;
  condition: string;
  action: string;
}

export interface BusinessLogicConfig {
  rules: BusinessRule[];
}

export interface AppSchema {
  ui: UIConfig;
  api: APIConfig;
  database: DBConfig;
  auth: AuthConfig;
  logic: BusinessLogicConfig;
}

export interface IntentExtraction {
  appName: string;
  description: string;
  features: string[];
  userRoles: string[];
  entities: string[];
  hasPremiumFeatures: boolean;
}

export interface SystemDesign {
  architecturePattern: string;
  rolesHierarchy: string[];
  dataFlows: {
    name: string;
    trigger: string;
    steps: string[];
  }[];
  securityModel: string;
}

export interface ValidationIssue {
  layer: 'ui' | 'api' | 'database' | 'auth' | 'logic' | 'cross';
  severity: 'error' | 'warning';
  message: string;
  details?: string;
  field?: string;
}

export interface PipelineStageLog {
  stage: 'intent' | 'design' | 'schemas' | 'validate' | 'repair' | 'refinement';
  status: 'pending' | 'running' | 'completed' | 'failed' | 'repaired';
  latencyMs?: number;
  tokensUsed?: number;
  cost?: number;
  error?: string;
  outputSummary?: string;
}

export interface CompileResult {
  success: boolean;
  intent: IntentExtraction | null;
  design: SystemDesign | null;
  rawSchema: AppSchema | null;
  refinedSchema: AppSchema | null;
  validationIssues: ValidationIssue[];
  stages: PipelineStageLog[];
  metrics: {
    totalLatencyMs: number;
    totalCost: number;
    totalTokens: number;
    repairAttempts: number;
  };
}

// Dataset prompts interface
export interface EvalPrompt {
  id: string;
  type: 'product' | 'edge';
  prompt: string;
  tag: string;
}

export interface EvalRunResult {
  id: string;
  promptId: string;
  promptText: string;
  success: boolean;
  stagesCompleted: number;
  latencyMs: number;
  cost: number;
  repairAttempts: number;
  issuesFound: number;
  issuesRemaining: number;
}
