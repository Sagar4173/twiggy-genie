CREATE TABLE "conversations" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"revision" uuid NOT NULL,
	"state" jsonb NOT NULL,
	"delegation" text,
	"session_digest" text,
	"lease_until" timestamp with time zone,
	CONSTRAINT "conversations_delegation_unique" UNIQUE("delegation")
);
--> statement-breakpoint
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE no action ON UPDATE no action;