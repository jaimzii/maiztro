import { CommanderError, type Command } from "commander";
import {
  handleArtifactsPreview,
  handleArtifactsWrite,
  type ArtifactsCommandAdapter,
  type ArtifactsOutputFormat,
} from "./artifacts.js";
import {
  handleConfigEdit,
  handleConfigShow,
  type ConfigCommandAdapter,
  type ConfigOutputFormat,
} from "./config.js";
import { handleInit, type InitCommandAdapter } from "./init.js";
import {
  handlePlanApprove,
  handlePlanCreate,
  handlePlanValidate,
  type PlanCommandAdapter,
  type PlanApproveOptions,
  type PlanCreateOptions,
  type PlanValidateOptions,
} from "./plan.js";
import {
  handlePlansList,
  handlePlansView,
  type PlansCommandAdapter,
  type PlansListOptions,
  type PlansOutputFormat,
  type PlansViewOptions,
} from "./plans.js";
import {
  handleRunsList,
  handleRunsView,
  type RunsCommandAdapter,
  type RunsListOptions,
} from "./runs.js";
import { renderCommandHelp } from "./help.js";

export interface CliCommandAdapters {
  init?: InitCommandAdapter;
  plan?: PlanCommandAdapter;
  artifacts?: ArtifactsCommandAdapter;
  plans?: PlansCommandAdapter;
  runs?: RunsCommandAdapter;
  config?: ConfigCommandAdapter;
}

