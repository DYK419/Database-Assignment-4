import { Command } from "commander";
import { initCommand } from "./commands/init";
import { fullLoadCommand } from "./commands/fullLoad";
import { incrementalCommand } from "./commands/incremental";
import { validateCommand } from "./commands/validate";

const program = new Command();

program
    .name("sakila-sync")
    .description("Sakila to SQLite analytics sync tool")
    .version("1.0.0");

program
    .command("init")
    .description("Initilize SQLite Database")
    .action(async () => {
        await initCommand();
    });

program
    .command("full-load")
    .description("Fullload All Data")
    .action(async () => {
        await fullLoadCommand();
    });

    program
    .command("incremental")
    .description("Increamental Update Data")
    .action(async () => { await incrementalCommand(); });

    program
    .command("validate")
    .description("Verify data consistency")
    .option("-d, --days <number>", "Verify data from the last few days", "30")
    .action(async (options) => {
        await validateCommand(parseInt(options.days));
    });

program.parse(process.argv);