#!/usr/bin/env node

import { Command, CommanderError } from "commander";
import chalk from "chalk";
import { pathToFileURL } from "node:url";

import { registerCommands, type CliCommandAdapters } from "./commands.js";
import { CLI_DESCRIPTION, CLI_NAME, renderCommandGroupsHelp } from "./help.js";

function formatErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function createProgram(adapters: CliCommandAdapters = {}): Command {
  const program = new Command();

  program
    .name(CLI_NAME)
    .description(CLI_DESCRIPTION)
    .version(process.env.npm_package_version ?? "0.1.0")
    .configureHelp({
      sortSubcommands: true,
      sortOptions: true,
    })
    .showHelpAfterError()
    .showSuggestionAfterError()
    .addHelpText("afterAll", renderCommandGroupsHelp());

  registerCommands(program, adapters);

  return program;
}

export async function run(
  argv: string[] = process.argv,
  adapters: CliCommandAdapters = {},
): Promise<number> {
  const program = createProgram(adapters);

  try {
    await program.parseAsync(argv);
    return 0;
  } catch (error) {
    if (error instanceof CommanderError) {
      return error.exitCode;
    }

    console.error(chalk.red(`Error: ${formatErrorMessage(error)}`));
    return 1;
  }
}

const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;

if (isMain) {
  run()
    .then((code) => process.exit(code))
    .catch((error: unknown) => {
      console.error(chalk.red(`Fatal error: ${formatErrorMessage(error)}`));
      process.exit(1);
    });
}

