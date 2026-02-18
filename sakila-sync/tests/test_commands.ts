import { MySQLSource, SQLiteSource } from "../src/datasources";
import { initCommand } from "../src/commands/init";
import { fullLoadCommand } from "../src/commands/fullLoad";
import { incrementalCommand } from "../src/commands/incremental";
import { validateCommand } from "../src/commands/validate";
import { DimFilm } from "../src/entities/analytics/DimFilm";
import { DimActor } from "../src/entities/analytics/DimActor";
import { FactRental } from "../src/entities/analytics/FactRental";
import { FactPayment } from "../src/entities/analytics/FactPayment";
import { DimCustomer } from "../src/entities/analytics/DimCustomer";
import { Actor } from "../src/entities/sakila/Actor";
import { Customer } from "../src/entities/sakila/Customer";
import * as fs from "fs";

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`  PASS: ${message}`);
    passed++;
  } else {
    console.error(`  FAIL: ${message}`);
    failed++;
  }
}

async function test1_init() {
  console.log("\nTest 1: Init Command");
  if (fs.existsSync("analytics.db")) fs.unlinkSync("analytics.db");

  await initCommand();

  if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();

  // Verify whether the table was created successfully.
  const tables = await SQLiteSource.query(
    `SELECT name FROM sqlite_master WHERE type='table'`
  );
  const tableNames = tables.map((t: any) => t.name);

  assert(tableNames.includes("dim_film"), "dim_film table has been created.");
  assert(tableNames.includes("dim_actor"), "dim_actor table has been created.");
  assert(tableNames.includes("dim_customer"), "dim_customer table has been created.");
  assert(tableNames.includes("fact_rental"), "fact_rental table has been created.");
  assert(tableNames.includes("fact_payment"), "fact_payment table has been created.");
  assert(tableNames.includes("sync_state"), "sync_state table has been created.");

  await SQLiteSource.destroy();
}

async function test2_fullLoad() {
  console.log("\n Test 2: Full Load Command");

  await fullLoadCommand();

  if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();

  const filmCount = await SQLiteSource.getRepository(DimFilm).count();
  const actorCount = await SQLiteSource.getRepository(DimActor).count();
  const rentalCount = await SQLiteSource.getRepository(FactRental).count();
  const paymentCount = await SQLiteSource.getRepository(FactPayment).count();
  const customerCount = await SQLiteSource.getRepository(DimCustomer).count();

  assert(filmCount === 1000, `dim_film has 1000 records (actual: ${filmCount})`);
  assert(actorCount === 200, `dim_actor has 200 records (actual: ${actorCount})`);
  assert(rentalCount === 16044, `fact_rental has 16044 records (actual: ${rentalCount})`);
  assert(paymentCount === 16044, `fact_payment has 16044 records (actual: ${paymentCount})`);
  assert(customerCount === 599, `dim_customer has 599 records (actual: ${customerCount})`);

  await SQLiteSource.destroy();
}

async function test3_incremental_new() {
  console.log("\n Test 3: Incremental Command");

  if (!MySQLSource.isInitialized) await MySQLSource.initialize();

  await MySQLSource.query(`
    INSERT INTO actor (actor_id, first_name, last_name, last_update)
    VALUES (999, 'TEST', 'ACTOR', NOW())
    ON DUPLICATE KEY UPDATE first_name='TEST', last_update=NOW()
  `);

  await MySQLSource.destroy();

  if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();
  await SQLiteSource.query(`
    UPDATE sync_state SET last_sync_time = '2000-01-01T00:00:00.000Z'
    WHERE table_name = 'actor'
  `);
  await SQLiteSource.destroy();

  await incrementalCommand();

  if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();

  const newActor = await SQLiteSource.getRepository(DimActor)
    .findOne({ where: { actor_id: 999 } });

  assert(newActor !== null, "The newly added actor_id=999 has been synchronized to SQLite.");
  assert(newActor?.first_name === "TEST", "first_name should be TEST");

  await SQLiteSource.destroy();
}

async function test4_incremental_update() {
  console.log("\n Test 4: Incremental Command");

  if (!MySQLSource.isInitialized) await MySQLSource.initialize();

// Update the actor that was just inserted
  await MySQLSource.query(`
    UPDATE actor SET first_name = 'UPDATED', last_update = NOW()
    WHERE actor_id = 999
  `);

  await MySQLSource.destroy();
  
  if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();
  await SQLiteSource.query(`
    UPDATE sync_state SET last_sync_time = '2000-01-01T00:00:00.000Z'
    WHERE table_name = 'actor'
  `);
  await SQLiteSource.destroy();

  await incrementalCommand();

  if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();

  const updatedActor = await SQLiteSource.getRepository(DimActor)
    .findOne({ where: { actor_id: 999 } });

  assert(updatedActor?.first_name === "UPDATED", "The first_name of actor_id=999 has been updated to UPDATED.");

// Clean up test data
  if (!MySQLSource.isInitialized) await MySQLSource.initialize();
  await MySQLSource.query(`DELETE FROM actor WHERE actor_id = 999`);
  await MySQLSource.destroy();
  await SQLiteSource.destroy();
}

async function test5_validate() {
  console.log("\n Test 5: Validate Command");
  
  if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();
  await SQLiteSource.query(`DELETE FROM dim_actor WHERE actor_id = 999`);
  await SQLiteSource.destroy();

  let success = true;
  try {
    await validateCommand(30);

    if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();

    const filmCount = await SQLiteSource.getRepository(DimFilm).count();
    const actorCount = await SQLiteSource.getRepository(DimActor).count();

    assert(filmCount === 1000, `dim_film quantity is correct: ${filmCount}`);
    assert(actorCount === 200, `dim_actor quantity is correct: ${actorCount}`);

    await SQLiteSource.destroy();
  } catch (err) {
    success = false;
    assert(false, `The validate command threw an error: ${err}`);
  }
}

async function runAllTests() {
  console.log("Start running 5 tests...");

  try {
    await test1_init();
    await test2_fullLoad();
    await test3_incremental_new();
    await test4_incremental_update();
    await test5_validate();
  } catch (err) {
    console.error("Test run error:", err);
  }

  console.log(`\nTest Results: ${passed} passed, ${failed} failed`);

  if (MySQLSource.isInitialized) await MySQLSource.destroy();
  if (SQLiteSource.isInitialized) await SQLiteSource.destroy();
}

runAllTests();