interface JsonErrorEnvelope {
  ok: false;
  code: string;
  message: string;
  details: Record<string, unknown>;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function throwJsonCommandError(
  code: string,
  command: string,
  error: unknown,
  details: Record<string, unknown> = {},
): never {
  const envelope: JsonErrorEnvelope = {
    ok: false,
    code,
    message: getErrorMessage(error),
    details: {
      command,
      ...details,
    },
  };

  console.error(JSON.stringify(envelope, null, 2));
  throw new CommanderError(1, code, envelope.message);
}

export function registerCommands(program: Command, adapters: CliCommandAdapters = {}): void {
  program
    .command("init")
    .description("Initialize .maiztro/ workspace")
    .usage("[--workspace <path>]")
    .option("--workspace <path>", "Path to workspace root (default: current directory)")
    .addHelpText("after", renderCommandHelp("init"))
    .action(async (options: { workspace?: string }) => {
      await handleInit(options, { adapter: adapters.init });
    });

  program
    .command("plan:create")
    .description("Create a new plan")
    .usage("--intent <text> [--output <path>] [--model <model>] [--auto-save] [--format <text|json>]")
    .requiredOption("--intent <text>", "Natural language description of the agent")
    .option("--output <path>", "Path to write plan file")
    .option("--model <model>", "Model to use for planning")
    .option("--auto-save", "Automatically save plan to .maiztro/plans", true)
    .option("--format <format>", "Output format: text|json", "text")
    .addHelpText("after", renderCommandHelp("plan:create"))
    .action(
      async (options: {
        intent: string;
        output?: string;
        model?: string;
        autoSave?: boolean;
        format?: "text" | "json";
      }) => {
        const typedOptions: PlanCreateOptions = {
          intent: options.intent,
          output: options.output,
          model: options.model,
          autoSave: options.autoSave ?? true,
          format: options.format ?? "text",
        };
        try {
          await handlePlanCreate(typedOptions, { adapter: adapters.plan });
        } catch (error) {
          if (typedOptions.format === "json") {
            throwJsonCommandError("PLAN_CREATE_FAILED", "plan:create", error);
          }
          throw error;
        }
      },
    );

  program
    .command("plan:validate")
    .description("Validate a plan JSON")
    .usage("<plan-file> [--strict] [--format <text|json>]")
    .argument("<plan-file>", "Path to plan JSON file")
    .option("--strict", "Enforce strict validation mode", false)
    .option("--format <format>", "Output format: text|json", "text")
    .addHelpText("after", renderCommandHelp("plan:validate"))
    .action(async (planFile: string, options: { strict?: boolean; format?: "text" | "json" }) => {
      const typedOptions: PlanValidateOptions = {
        strict: options.strict ?? false,
        format: options.format ?? "text",
      };
      try {
        await handlePlanValidate(planFile, typedOptions, { adapter: adapters.plan });
      } catch (error) {
        if (typedOptions.format === "json") {
          throwJsonCommandError("PLAN_VALIDATE_FAILED", "plan:validate", error, { planFile });
        }
        throw error;
      }
    });

  program
    .command("plan:approve")
    .description("Mark a plan as approved")
    .usage("<plan-id-or-path> [--reason <text>] [--format <text|json>]")
    .argument("<plan-id-or-path>", "Plan ID or plan file path")
    .option("--reason <text>", "Optional reason for approval")
    .option("--format <format>", "Output format: text|json", "text")
    .addHelpText("after", renderCommandHelp("plan:approve"))
    .action(async (planIdOrPath: string, options: { reason?: string; format?: "text" | "json" }) => {
      const typedOptions: PlanApproveOptions = {
        reason: options.reason,
        format: options.format ?? "text",
      };
      try {
        await handlePlanApprove(planIdOrPath, typedOptions, { adapter: adapters.plan });
      } catch (error) {
        if (typedOptions.format === "json") {
          throwJsonCommandError("PLAN_APPROVE_FAILED", "plan:approve", error, { planIdOrPath });
        }
        throw error;
      }
    });

  program
    .command("artifacts:preview")
    .description("Show diffs of proposed artifacts (no writes)")
    .usage("<plan-file> [--show-diffs] [--format <text|json|markdown>]")
    .argument("<plan-file>", "Path to plan JSON file")
    .option("--show-diffs", "Show side-by-side diffs for existing files", true)
    .option("--format <format>", "Output format: text|json|markdown", "text")
    .addHelpText("after", renderCommandHelp("artifacts:preview"))
    .action(
      async (
        planFile: string,
        options: { showDiffs?: boolean; format?: ArtifactsOutputFormat },
      ) => {
        await handleArtifactsPreview(planFile, {
          showDiffs: options.showDiffs ?? true,
          format: options.format ?? "text",
        }, { adapter: adapters.artifacts });
      },
    );

  program
    .command("artifacts:write")
    .description("Materialize artifacts to disk")
    .usage("<plan-file> [--dry-run] [--git-commit] [--backup] [--format <text|json>]")
    .argument("<plan-file>", "Path to plan JSON file")
    .option("--dry-run", "Preview without writing files", false)
    .option("--git-commit", "Create a git commit after writing", false)
    .option("--backup", "Back up existing files before overwrite", true)
    .option("--format <format>", "Output format: text|json", "text")
    .addHelpText("after", renderCommandHelp("artifacts:write"))
    .action(
      async (
        planFile: string,
        options: {
          dryRun?: boolean;
          gitCommit?: boolean;
          backup?: boolean;
          format?: "text" | "json";
        },
      ) => {
        try {
          await handleArtifactsWrite(planFile, {
            dryRun: options.dryRun ?? false,
            gitCommit: options.gitCommit ?? false,
            backup: options.backup ?? true,
            format: options.format ?? "text",
          }, { adapter: adapters.artifacts });
        } catch (error) {
          const format = options.format ?? "text";
          if (format === "json") {
            throwJsonCommandError("ARTIFACTS_WRITE_FAILED", "artifacts:write", error, { planFile });
          }
          throw error;
        }
      },
    );

  program
    .command("plans:list")
    .description("List all plans")
    .usage("[--status <status>] [--format <text|json|csv>]")
    .option("--status <status>", "Filter by status: draft|approved|executing|done|failed")
    .option("--format <format>", "Output format: text|json|csv", "text")
    .addHelpText("after", renderCommandHelp("plans:list"))
    .action(async (options: { status?: PlansListOptions["status"]; format?: PlansOutputFormat }) => {
      await handlePlansList({
        status: options.status,
        format: options.format ?? "text",
      }, { adapter: adapters.plans });
    });

  program
    .command("plans:view")
    .description("View a specific plan")
    .usage("<plan-id> [--format <text|json>]")
    .argument("<plan-id>", "Plan ID")
    .option("--format <format>", "Output format: text|json", "text")
    .addHelpText("after", renderCommandHelp("plans:view"))
    .action(async (planId: string, options: { format?: PlansViewOptions["format"] }) => {
      await handlePlansView(planId, {
        format: options.format ?? "text",
      }, { adapter: adapters.plans });
    });

  program
    .command("runs:list")
    .description("List all execution runs")
    .usage("[--plan <plan-id>] [--status <done|failed>] [--limit <number>]")
    .option("--plan <plan-id>", "Filter runs by plan ID")
    .option("--status <status>", "Filter by status: done|failed")
    .option("--limit <number>", "Maximum runs to display", "10")
    .addHelpText("after", renderCommandHelp("runs:list"))
    .action(async (options: { plan?: string; status?: RunsListOptions["status"]; limit?: string }) => {
      const parsedLimit = Number.parseInt(options.limit ?? "10", 10);
      await handleRunsList({
        plan: options.plan,
        status: options.status,
        limit: Number.isNaN(parsedLimit) ? 10 : parsedLimit,
      }, { adapter: adapters.runs });
    });

  program
    .command("runs:view")
    .description("View a specific run")
    .usage("<run-id> [--format <text|json>]")
    .argument("<run-id>", "Run ID")
    .option("--format <format>", "Output format: text|json", "text")
    .addHelpText("after", renderCommandHelp("runs:view"))
    .action(async (runId: string, options: { format?: "text" | "json" }) => {
      const format = options.format ?? "text";
      try {
        await handleRunsView(runId, {
          format,
        }, { adapter: adapters.runs });
      } catch (error) {
        if (format === "json") {
          throwJsonCommandError("RUNS_VIEW_FAILED", "runs:view", error, { runId });
        }
        throw error;
      }
    });

  program
    .command("config:show")
    .description("Display current config")
    .usage("[--format <text|json>]")
    .option("--format <format>", "Output format: text|json", "text")
    .addHelpText("after", renderCommandHelp("config:show"))
    .action(async (options: { format?: ConfigOutputFormat }) => {
      await handleConfigShow({
        format: options.format ?? "text",
      }, { adapter: adapters.config });
    });

  program
    .command("config:edit")
    .description("Edit config")
    .addHelpText("after", renderCommandHelp("config:edit"))
    .action(async () => {
      await handleConfigEdit({ adapter: adapters.config });
    });
}

