import { MySQLSource, SQLiteSource } from "../datasources";
import { Film } from "../entities/sakila/Film";
import { Actor } from "../entities/sakila/Actor";
import { Category } from "../entities/sakila/Category";
import { Language } from "../entities/sakila/Language";
import { Store } from "../entities/sakila/Store";
import { Customer } from "../entities/sakila/Customer";
import { Address } from "../entities/sakila/Address";
import { City } from "../entities/sakila/City";
import { Country } from "../entities/sakila/Country";
import { Inventory } from "../entities/sakila/Inventory";
import { Rental } from "../entities/sakila/Rental";
import { Payment } from "../entities/sakila/Payment";

import { DimFilm } from "../entities/analytics/DimFilm";
import { DimActor } from "../entities/analytics/DimActor";
import { DimCategory } from "../entities/analytics/DimCategory";
import { DimStore } from "../entities/analytics/DimStore";
import { DimCustomer } from "../entities/analytics/DimCustomer";
import { DimDate } from "../entities/analytics/DimDate";
import { FactRental } from "../entities/analytics/FactRental";
import { FactPayment } from "../entities/analytics/FactPayment";
import { SyncState } from "../entities/analytics/SyncState";

function toDateKey(date: Date): number {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return parseInt(`${y}${m}${d}`);
}

function getQuarter(month: number): number {
    return Math.ceil(month / 3);
}

async function saveInBatches<T>(manager: any, entity: any, items: T[], batchSize = 100) {
    for (let i = 0; i < items.length; i += batchSize) {
        await manager.save(entity, items.slice(i, i + batchSize));
    }
}

async function getLastSync(tableName: string): Promise<Date> {
    const repo = SQLiteSource.getRepository(SyncState);
    const state = await repo.findOne({ where: { table_name: tableName } });
    if (state) return new Date(state.last_sync_time);
    return new Date("2000-01-01");
}

async function updateSyncState(tableName: string, time: string) {
    const repo = SQLiteSource.getRepository(SyncState);
    let state = await repo.findOne({ where: { table_name: tableName } });
    if (!state) {
        state = new SyncState();
        state.table_name = tableName;
    }
    state.last_sync_time = time;
    await repo.save(state);
}

