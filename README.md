# Assignment 4

## Setup

### Requirements
- Node.js 18+
- MySQL with Sakila database installed

### Install dependencies

```bash
npm install
```

### Configure database connection

Edit `src/datasources.ts` and update your MySQL credentials:

```typescript
export const MySQLSource = new DataSource({
  type: "mysql",
  host: "localhost",
  port: 3306,
  username: "root",
  password: "your_password",
  database: "sakila",
  ...
});
```

---

## CLI Commands

### Init
Set up the SQLite analytics database and create all tables.
```bash
npx ts-node src/cli.ts init
```

### Full Load
Load all data from Sakila into SQLite. Run this once at the beginning.
```bash
npx ts-node src/cli.ts full-load
```

### Incremental
Sync only new or changed data since the last run.
```bash
npx ts-node src/cli.ts incremental
```

### Validate
Check that record counts and totals match between MySQL and SQLite.
```bash
npx ts-node src/cli.ts validate
```

---

## Run Tests

```bash
npx ts-node tests/test_commands.ts
```

---

## Schema Diagrams

### Dimensions
| Table | Description |
|-------|-------------|
| dim_date | Calendar dates derived from rental/payment timestamps |
| dim_film | Film details (title, rating, language, etc.) |
| dim_actor | Actor names |
| dim_category | Film categories/genres |
| dim_store | Store location (city, country) |
| dim_customer | Customer details (name, city, country) |

### Bridges
| Table | Description |
|-------|-------------|
| bridge_film_actor | Links films and actors (many-to-many) |
| bridge_film_category | Links films and categories (many-to-many) |

### Facts
| Table | Description |
|-------|-------------|
| fact_rental | One row per rental event |
| fact_payment | One row per payment transaction |

### System
| Table | Description |
|-------|-------------|
| sync_state | Tracks last sync time for each source table |

---

## Project Structure

```
src/
├── entities/
│   ├── sakila/        # MySQL source table models
│   └── analytics/     # SQLite analytics table models
├── commands/
│   ├── init.ts
│   ├── fullLoad.ts
│   ├── incremental.ts
│   └── validate.ts
├── datasources.ts     # Database connections
└── cli.ts             # Entry point
tests/
└── test_commands.ts
```
