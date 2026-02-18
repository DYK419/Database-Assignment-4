import { MySQLSource, SQLiteSource } from "../datasources";
import { Film } from "../entities/sakila/Film";
import { Actor } from "../entities/sakila/Actor";
import { Category } from "../entities/sakila/Category";
import { Language } from "../entities/sakila/Language";
import { FilmActor } from "../entities/sakila/FilmActor";
import { FilmCategory } from "../entities/sakila/FilmCategory";
import { Store } from "../entities/sakila/Store";
import { Staff } from "../entities/sakila/Staff";
import { Customer } from "../entities/sakila/Customer";
import { Address } from "../entities/sakila/Address";
import { City } from "../entities/sakila/City";
import { Country } from "../entities/sakila/Country";
import { Inventory } from "../entities/sakila/Inventory";
import { Rental } from "../entities/sakila/Rental";
import { Payment } from "../entities/sakila/Payment";

import { DimDate } from "../entities/analytics/DimDate";
import { DimFilm } from "../entities/analytics/DimFilm";
import { DimActor } from "../entities/analytics/DimActor";
import { DimCategory } from "../entities/analytics/DimCategory";
import { DimStore } from "../entities/analytics/DimStore";
import { DimCustomer } from "../entities/analytics/DimCustomer";
import { BridgeFilmActor } from "../entities/analytics/BridgeFilmActor";
import { BridgeFilmCategory } from "../entities/analytics/BridgeFilmCategory";
import { FactRental } from "../entities/analytics/FactRental";
import { FactPayment } from "../entities/analytics/FactPayment";
import { SyncState } from "../entities/analytics/SyncState";

function toDateKey(date: Date): number {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return parseInt(`${y}${m}${d}`);
}

function getDayOfWeek(date: Date): number {
    return date.getDay();
}

function getQuarter(month: number): number {
    return Math.ceil(month / 3);
}

async function saveInBatches<T>(manager: any, entity: any, items: T[], batchSize = 100) {
    for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        await manager.save(entity, batch);
    }
}