export async function incrementalCommand() {
    try {
        if (!MySQLSource.isInitialized) await MySQLSource.initialize();
        if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();

        console.log("Start increamental update...");

        const now = new Date().toISOString();

        // Read auxiliary data
        const languages = await MySQLSource.getRepository(Language).find();
        const countries = await MySQLSource.getRepository(Country).find();
        const cities = await MySQLSource.getRepository(City).find();
        const addresses = await MySQLSource.getRepository(Address).find();
        const inventories = await MySQLSource.getRepository(Inventory).find();

        const languageMap = new Map(languages.map(l => [l.language_id, l.name]));
        const countryMap = new Map(countries.map(c => [c.country_id, c.country]));
        const cityMap = new Map(cities.map(c => [c.city_id, { city: c.city, country_id: c.country_id }]));
        const addressMap = new Map(addresses.map(a => [a.address_id, a.city_id]));
        const inventoryMap = new Map(inventories.map(i => [i.inventory_id, { film_id: i.film_id, store_id: i.store_id }]));

        // Incremental update film
        const filmLastSync = await getLastSync("film");
        const newFilms = await MySQLSource.getRepository(Film)
        .createQueryBuilder("f")
        .where("f.last_update > :t", { t: filmLastSync })
        .getMany();

        if (newFilms.length > 0) {
        const dimFilmRepo = SQLiteSource.getRepository(DimFilm);
        for (const f of newFilms) {
            let dim = await dimFilmRepo.findOne({ where: { film_id: f.film_id } });
            if (!dim) dim = new DimFilm();
            dim.film_id = f.film_id;
            dim.title = f.title;
            dim.rating = f.rating;
            dim.length = f.length;
            dim.language = languageMap.get(f.language_id) || "Unknown";
            dim.release_year = f.release_year;
            dim.last_update = f.last_update.toISOString();
            await dimFilmRepo.save(dim);
        }
        console.log(`film: ${newFilms.length} update`);
        } else {
        console.log("film: No change");
        }
        await updateSyncState("film", now);

        // Incremental update actor
        const actorLastSync = await getLastSync("actor");
        const newActors = await MySQLSource.getRepository(Actor)
        .createQueryBuilder("a")
        .where("a.last_update > :t", { t: actorLastSync })
        .getMany();

        if (newActors.length > 0) {
        const dimActorRepo = SQLiteSource.getRepository(DimActor);
        for (const a of newActors) {
            let dim = await dimActorRepo.findOne({ where: { actor_id: a.actor_id } });
            if (!dim) dim = new DimActor();
            dim.actor_id = a.actor_id;
            dim.first_name = a.first_name;
            dim.last_name = a.last_name;
            dim.last_update = a.last_update.toISOString();
            await dimActorRepo.save(dim);
        }
        console.log(`actor: ${newActors.length} update`);
        } else {
        console.log("actor: No change");
        }
        await updateSyncState("actor", now);

        // Incremental update category
        const categoryLastSync = await getLastSync("category");
        const newCategories = await MySQLSource.getRepository(Category)
        .createQueryBuilder("c")
        .where("c.last_update > :t", { t: categoryLastSync })
        .getMany();

        if (newCategories.length > 0) {
        const dimCategoryRepo = SQLiteSource.getRepository(DimCategory);
        for (const c of newCategories) {
            let dim = await dimCategoryRepo.findOne({ where: { category_id: c.category_id } });
            if (!dim) dim = new DimCategory();
            dim.category_id = c.category_id;
            dim.name = c.name;
            dim.last_update = c.last_update.toISOString();
            await dimCategoryRepo.save(dim);
        }
        console.log(`category: ${newCategories.length} update`);
        } else {
        console.log("category: No change");
        }
        await updateSyncState("category", now);

        // Incremental update customer
        const customerLastSync = await getLastSync("customer");
        const newCustomers = await MySQLSource.getRepository(Customer)
        .createQueryBuilder("c")
        .where("c.last_update > :t", { t: customerLastSync })
        .getMany();

        if (newCustomers.length > 0) {
        const dimCustomerRepo = SQLiteSource.getRepository(DimCustomer);
        for (const c of newCustomers) {
            let dim = await dimCustomerRepo.findOne({ where: { customer_id: c.customer_id } });
            if (!dim) dim = new DimCustomer();
            dim.customer_id = c.customer_id;
            dim.first_name = c.first_name;
            dim.last_name = c.last_name;
            dim.active = c.active;
            const cityId = addressMap.get(c.address_id);
            const cityInfo = cityId ? cityMap.get(cityId) : undefined;
            const countryId = cityInfo?.country_id;
            dim.city = cityInfo?.city || "Unknown";
            dim.country = countryId ? countryMap.get(countryId) || "Unknown" : "Unknown";
            dim.last_update = c.last_update.toISOString();
            await dimCustomerRepo.save(dim);
        }
        console.log(`customer: ${newCustomers.length} update`);
        } else {
        console.log("customer: No change");
        }
        await updateSyncState("customer", now);

        //  Incremental update rental
        const rentalLastSync = await getLastSync("rental");
        const newRentals = await MySQLSource.getRepository(Rental)
        .createQueryBuilder("r")
        .where("r.rental_date > :t OR r.last_update > :t", { t: rentalLastSync })
        .getMany();

        if (newRentals.length > 0) {
        // update dim_date
        const dimDateRepo = SQLiteSource.getRepository(DimDate);
        const factRentalRepo = SQLiteSource.getRepository(FactRental);

        const dimFilms = await SQLiteSource.getRepository(DimFilm).find();
        const dimStores = await SQLiteSource.getRepository(DimStore).find();
        const dimCustomers = await SQLiteSource.getRepository(DimCustomer).find();
        const filmKeyMap = new Map(dimFilms.map(f => [f.film_id, f.film_key]));
        const storeKeyMap = new Map(dimStores.map(s => [s.store_id, s.store_key]));
        const customerKeyMap = new Map(dimCustomers.map(c => [c.customer_id, c.customer_key]));

        for (const r of newRentals) {
            // Make sure date exists in dim_date
            for (const date of [r.rental_date, r.return_date].filter(Boolean) as Date[]) {
            const key = toDateKey(date);
            const exists = await dimDateRepo.findOne({ where: { date_key: key } });
            if (!exists) {
                const d = new DimDate();
                d.date_key = key;
                d.date = date.toISOString().split("T")[0];
                d.year = date.getFullYear();
                d.month = date.getMonth() + 1;
                d.quarter = getQuarter(d.month);
                d.day_of_month = date.getDate();
                d.day_of_week = date.getDay();
                d.is_weekend = d.day_of_week === 0 || d.day_of_week === 6 ? 1 : 0;
                await dimDateRepo.save(d);
            }
            }

            const inv = inventoryMap.get(r.inventory_id);
            if (!inv) continue;

            let fact = await factRentalRepo.findOne({ where: { rental_id: r.rental_id } });
            if (!fact) fact = new FactRental();
            fact.rental_id = r.rental_id;
            fact.date_key_rented = toDateKey(r.rental_date);
            fact.date_key_returned = r.return_date ? toDateKey(r.return_date) : 0;
            fact.film_key = filmKeyMap.get(inv.film_id) || 0;
            fact.store_key = storeKeyMap.get(inv.store_id) || 0;
            fact.customer_key = customerKeyMap.get(r.customer_id) || 0;
            fact.staff_id = r.staff_id;
            fact.rental_duration_days = r.return_date
            ? Math.round((r.return_date.getTime() - r.rental_date.getTime()) / (1000 * 60 * 60 * 24))
            : 0;
            await factRentalRepo.save(fact);
        }
        console.log(`rental: ${newRentals.length} update`);
        } else {
        console.log("rental: No change");
        }
        await updateSyncState("rental", now);

        //  Incremental update payment
        const paymentLastSync = await getLastSync("payment");
        const newPayments = await MySQLSource.getRepository(Payment)
        .createQueryBuilder("p")
        .where("p.payment_date > :t", { t: paymentLastSync })
        .getMany();

        if (newPayments.length > 0) {
        const factPaymentRepo = SQLiteSource.getRepository(FactPayment);
        const factRentals = await SQLiteSource.getRepository(FactRental).find();
        const dimCustomers = await SQLiteSource.getRepository(DimCustomer).find();
        const rentalStoreMap = new Map(factRentals.map(r => [r.rental_id, r.store_key]));
        const customerKeyMap = new Map(dimCustomers.map(c => [c.customer_id, c.customer_key]));

        for (const p of newPayments) {
            let fact = await factPaymentRepo.findOne({ where: { payment_id: p.payment_id } });
            if (!fact) fact = new FactPayment();
            fact.payment_id = p.payment_id;
            fact.date_key_paid = toDateKey(p.payment_date);
            fact.customer_key = customerKeyMap.get(p.customer_id) || 0;
            fact.store_key = rentalStoreMap.get(p.rental_id) || 0;
            fact.staff_id = p.staff_id;
            fact.amount = p.amount;
            await factPaymentRepo.save(fact);
        }
        console.log(`payment: ${newPayments.length} update`);
        } else {
        console.log("payment: No change");
        }
        await updateSyncState("payment", now);

        console.log("Incremental complete！");
        await MySQLSource.destroy();
        await SQLiteSource.destroy();

    } catch (err) {
        console.error("Incremental Fail:", err);
        process.exit(1);
    }
}