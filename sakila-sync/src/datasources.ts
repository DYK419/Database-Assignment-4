import "reflect-metadata";
import { DataSource } from "typeorm";

// Sakila entities
import { Language } from "./entities/sakila/Language";
import { Country } from "./entities/sakila/Country";
import { City } from "./entities/sakila/City";
import { Address } from "./entities/sakila/Address";
import { Actor } from "./entities/sakila/Actor";
import { Category } from "./entities/sakila/Category";
import { Film } from "./entities/sakila/Film";
import { FilmActor } from "./entities/sakila/FilmActor";
import { FilmCategory } from "./entities/sakila/FilmCategory";
import { Store } from "./entities/sakila/Store";
import { Staff } from "./entities/sakila/Staff";
import { Customer } from "./entities/sakila/Customer";
import { Inventory } from "./entities/sakila/Inventory";
import { Rental } from "./entities/sakila/Rental";
import { Payment } from "./entities/sakila/Payment";

// Analytics entities
import { DimDate } from "./entities/analytics/DimDate";
import { DimFilm } from "./entities/analytics/DimFilm";
import { DimActor } from "./entities/analytics/DimActor";
import { DimCategory } from "./entities/analytics/DimCategory";
import { DimStore } from "./entities/analytics/DimStore";
import { DimCustomer } from "./entities/analytics/DimCustomer";
import { BridgeFilmActor } from "./entities/analytics/BridgeFilmActor";
import { BridgeFilmCategory } from "./entities/analytics/BridgeFilmCategory";
import { FactRental } from "./entities/analytics/FactRental";
import { FactPayment } from "./entities/analytics/FactPayment";
import { SyncState } from "./entities/analytics/SyncState";

export const MySQLSource = new DataSource({
    type: "mysql",
    host: "localhost",
    port: 3306,
    username: "root",
    password: "Dyk842837",
    database: "sakila",
    synchronize: false,
    logging: false,
    entities: [
      Language, Country, City, Address, Actor,
      Category, Film, FilmActor, FilmCategory,
      Store, Staff, Customer, Inventory, Rental, Payment
    ],
});

export const SQLiteSource = new DataSource({
    type: "better-sqlite3",
    database: "analytics.db",
    synchronize: false,
    logging: false,
    entities: [
      DimDate, DimFilm, DimActor, DimCategory,
      DimStore, DimCustomer, BridgeFilmActor, BridgeFilmCategory,
      FactRental, FactPayment, SyncState
    ],
});