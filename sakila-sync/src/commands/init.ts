import { MySQLSource, SQLiteSource } from "../datasources";

export async function initCommand() {
    try {
        await MySQLSource.initialize();
        console.log("MySQL connect success");

        await SQLiteSource.initialize();
        await SQLiteSource.synchronize();
        console.log("SQLite Database Init Success");

        await MySQLSource.destroy();
        await SQLiteSource.destroy();

        console.log("Init fininshed");
    } catch (err) {
        console.error("Init failed:", err);
        process.exit(1);
    }
}