export async function fullLoadCommand() {
    try {
        if (!MySQLSource.isInitialized) await MySQLSource.initialize();
        if (!SQLiteSource.isInitialized) await SQLiteSource.initialize();

        console.log("Start Fullloads...");

        // Reading MySQL data
        const films = await MySQLSource.getRepository(Film).find();
        const actors = await MySQLSource.getRepository(Actor).find();
        const categories = await MySQLSource.getRepository(Category).find();
        const languages = await MySQLSource.getRepository(Language).find();
        const filmActors = await MySQLSource.getRepository(FilmActor).find();
        const filmCategories = await MySQLSource.getRepository(FilmCategory).find();
        const stores = await MySQLSource.getRepository(Store).find();
        const staffList = await MySQLSource.getRepository(Staff).find();
        const customers = await MySQLSource.getRepository(Customer).find();
        const addresses = await MySQLSource.getRepository(Address).find();
        const cities = await MySQLSource.getRepository(City).find();
        const countries = await MySQLSource.getRepository(Country).find();
        const inventories = await MySQLSource.getRepository(Inventory).find();
        const rentals = await MySQLSource.getRepository(Rental).find();
        const payments = await MySQLSource.getRepository(Payment).find();

        console.log("Reading MySQL data complete");

        // Construct a lookup table
        const languageMap = new Map(languages.map(l => [l.language_id, l.name]));
        const countryMap = new Map(countries.map(c => [c.country_id, c.country]));
        const cityMap = new Map(cities.map(c => [c.city_id, { city: c.city, country_id: c.country_id }]));
        const addressMap = new Map(addresses.map(a => [a.address_id, a.city_id]));
        const inventoryMap = new Map(inventories.map(i => [i.inventory_id, { film_id: i.film_id, store_id: i.store_id }]));

        // Start writing to SQLite (using transactions)
        await SQLiteSource.transaction(async (manager) => {

        // 1. dim_film
        const dimFilms: DimFilm[] = films.map(f => {
            const d = new DimFilm();
            d.film_id = f.film_id;
            d.title = f.title;
            d.rating = f.rating;
            d.length = f.length;
            d.language = languageMap.get(f.language_id) || "Unknown";
            d.release_year = f.release_year;
            d.last_update = f.last_update.toISOString();
            return d;
        });
        await saveInBatches(manager, DimFilm, dimFilms);
        console.log(`dim_film: ${dimFilms.length}`);

        // 2. dim_actor
        const dimActors: DimActor[] = actors.map(a => {
            const d = new DimActor();
            d.actor_id = a.actor_id;
            d.first_name = a.first_name;
            d.last_name = a.last_name;
            d.last_update = a.last_update.toISOString();
            return d;
        });
        await saveInBatches(manager, DimActor, dimActors);
        console.log(`dim_actor: ${dimActors.length}`);

        // 3. dim_category
        const dimCategories: DimCategory[] = categories.map(c => {
            const d = new DimCategory();
            d.category_id = c.category_id;
            d.name = c.name;
            d.last_update = c.last_update.toISOString();
            return d;
        });
        await saveInBatches(manager, DimCategory, dimCategories);
        console.log(`dim_category: ${dimCategories.length}`);

        // 4. dim_store
        const dimStores: DimStore[] = stores.map(s => {
            const cityId = addressMap.get(s.address_id);
            const cityInfo = cityId ? cityMap.get(cityId) : undefined;
            const countryId = cityInfo?.country_id;
            const d = new DimStore();
            d.store_id = s.store_id;
            d.city = cityInfo?.city || "Unknown";
            d.country = countryId ? countryMap.get(countryId) || "Unknown" : "Unknown";
            d.last_update = s.last_update.toISOString();
            return d;
        });
        await saveInBatches(manager, DimStore, dimStores);
        console.log(`dim_store: ${dimStores.length}`);

        // 5. dim_customer
        const dimCustomers: DimCustomer[] = customers.map(c => {
            const cityId = addressMap.get(c.address_id);
            const cityInfo = cityId ? cityMap.get(cityId) : undefined;
            const countryId = cityInfo?.country_id;
            const d = new DimCustomer();
            d.customer_id = c.customer_id;
            d.first_name = c.first_name;
            d.last_name = c.last_name;
            d.active = c.active;
            d.city = cityInfo?.city || "Unknown";
            d.country = countryId ? countryMap.get(countryId) || "Unknown" : "Unknown";
            d.last_update = c.last_update.toISOString();
            return d;
        });
        await saveInBatches(manager, DimCustomer, dimCustomers);
        console.log(`dim_customer: ${dimCustomers.length}`);

        // 6. bridge_film_actor
        const filmKeyMap = new Map(dimFilms.map(f => [f.film_id, f.film_key]));
        const actorKeyMap = new Map(dimActors.map(a => [a.actor_id, a.actor_key]));
        const bridges: BridgeFilmActor[] = filmActors
            .filter(fa => filmKeyMap.has(fa.film_id) && actorKeyMap.has(fa.actor_id))
            .map(fa => {
            const b = new BridgeFilmActor();
            b.film_key = filmKeyMap.get(fa.film_id)!;
            b.actor_key = actorKeyMap.get(fa.actor_id)!;
            return b;
            });
        await saveInBatches(manager, BridgeFilmActor, bridges);
        console.log(`bridge_film_actor: ${bridges.length}`);

        // 7. bridge_film_category
        const categoryKeyMap = new Map(dimCategories.map(c => [c.category_id, c.category_key]));
        const catBridges: BridgeFilmCategory[] = filmCategories
            .filter(fc => filmKeyMap.has(fc.film_id) && categoryKeyMap.has(fc.category_id))
            .map(fc => {
            const b = new BridgeFilmCategory();
            b.film_key = filmKeyMap.get(fc.film_id)!;
            b.category_key = categoryKeyMap.get(fc.category_id)!;
            return b;
            });
        await saveInBatches(manager, BridgeFilmCategory, catBridges);
        console.log(`bridge_film_category: ${catBridges.length}`);

        // 8. dim_date
        const dateSet = new Set<number>();
        const dateMap = new Map<number, DimDate>();

        const allDates: Date[] = [];
        rentals.forEach(r => {
            allDates.push(r.rental_date);
            if (r.return_date) allDates.push(r.return_date);
        });
        payments.forEach(p => allDates.push(p.payment_date));

        allDates.forEach(date => {
            const key = toDateKey(date);
            if (!dateSet.has(key)) {
            dateSet.add(key);
            const d = new DimDate();
            d.date_key = key;
            d.date = date.toISOString().split("T")[0];
            d.year = date.getFullYear();
            d.month = date.getMonth() + 1;
            d.quarter = getQuarter(d.month);
            d.day_of_month = date.getDate();
            d.day_of_week = getDayOfWeek(date);
            d.is_weekend = d.day_of_week === 0 || d.day_of_week === 6 ? 1 : 0;
            dateMap.set(key, d);
            }
        });
        await saveInBatches(manager, DimDate, Array.from(dateMap.values()));
        console.log(`dim_date: ${dateMap.size}`);

        // 9. fact_rental
        const storeKeyMap = new Map(dimStores.map(s => [s.store_id, s.store_key]));
        const customerKeyMap = new Map(dimCustomers.map(c => [c.customer_id, c.customer_key]));

        const factRentals: FactRental[] = rentals
            .filter(r => inventoryMap.has(r.inventory_id))
            .map(r => {
            const inv = inventoryMap.get(r.inventory_id)!;
            const f = new FactRental();
            f.rental_id = r.rental_id;
            f.date_key_rented = toDateKey(r.rental_date);
            f.date_key_returned = r.return_date ? toDateKey(r.return_date) : 0;
            f.film_key = filmKeyMap.get(inv.film_id) || 0;
            f.store_key = storeKeyMap.get(inv.store_id) || 0;
            f.customer_key = customerKeyMap.get(r.customer_id) || 0;
            f.staff_id = r.staff_id;
            f.rental_duration_days = r.return_date
                ? Math.round((r.return_date.getTime() - r.rental_date.getTime()) / (1000 * 60 * 60 * 24))
                : 0;
            return f;
            });
        await saveInBatches(manager, FactRental, factRentals);
        console.log(`fact_rental: ${factRentals.length}`);

        // 10. fact_payment
        const rentalStoreMap = new Map(factRentals.map(r => [r.rental_id, r.store_key]));
        const factPayments: FactPayment[] = payments.map(p => {
            const f = new FactPayment();
            f.payment_id = p.payment_id;
            f.date_key_paid = toDateKey(p.payment_date);
            f.customer_key = customerKeyMap.get(p.customer_id) || 0;
            f.store_key = rentalStoreMap.get(p.rental_id) || 0;
            f.staff_id = p.staff_id;
            f.amount = p.amount;
            return f;
        });
        await saveInBatches(manager, FactPayment, factPayments);
        console.log(`fact_payment: ${factPayments.length}`);

        // 11. sync_state
        const now = new Date().toISOString();
        const tables = ["film", "actor", "category", "store", "customer", "rental", "payment"];
        const syncStates: SyncState[] = tables.map(t => {
            const s = new SyncState();
            s.table_name = t;
            s.last_sync_time = now;
            return s;
        });
        await saveInBatches(manager, SyncState, syncStates);
        console.log("sync_state has update");
        });

        console.log("Full Load completed！");
        await MySQLSource.destroy();
        await SQLiteSource.destroy();

    } catch (err) {
        console.error("Full Load failed:", err);
        process.exit(1);
    }
}