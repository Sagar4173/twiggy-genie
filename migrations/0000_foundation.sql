CREATE TYPE "public"."channel" AS ENUM('web', 'eval');--> statement-breakpoint
CREATE TYPE "public"."diet" AS ENUM('veg', 'jain', 'eggetarian', 'nonveg');--> statement-breakpoint
CREATE TABLE "dishes" (
	"id" text PRIMARY KEY NOT NULL,
	"restaurant_id" text NOT NULL,
	"name" text NOT NULL,
	"veg_type" text NOT NULL,
	"jain_friendly" boolean NOT NULL,
	"spice_level" integer NOT NULL,
	"allergens" text[] NOT NULL,
	"price_paise" integer NOT NULL,
	"prep_minutes" integer NOT NULL,
	"rating" double precision NOT NULL,
	CONSTRAINT "dish_id_format" CHECK ("dishes"."id" ~ '^D[0-9]{4}$'),
	CONSTRAINT "valid_dish" CHECK ("dishes"."price_paise">0 AND "dishes"."prep_minutes">0
    AND "dishes"."spice_level" between 0 and 5 AND "dishes"."veg_type" in ('veg','egg','nonveg'))
);
--> statement-breakpoint
CREATE TABLE "request_limits" (
	"bucket" text PRIMARY KEY NOT NULL,
	"resets_at" timestamp with time zone NOT NULL,
	"hits" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"city" text NOT NULL,
	"address" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"diet" "diet" NOT NULL,
	"allergens" text[] NOT NULL,
	"default_budget" integer NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "valid_budget" CHECK ("profiles"."default_budget" > 0)
);
--> statement-breakpoint
CREATE TABLE "restaurants" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	"cuisine" text NOT NULL,
	"description" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"rating" double precision NOT NULL,
	"open_hours" text NOT NULL,
	"is_open" boolean NOT NULL,
	"price_band" integer NOT NULL,
	CONSTRAINT "restaurant_id_format" CHECK ("restaurants"."id" ~ '^R[0-9]{3}$'),
	CONSTRAINT "price_band_range" CHECK ("restaurants"."price_band" between 1 and 4)
);
--> statement-breakpoint
CREATE TABLE "access_tokens" (
	"digest" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "channel" NOT NULL,
	"email" text,
	"password_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "credentials_by_kind" CHECK (
    ("users"."kind" = 'eval' AND "users"."email" IS NULL AND "users"."password_hash" IS NULL) OR
    ("users"."kind" = 'web' AND "users"."email" IS NOT NULL AND "users"."email" = lower(trim("users"."email"))
     AND "users"."password_hash" IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "dishes" ADD CONSTRAINT "dishes_restaurant_id_restaurants_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "access_tokens" ADD CONSTRAINT "access_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dishes_by_restaurant" ON "dishes" USING btree ("restaurant_id","price_paise");--> statement-breakpoint
CREATE INDEX "restaurants_by_city" ON "restaurants" USING btree ("city","cuisine","is_open");--> statement-breakpoint
CREATE INDEX "tokens_owner" ON "access_tokens" USING btree ("user_id");