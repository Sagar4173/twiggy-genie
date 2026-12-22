import { execFileSync } from "node:child_process";
import pg from "pg";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { z } from "zod";
import { dishes, restaurants } from "../lib/db/schema.ts";
import { maintenanceConfig } from "../lib/db/neon.ts";

const catalogue = z.strictObject({
  restaurants: z.array(z.strictObject({
    id: z.string().regex(/^R\d{3}$/), name: z.string(), city: z.string(), cuisine: z.string(),
    description: z.string(), lat: z.number(), lng: z.number(), rating: z.number(),
    open_hours: z.string(), is_open: z.boolean(), price_band: z.int().min(1).max(4),
  })).length(120),
  dishes: z.array(z.strictObject({
    id: z.string().regex(/^D\d{4}$/), restaurant_id: z.string(), name: z.string(),
    veg_type: z.enum(["veg", "egg", "nonveg"]), jain_friendly: z.boolean(),
    spice_level: z.int().min(0).max(5), allergens: z.array(z.string()),
    price: z.int().positive(), prep_minutes: z.int().positive(), rating: z.number(),
  })).length(3000),
});

async function seed(db: ReturnType<typeof drizzle>) {
  const data = catalogue.parse(JSON.parse(execFileSync("python", ["scripts/catalogue.py"], {
    encoding: "utf8", maxBuffer: 4_000_000, stdio: ["ignore", "pipe", "pipe"],
  })));
  const menu = data.dishes.map(({ price, ...row }) => ({ ...row, price_paise: price * 100 }));
  await db.transaction(async tx => {
    await tx.insert(restaurants).values(data.restaurants).onConflictDoUpdate({
      target: restaurants.id,
      set: {
        name: sql`excluded.name`, city: sql`excluded.city`, cuisine: sql`excluded.cuisine`,
        description: sql`excluded.description`, lat: sql`excluded.lat`, lng: sql`excluded.lng`,
        rating: sql`excluded.rating`, open_hours: sql`excluded.open_hours`,
        is_open: sql`excluded.is_open`, price_band: sql`excluded.price_band`,
      },
    });
    for (let i = 0; i < menu.length; i += 500) {
      await tx.insert(dishes).values(menu.slice(i, i + 500)).onConflictDoUpdate({
        target: dishes.id,
        set: {
          restaurant_id: sql`excluded.restaurant_id`, name: sql`excluded.name`,
          veg_type: sql`excluded.veg_type`, jain_friendly: sql`excluded.jain_friendly`,
          spice_level: sql`excluded.spice_level`, allergens: sql`excluded.allergens`,
          price_paise: sql`excluded.price_paise`, prep_minutes: sql`excluded.prep_minutes`,
          rating: sql`excluded.rating`,
        },
      });
    }
    if (await tx.$count(restaurants) !== 120 || await tx.$count(dishes) !== 3000) {
      throw new Error("Unexpected rows; rolling back");
    }
  });
}

export async function run(pool: pg.Pool, action: string) {
  const db = drizzle(pool);
  if (action === "migrate") await migrate(db, { migrationsFolder: "./migrations" });
  else if (action === "seed") await seed(db);
  else throw new Error("Unknown command");
  console.log(action === "seed" ? "Seeded 120 restaurants, 3000 dishes" : "Migrations applied");
}

if (import.meta.main) {
  const pool = new pg.Pool({ ...maintenanceConfig(process.env), max: 1, connectionTimeoutMillis: 10000 });
  try {
    await run(pool, process.argv[2]);
  } catch (error) {
    // Driver errors can contain parameters and connection details.
    const cause = error instanceof Error ? error.cause ?? error : error;
    const code = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "";
    console.error("Database command failed. Check connection, migrations and audited ZIP.", /^[A-Z0-9]+$/.test(code) ? code : "");
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
