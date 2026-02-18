import { MySQLSource, SQLiteSource } from "../datasources";
import { Rental } from "../entities/sakila/Rental";
import { Payment } from "../entities/sakila/Payment";
import { Customer } from "../entities/sakila/Customer";
import { Film } from "../entities/sakila/Film";
import { Actor } from "../entities/sakila/Actor";
import { FactRental } from "../entities/analytics/FactRental";
import { FactPayment } from "../entities/analytics/FactPayment";
import { DimCustomer } from "../entities/analytics/DimCustomer";
import { DimFilm } from "../entities/analytics/DimFilm";
import { DimActor } from "../entities/analytics/DimActor";

export async function validateCommand(days: number = 30) {
    try {
        if (!MySQLSource.isInitialized) await MySQLSource.initialize();
        if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();

        console.log(`Start verification (recent ${days} days)...`);
        const since = new Date();
        since.setDate(since.getDate() - days);

        let hasError = false;

        // Verify rental quantity
        const mysqlRentalCount = await MySQLSource.getRepository(Rental)
        .createQueryBuilder("r")
        .where("r.rental_date > :since", { since })
        .getCount();

        const sqliteRentalCount = await SQLiteSource.getRepository(FactRental)
        .createQueryBuilder("r")
        .where("r.date_key_rented > :since", { since: parseInt(since.toISOString().slice(0, 10).replace(/-/g, "")) })
        .getCount();

        console.log(`\n Rental Quantity Comparison:`);
        console.log(`   MySQL:  ${mysqlRentalCount}`);
        console.log(`   SQLite: ${sqliteRentalCount}`);
        if (mysqlRentalCount !== sqliteRentalCount) {
        console.warn(`  Warning: Quantities are inconsistent! There are ${Math.abs(mysqlRentalCount - sqliteRentalCount)} discrepancies.`);
        hasError = true;
        } else {
        console.log(`   Quantity consistent`);
        }

        // Verify total payment amount
        const mysqlPayments = await MySQLSource.getRepository(Payment)
        .createQueryBuilder("p")
        .where("p.payment_date > :since", { since })
        .getMany();
        const mysqlTotal = mysqlPayments.reduce((sum, p) => sum + Number(p.amount), 0);

        const sqlitePayments = await SQLiteSource.getRepository(FactPayment)
        .createQueryBuilder("p")
        .where("p.date_key_paid > :since", { since: parseInt(since.toISOString().slice(0, 10).replace(/-/g, "")) })
        .getMany();
        const sqliteTotal = sqlitePayments.reduce((sum, p) => sum + Number(p.amount), 0);

        console.log(`\n Comparison of total payment amount:`);
        console.log(`   MySQL:  $${mysqlTotal.toFixed(2)}`);
        console.log(`   SQLite: $${sqliteTotal.toFixed(2)}`);
        const diff = Math.abs(mysqlTotal - sqliteTotal);
        if (diff > 0.01) {
        console.warn(`   Warning: Amount are inconsistent! There are $${diff.toFixed(2)} discrepancies.`);
        hasError = true;
        } else {
        console.log(`   Amount consistent`);
        }

        // Validate the number of dimension tables
        const checks = [
        {
            name: "Customer",
            mysql: await MySQLSource.getRepository(Customer).count(),
            sqlite: await SQLiteSource.getRepository(DimCustomer).count(),
        },
        {
            name: "Film",
            mysql: await MySQLSource.getRepository(Film).count(),
            sqlite: await SQLiteSource.getRepository(DimFilm).count(),
        },
        {
            name: "Actor",
            mysql: await MySQLSource.getRepository(Actor).count(),
            sqlite: await SQLiteSource.getRepository(DimActor).count(),
        },
        ];

        console.log(`\n Comparison of the number of dimension tables:`);
        for (const check of checks) {
        console.log(`   ${check.name}: MySQL=${check.mysql}, SQLite=${check.sqlite}`);
        if (check.mysql !== check.sqlite) {
            console.warn(`  Warning: The quantity of ${check.name} is inconsistent!`);
            hasError = true;
        } else {
            console.log(`   Consistent`);
        }
        }

        if (hasError) {
        console.log(`\n Verification complete, data inconsistency detected. Please check synchronization status.`);
        } else {
        console.log(`\n Verification complete, all data matches!`);
        }

        await MySQLSource.destroy();
        await SQLiteSource.destroy();

    } catch (err) {
        console.error("Validate Fail:", err);
        process.exit(1);
    }
}