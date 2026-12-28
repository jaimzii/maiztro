/**
 * Maiztro core type system and validation layer.
 *
 * This module is the single source of truth for:
 * - Plan file formats stored under `.maiztro/plans/{id}.json`
 * - Config format stored at `.maiztro/config.json`
 * - Run log entry format stored at `.maiztro/runs.log` (JSONL)
 *
 * All other Maiztro modules should import types and validators from here.
 *
 * @module types
 */

// ============================================================================
// Enum-like unions (schema-backed)
// ============================================================================

/**
 * Plan lifecycle status.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export const PLAN_STATUSES = ["draft", "approved", "executing", "done", "failed"] as const;

/**
 * Plan lifecycle status.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export type PlanStatus = (typeof PLAN_STATUSES)[number];

/**
 * Supported artifact types for AgentBuilder v1.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export const ARTIFACT_TYPES = ["SKILL.md", "config.json", "README.md", "AGENT.md"] as const;

/**
 * Supported artifact types for AgentBuilder v1.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export type ArtifactType = (typeof ARTIFACT_TYPES)[number];

/**
 * Proposed change type for a materialized artifact.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export const CHANGE_TYPES = ["create", "update", "merge"] as const;

/**
 * Proposed change type for a materialized artifact.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export type ChangeType = (typeof CHANGE_TYPES)[number];

/**
 * Estimated plan complexity.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export const COMPLEXITIES = ["low", "medium", "high"] as const;

/**
 * Estimated plan complexity.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export type Complexity = (typeof COMPLEXITIES)[number];

/**
 * Supported model identifiers in Maiztro config.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export const MODEL_NAMES = ["claude-opus-4", "claude-sonnet-4", "claude-haiku"] as const;

/**
 * Supported model identifiers in Maiztro config.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export type ModelName = (typeof MODEL_NAMES)[number];

/**
 * Run execution status for aggregated run records (optional `.maiztro/runs/{runId}.json`).
 */
export const RUN_STATUSES = ["executing", "done", "failed"] as const;

/**
 * Run execution status for aggregated run records (optional `.maiztro/runs/{runId}.json`).
 */
export type RunStatus = (typeof RUN_STATUSES)[number];

/**
 * Run actions written to `.maiztro/runs.log` (JSONL).
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/runs.log` examples.
 */
export const RUN_ACTIONS = [
  "plan_created",
  "plan_approved",
  "artifacts_write_started",
  "artifacts_write_completed",
  "artifacts_write_failed",
] as const;

/**
 * Run actions written to `.maiztro/runs.log` (JSONL).
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/runs.log` examples.
 */
export type RunAction = (typeof RUN_ACTIONS)[number];

/**
 * Approval gate enforcement location.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export const APPROVAL_GATES = ["cli", "ui", "both"] as const;

/**
 * Approval gate enforcement location.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export type ApprovalGate = (typeof APPROVAL_GATES)[number];

/**
 * Logging verbosity level.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export const LOG_LEVELS = ["debug", "info", "warn", "error"] as const;

/**
 * Logging verbosity level.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export type LogLevel = (typeof LOG_LEVELS)[number];

// ============================================================================
// Plan types
// ============================================================================

/**
 * Proposed artifact to be created/updated as part of a plan.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export interface ProposedArtifact {
  /**
   * Unique identifier within a plan.
   *
   * Example: `"skill-main"`, `"config-main"`.
   */
  id: string;

  /**
   * Artifact type (controls allowed set of generated files).
   */
  type: ArtifactType;

  /**
   * File path relative to the workspace root.
   *
   * Example: `"src/agents/hn-summarizer/SKILL.md"`.
   */
  path: string;

  /**
   * Intended change strategy for materialization.
   */
  changeType: ChangeType;

  /**
   * Preview content (full body as it would be written).
   */
  preview: string;
}

