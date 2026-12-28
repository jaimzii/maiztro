export const CLI_NAME = "maiztro";
export const CLI_DESCRIPTION = "Maiztro: Master orchestrator for your AI work";

export interface CommandGroupHelp {
  readonly name: string;
  readonly commands: readonly string[];
}

export interface CommandHelpEntry {
  readonly usage: string;
  readonly summary: string;
  readonly examples: readonly string[];
}

export const COMMAND_GROUPS: readonly CommandGroupHelp[] = [
  {
    name: "Planning",
    commands: ["plan:create", "plan:validate", "plan:approve"],
  },
  {
    name: "Artifacts",
    commands: ["artifacts:preview", "artifacts:write"],
  },
  {
    name: "State",
    commands: ["plans:list", "plans:view", "runs:list", "runs:view"],
  },
  {
    name: "Config",
    commands: ["config:show", "config:edit"],
  },
  {
    name: "Workspace",
    commands: ["init"],
  },
];

export const COMMAND_HELP: Readonly<Record<string, CommandHelpEntry>> = {
  init: {
    usage: "maiztro init [--workspace <path>]",
    summary: "Create .maiztro/ workspace directories and default config.",
    examples: ["maiztro init", "maiztro init --workspace /Users/you/workspace"],
  },
  "plan:create": {
    usage: "maiztro plan:create --intent <text> [--output <path>] [--model <model>] [--auto-save]",
    summary: "Create a plan in draft state for review and approval.",
    examples: [
      'maiztro plan:create --intent "Build a daily GitHub digest agent"',
      'maiztro plan:create --intent "..." --output .maiztro/plans/github-digest-v1.json',
    ],
  },
  "plan:validate": {
    usage: "maiztro plan:validate <plan-file> [--strict]",
    summary: "Validate a plan JSON file before approve/write steps.",
    examples: ["maiztro plan:validate .maiztro/plans/github-digest-v1.json"],
  },
  "plan:approve": {
    usage: "maiztro plan:approve <plan-id-or-path> [--reason <text>]",
    summary: "Approve a draft plan so artifacts can be written.",
    examples: [
      'maiztro plan:approve github-digest-v1 --reason "Ready for artifact write"',
    ],
  },
  "artifacts:preview": {
    usage: "maiztro artifacts:preview <plan-file> [--show-diffs] [--format <text|json|markdown>]",
    summary: "Preview planned artifacts without writing files.",
    examples: ["maiztro artifacts:preview .maiztro/plans/github-digest-v1.json --show-diffs"],
  },
  "artifacts:write": {
    usage: "maiztro artifacts:write <plan-file> [--dry-run] [--git-commit] [--backup]",
    summary: "Write approved plan artifacts to disk and optionally commit.",
    examples: ["maiztro artifacts:write .maiztro/plans/github-digest-v1.json --git-commit"],
  },
  "plans:list": {
    usage: "maiztro plans:list [--status <status>] [--format <text|json|csv>]",
    summary: "List known plans in the local .maiztro workspace.",
    examples: ["maiztro plans:list --status approved", "maiztro plans:list --format json"],
  },
  "plans:view": {
    usage: "maiztro plans:view <plan-id> [--format <text|json>]",
    summary: "Inspect a single plan with metadata and artifact details.",
    examples: ["maiztro plans:view github-digest-v1"],
  },
  "runs:list": {
    usage: "maiztro runs:list [--plan <plan-id>] [--status <done|failed>] [--limit <number>]",
    summary: "List execution runs for plans.",
    examples: ["maiztro runs:list --plan github-digest-v1 --limit 5"],
  },
  "runs:view": {
    usage: "maiztro runs:view <run-id>",
    summary: "Inspect a single run and its execution details.",
    examples: ["maiztro runs:view 2026-05-06-143635-github-digest-v1"],
  },
  "config:show": {
    usage: "maiztro config:show [--format <text|json>]",
    summary: "Display active Maiztro configuration.",
    examples: ["maiztro config:show", "maiztro config:show --format json"],
  },
  "config:edit": {
    usage: "maiztro config:edit",
    summary: "Open Maiztro config in your editor for updates.",
    examples: ["maiztro config:edit"],
  },
};

export function renderCommandGroupsHelp(): string {
  const lines = ["", "Command Groups:"];

  for (const group of COMMAND_GROUPS) {
    lines.push(`  ${group.name}: ${group.commands.join(", ")}`);
  }

  lines.push("", "Run 'maiztro <command> --help' for command usage details.");
  lines.push("Integration note: command adapters are prepared and ready for core wiring.");
  return lines.join("\n");
}

export function renderCommandHelp(commandPath: keyof typeof COMMAND_HELP): string {
  const item = COMMAND_HELP[commandPath];
  const lines = ["", "Usage:", `  ${item.usage}`, "", "Summary:", `  ${item.summary}`];

  if (item.examples.length > 0) {
    lines.push("", "Examples:");
    for (const example of item.examples) {
      lines.push(`  ${example}`);
    }
  }

  return lines.join("\n");
}

