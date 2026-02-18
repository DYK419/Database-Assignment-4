import { MySQLSource, SQLiteSource } from "./datasources";

async function test() {
    try {
        await MySQLSource.initialize();
        console.log("MySQL Connect Success");
        await MySQLSource.destroy();

        await SQLiteSource.initialize();
        console.log("SQLite Connect Success");
        await SQLiteSource.destroy();
    } catch (err) {
        console.error("Connect Failed:", err);
    }
}

test();