/**
 * Optional plan metadata emitted by AgentBuilder.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export interface PlanMetadata {
  /**
   * Estimated complexity of the plan.
   */
  complexity?: Complexity;

  /**
   * Estimated token usage for the generation.
   */
  estimatedTokens?: number;

  /**
   * Recommended model for execution or artifact generation.
   *
   * Note: plan schema does not restrict this to the config enum; it may be
   * extended in the future. Keep as a string in the plan layer.
   */
  recommendedModel?: string;

  /**
   * Estimated cost in USD (optional).
   */
  estimatedCost?: number;

  /**
   * List of tools/integrations required (optional).
   */
  tools?: string[];
}

/**
 * Plan JSON persisted under `.maiztro/plans/{id}.json`.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/plans/{id}.json` schema.
 */
export interface Plan {
  /**
   * Unique plan identifier.
   *
   * Example: `"hn-agent-v1"`.
   */
  id: string;

  /**
   * ISO 8601 timestamp when the plan was created.
   */
  timestamp: string;

  /**
   * Natural language description of the intended agent/automation.
   */
  intent: string;

  /**
   * Current plan status.
   */
  status: PlanStatus;

  /**
   * List of artifacts proposed by the plan.
   */
  proposedArtifacts: ProposedArtifact[];

  /**
   * Optional metadata for estimation and model selection.
   */
  metadata?: PlanMetadata;

  /**
   * Optional notes or warnings.
   */
  notes?: string;

  /**
   * Optional creator identifier (e.g. `"AgentBuilder"`).
   */
  createdBy?: string;

  /**
   * Who approved the plan (or null if intentionally cleared).
   */
  approvedBy?: string | null;

  /**
   * ISO 8601 timestamp for when the plan was approved.
   */
  approvedAt?: string | null;
}

// ============================================================================
// Run log types
// ============================================================================

/**
 * Valid statuses that can appear in `.maiztro/runs.log`.
 *
 * In practice, the run log records plan lifecycle transitions as well as run
 * outcomes; using a union keeps this layer strict while matching examples.
 */
export type RunLogStatus = PlanStatus | RunStatus;

/**
 * A single JSON line entry in `.maiztro/runs.log`.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/runs.log` format.
 */
export interface RunLogEntry {
  /**
   * ISO 8601 timestamp when the event occurred.
   */
  timestamp: string;

  /**
   * Related plan identifier.
   */
  planId: string;

  /**
   * Status at the time of the event.
   */
  status: RunLogStatus;

  /**
   * Event name.
   */
  action: RunAction;

  /**
   * Flexible metadata payload associated with the event.
   *
   * This is intentionally permissive to support evolving fields across actions.
   */
  metadata?: Record<string, unknown>;
}

/**
 * Aggregated run record (optional file `.maiztro/runs/{runId}.json`).
 *
 * This type is not explicitly specified by the CLI spec schema, but it is a
 * useful contract for run detail views.
 */
export interface Run {
  /**
   * Run identifier.
   *
   * Example: `"2026-05-06-143635-hn-agent-v1"`.
   */
  id: string;

  /**
   * Related plan identifier.
   */
  planId: string;

  /**
   * Run status.
   */
  status: RunStatus;

  /**
   * ISO 8601 timestamp for run start.
   */
  startedAt: string;

  /**
   * ISO 8601 timestamp for run completion (if completed).
   */
  completedAt?: string;

  /**
   * Duration in milliseconds (if computed).
   */
  durationMs?: number;

  /**
   * Artifact write results (if tracked).
   */
  artifactsWritten?: ArtifactWritten[];

  /**
   * Optional git commit metadata.
   */
  gitCommit?: GitCommitMetadata;

  /**
   * Error message for failed runs.
   */
  error?: string;

  /**
   * Human-readable log lines.
   */
  logs?: string[];
}

/**
 * Record of a single artifact write attempt during a run.
 */
export interface ArtifactWritten {
  /**
   * Artifact identifier from the plan.
   */
  id: string;

  /**
   * Artifact type.
   */
  type: ArtifactType;

  /**
   * Path written to (relative to workspace root).
   */
  path: string;

  /**
   * Change type applied during write.
   */
  changeType: ChangeType;

  /**
   * Output byte size (if known).
   */
  sizeBytes?: number;

  /**
   * Write status.
   */
  status: "success" | "skipped" | "failed";

  /**
   * Error message (if failed).
   */
  error?: string;
}

/**
 * Git commit metadata optionally recorded for a run.
 */
export interface GitCommitMetadata {
  /**
   * Git branch name.
   */
  branch: string;

  /**
   * Commit hash.
   */
  hash: string;

  /**
   * Commit message used.
   */
  message: string;
}

// ============================================================================
// Config types
// ============================================================================

/**
 * Model configuration stored in `.maiztro/config.json`.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export interface ModelConfig {
  /**
   * Default model name.
   */
  default: ModelName;

  /**
   * Model for AgentBuilder planning.
   */
  agentBuilder?: ModelName;

  /**
   * Model for SkillBuilder (future).
   */
  skillBuilder?: ModelName;
}

/**
 * Git integration configuration.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export interface GitConfig {
  /**
   * Enables git integration features.
   */
  enabled?: boolean;

  /**
   * Automatically commit artifacts after write.
   */
  autoCommit?: boolean;

  /**
   * Prefix for auto-created branches.
   *
   * Example: `"agent/"`.
   */
  branchPrefix?: string;

  /**
   * Commit message template.
   *
   * Example: `"feat(agents): {agent} (plan: {planId})"`.
   */
  commitTemplate?: string;
}

/**
 * Approval gate configuration.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export interface ApprovalConfig {
  /**
   * Whether explicit approval is required before writing artifacts.
   */
  required: boolean;

  /**
   * Where the approval gate is enforced.
   */
  gate?: ApprovalGate;
}

/**
 * Logging configuration.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export interface LoggingConfig {
  /**
   * Log level.
   */
  level?: LogLevel;

  /**
   * Path to the JSONL run log file.
   *
   * Example: `".maiztro/runs.log"`.
   */
  file?: string;

  /**
   * Enables verbose logging.
   */
  verbose?: boolean;
}

/**
 * User configuration stored at `.maiztro/config.json`.
 *
 * Source: `docs/MAIZTRO-CLI-SPEC.md` → `.maiztro/config.json` schema.
 */
export interface Config {
  /**
   * User identifier (email, name, etc.).
   */
  user: string;

  /**
   * Workspace root path.
   */
  workspace: string;

  /**
   * Model preferences.
   */
  models: ModelConfig;

  /**
   * Git integration settings (optional).
   */
  git?: GitConfig;

  /**
   * Approval settings.
   */
  approval: ApprovalConfig;

  /**
   * Logging settings (optional).
   */
  logging?: LoggingConfig;
}

// ============================================================================
// Validation
// ============================================================================

/**
 * Validation result returned by all schema validators.
 */
export interface ValidationResult {
  /**
   * Whether validation succeeded without errors.
   */
  valid: boolean;

  /**
   * Human-readable error messages (empty if valid).
   */
  errors: string[];
}

/**
 * Validate an object against the `Plan` contract.
 *
 * This validator follows the schema in `docs/MAIZTRO-CLI-SPEC.md` and emits
 * path-specific error messages for missing fields, wrong types, and invalid
 * enum values.
 *
 * @param obj - Unknown input value (usually parsed JSON).
 * @returns Validation result with `valid` flag and `errors` list.
 */
export function validatePlan(obj: any): ValidationResult {
  const errors: string[] = [];

  if (!isRecord(obj)) {
    return { valid: false, errors: ["Plan must be an object"] };
  }

  // Required: id
  if (!isNonEmptyString(obj.id)) {
    errors.push("Field 'id' is required and must be a non-empty string");
  }

  // Required: timestamp (date-time)
  if (!isNonEmptyString(obj.timestamp)) {
    errors.push("Field 'timestamp' is required and must be a non-empty string (ISO 8601)");
  } else if (!isIsoDateTime(obj.timestamp)) {
    errors.push("Field 'timestamp' must be a valid ISO 8601 date-time string");
  }

  // Required: intent
  if (!isNonEmptyString(obj.intent)) {
    errors.push("Field 'intent' is required and must be a non-empty string");
  }

  // Required: status
  if (!isOneOf(obj.status, PLAN_STATUSES)) {
    errors.push(`Field 'status' must be one of: ${PLAN_STATUSES.join(", ")}`);
  }

  // Required: proposedArtifacts
  if (!Array.isArray(obj.proposedArtifacts)) {
    errors.push("Field 'proposedArtifacts' is required and must be an array");
  } else {
    obj.proposedArtifacts.forEach((rawArt: unknown, idx: number) => {
      const path = `proposedArtifacts[${idx}]`;
      if (!isRecord(rawArt)) {
        errors.push(`Field '${path}' must be an object`);
        return;
      }

      if (!isNonEmptyString(rawArt.id)) {
        errors.push(`Field '${path}.id' is required and must be a non-empty string`);
      }

      if (!isOneOf(rawArt.type, ARTIFACT_TYPES)) {
        errors.push(`Field '${path}.type' must be one of: ${ARTIFACT_TYPES.join(", ")}`);
      }

      if (!isNonEmptyString(rawArt.path)) {
        errors.push(`Field '${path}.path' is required and must be a non-empty string`);
      }

      if (!isOneOf(rawArt.changeType, CHANGE_TYPES)) {
        errors.push(`Field '${path}.changeType' must be one of: ${CHANGE_TYPES.join(", ")}`);
      }

      if (!isString(rawArt.preview)) {
        errors.push(`Field '${path}.preview' is required and must be a string`);
      }
    });
  }

  // Optional: metadata
  if (obj.metadata !== undefined) {
    if (!isRecord(obj.metadata)) {
      errors.push("Field 'metadata' must be an object if provided");
    } else {
      validatePlanMetadata(obj.metadata, errors, "metadata");
    }
  }

  // Optional: notes
  if (obj.notes !== undefined && !isString(obj.notes)) {
    errors.push("Field 'notes' must be a string if provided");
  }

  // Optional: createdBy
  if (obj.createdBy !== undefined && !isNonEmptyString(obj.createdBy)) {
    errors.push("Field 'createdBy' must be a non-empty string if provided");
  }

  // Optional: approvedBy (string|null)
  if (obj.approvedBy !== undefined && !isNullableString(obj.approvedBy)) {
    errors.push("Field 'approvedBy' must be a string or null if provided");
  }

  // Optional: approvedAt (date-time|null)
  if (obj.approvedAt !== undefined) {
    if (obj.approvedAt !== null) {
      if (!isNonEmptyString(obj.approvedAt)) {
        errors.push("Field 'approvedAt' must be a non-empty ISO 8601 date-time string or null if provided");
      } else if (!isIsoDateTime(obj.approvedAt)) {
        errors.push("Field 'approvedAt' must be a valid ISO 8601 date-time string");
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate an object against the `Config` contract.
 *
 * This validator follows the schema in `docs/MAIZTRO-CLI-SPEC.md` and emits
 * path-specific error messages.
 *
 * @param obj - Unknown input value (usually parsed JSON).
 * @returns Validation result with `valid` flag and `errors` list.
 */
export function validateConfig(obj: any): ValidationResult {
  const errors: string[] = [];

  if (!isRecord(obj)) {
    return { valid: false, errors: ["Config must be an object"] };
  }

  if (!isNonEmptyString(obj.user)) {
    errors.push("Field 'user' is required and must be a non-empty string");
  }

  if (!isNonEmptyString(obj.workspace)) {
    errors.push("Field 'workspace' is required and must be a non-empty string");
  }

  // Required: models
  if (!isRecord(obj.models)) {
    errors.push("Field 'models' is required and must be an object");
  } else {
    if (!isOneOf(obj.models.default, MODEL_NAMES)) {
      errors.push(`Field 'models.default' is required and must be one of: ${MODEL_NAMES.join(", ")}`);
    }

    if (obj.models.agentBuilder !== undefined && !isOneOf(obj.models.agentBuilder, MODEL_NAMES)) {
      errors.push(`Field 'models.agentBuilder' must be one of: ${MODEL_NAMES.join(", ")}`);
    }

    if (obj.models.skillBuilder !== undefined && !isOneOf(obj.models.skillBuilder, MODEL_NAMES)) {
      errors.push(`Field 'models.skillBuilder' must be one of: ${MODEL_NAMES.join(", ")}`);
    }
  }

  // Required: approval
  if (!isRecord(obj.approval)) {
    errors.push("Field 'approval' is required and must be an object");
  } else {
    if (typeof obj.approval.required !== "boolean") {
      errors.push("Field 'approval.required' is required and must be a boolean");
    }
    if (obj.approval.gate !== undefined && !isOneOf(obj.approval.gate, APPROVAL_GATES)) {
      errors.push(`Field 'approval.gate' must be one of: ${APPROVAL_GATES.join(", ")}`);
    }
  }

  // Optional: git
  if (obj.git !== undefined) {
    if (!isRecord(obj.git)) {
      errors.push("Field 'git' must be an object if provided");
    } else {
      if (obj.git.enabled !== undefined && typeof obj.git.enabled !== "boolean") {
        errors.push("Field 'git.enabled' must be a boolean if provided");
      }
      if (obj.git.autoCommit !== undefined && typeof obj.git.autoCommit !== "boolean") {
        errors.push("Field 'git.autoCommit' must be a boolean if provided");
      }
      if (obj.git.branchPrefix !== undefined && !isNonEmptyString(obj.git.branchPrefix)) {
        errors.push("Field 'git.branchPrefix' must be a non-empty string if provided");
      }
      if (obj.git.commitTemplate !== undefined && !isNonEmptyString(obj.git.commitTemplate)) {
        errors.push("Field 'git.commitTemplate' must be a non-empty string if provided");
      }
    }
  }

  // Optional: logging
  if (obj.logging !== undefined) {
    if (!isRecord(obj.logging)) {
      errors.push("Field 'logging' must be an object if provided");
    } else {
      if (obj.logging.level !== undefined && !isOneOf(obj.logging.level, LOG_LEVELS)) {
        errors.push(`Field 'logging.level' must be one of: ${LOG_LEVELS.join(", ")}`);
      }
      if (obj.logging.file !== undefined && !isNonEmptyString(obj.logging.file)) {
        errors.push("Field 'logging.file' must be a non-empty string if provided");
      }
      if (obj.logging.verbose !== undefined && typeof obj.logging.verbose !== "boolean") {
        errors.push("Field 'logging.verbose' must be a boolean if provided");
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate a `PlanMetadata` object (internal helper).
 *
 * @param obj - Candidate metadata object.
 * @param errors - Error accumulator.
 * @param basePath - Field path for error messages.
 */
function validatePlanMetadata(obj: Record<string, unknown>, errors: string[], basePath: string): void {
  if (obj.complexity !== undefined && !isOneOf(obj.complexity, COMPLEXITIES)) {
    errors.push(`Field '${basePath}.complexity' must be one of: ${COMPLEXITIES.join(", ")}`);
  }
  if (obj.estimatedTokens !== undefined && !isFiniteNumber(obj.estimatedTokens)) {
    errors.push(`Field '${basePath}.estimatedTokens' must be a finite number if provided`);
  }
  if (obj.recommendedModel !== undefined && !isNonEmptyString(obj.recommendedModel)) {
    errors.push(`Field '${basePath}.recommendedModel' must be a non-empty string if provided`);
  }
  if (obj.estimatedCost !== undefined && !isFiniteNumber(obj.estimatedCost)) {
    errors.push(`Field '${basePath}.estimatedCost' must be a finite number if provided`);
  }
  if (obj.tools !== undefined) {
    if (!Array.isArray(obj.tools)) {
      errors.push(`Field '${basePath}.tools' must be an array of strings if provided`);
    } else {
      obj.tools.forEach((t, idx) => {
        if (!isNonEmptyString(t)) {
          errors.push(`Field '${basePath}.tools[${idx}]' must be a non-empty string`);
        }
      });
    }
  }
}

// ============================================================================
// Utilities
// ============================================================================

/**
 * Generate a plan ID from an intent string.
 *
 * This function:
 * - lowercases and slugifies the intent
 * - keeps only a small number of meaningful words
 * - ensures a `-vN` suffix exists (defaults to `-v1`)
 *
 * @param intent - Natural language plan intent.
 * @returns A filesystem-friendly plan id (e.g. `"hn-agent-v1"`).
 */
export function generatePlanId(intent: string): string {
  const base = slugify(intent);
  const limited = base.split("-").filter(Boolean).slice(0, 5).join("-");
  const core = limited.length > 0 ? limited : "plan";
  const withVersion = /-v\d+$/.test(core) ? core : `${core}-v1`;
  return withVersion.slice(0, 64);
}

/**
 * Generate a run ID from a plan ID.
 *
 * Format matches the CLI spec examples:
 * `YYYY-MM-DD-HHMMSS-{planId}` (UTC time).
 *
 * @param planId - The plan identifier.
 * @param date - Optional date override (used in tests).
 * @returns A run id (e.g. `"2026-05-06-143635-hn-agent-v1"`).
 */
export function generateRunId(planId: string, date?: Date): string {
  const d = date ?? new Date();
  const yyyy = d.getUTCFullYear().toString().padStart(4, "0");
  const mm = (d.getUTCMonth() + 1).toString().padStart(2, "0");
  const dd = d.getUTCDate().toString().padStart(2, "0");
  const hh = d.getUTCHours().toString().padStart(2, "0");
  const mi = d.getUTCMinutes().toString().padStart(2, "0");
  const ss = d.getUTCSeconds().toString().padStart(2, "0");
  const safePlanId = slugify(planId).slice(0, 64) || "plan";
  return `${yyyy}-${mm}-${dd}-${hh}${mi}${ss}-${safePlanId}`.slice(0, 128);
}

/**
 * Format a plan status for display (CLI-friendly).
 *
 * @param status - Plan status.
 * @returns Human readable status label (e.g. `"Draft"`).
 */
export function formatPlanStatus(status: PlanStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

// ============================================================================
// Internal helpers (no exports)
// ============================================================================

/**
 * Narrow unknown to a plain object record.
 *
 * @param value - Candidate value.
 * @returns True if value is a non-null object (excluding arrays).
 */
function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Check whether a value is a string.
 *
 * @param value - Candidate value.
 * @returns True if `typeof value === "string"`.
 */
function isString(value: unknown): value is string {
  return typeof value === "string";
}

/**
 * Check whether a value is a non-empty string (after trimming).
 *
 * @param value - Candidate value.
 * @returns True if the value is a string with at least one non-whitespace char.
 */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Check whether a value is a string or null.
 *
 * @param value - Candidate value.
 * @returns True if value is string or null.
 */
function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

/**
 * Check whether a value is a finite number.
 *
 * @param value - Candidate value.
 * @returns True if value is a number and finite.
 */
function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Check if a value is one of a literal set.
 *
 * @param value - Candidate value.
 * @param allowed - Allowed literal values.
 * @returns True if value is contained in allowed.
 */
function isOneOf<const T extends readonly string[]>(value: unknown, allowed: T): value is T[number] {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

/**
 * Check if a string looks like an ISO 8601 date-time and is parseable.
 *
 * This is a pragmatic validator for the `format: date-time` requirement in the
 * JSON schema used by Maiztro. It rejects obviously invalid dates, while
 * avoiding overly strict regexes that break on minor ISO variations.
 *
 * @param value - Candidate date-time string.
 * @returns True if parseable and appears to be an ISO date-time.
 */
function isIsoDateTime(value: string): boolean {
  // Must include a time component.
  if (!value.includes("T")) return false;
  const ms = Date.parse(value);
  return Number.isFinite(ms);
}

/**
 * Convert an arbitrary string into a filesystem-friendly slug.
 *
 * @param input - Raw string.
 * @returns Slug consisting of `[a-z0-9-]` separated by single dashes.
 */
function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "")
    .replace(/-+/g, "-");
}

