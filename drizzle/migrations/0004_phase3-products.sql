CREATE TABLE "scheduling_availability" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"weekday" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scheduling_bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"lead_id" uuid,
	"visitor_name" text NOT NULL,
	"visitor_email" text NOT NULL,
	"visitor_phone" text,
	"scheduled_at" timestamp with time zone NOT NULL,
	"duration_minutes" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scheduling_services" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"duration_minutes" integer DEFAULT 30 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "template_demos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"source_url" text NOT NULL,
	"status" text DEFAULT 'ready' NOT NULL,
	"title" text,
	"meta_description" text,
	"favicon_url" text,
	"og_image_url" text,
	"headings" jsonb DEFAULT '[]',
	"colors" jsonb DEFAULT '{}',
	"preview" jsonb DEFAULT '{}',
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scheduling_availability" ADD CONSTRAINT "scheduling_availability_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduling_availability" ADD CONSTRAINT "scheduling_availability_service_id_scheduling_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."scheduling_services"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduling_bookings" ADD CONSTRAINT "scheduling_bookings_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduling_bookings" ADD CONSTRAINT "scheduling_bookings_service_id_scheduling_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."scheduling_services"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduling_bookings" ADD CONSTRAINT "scheduling_bookings_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scheduling_services" ADD CONSTRAINT "scheduling_services_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "template_demos" ADD CONSTRAINT "template_demos_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "scheduling_availability_account_id_idx" ON "scheduling_availability" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "scheduling_availability_service_id_idx" ON "scheduling_availability" USING btree ("service_id");--> statement-breakpoint
CREATE INDEX "scheduling_bookings_account_id_idx" ON "scheduling_bookings" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "scheduling_bookings_service_time_idx" ON "scheduling_bookings" USING btree ("service_id","scheduled_at");--> statement-breakpoint
CREATE INDEX "scheduling_bookings_status_idx" ON "scheduling_bookings" USING btree ("account_id","status");--> statement-breakpoint
CREATE INDEX "scheduling_services_account_id_idx" ON "scheduling_services" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "scheduling_services_active_idx" ON "scheduling_services" USING btree ("account_id","is_active");--> statement-breakpoint
CREATE INDEX "template_demos_account_id_idx" ON "template_demos" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "template_demos_status_idx" ON "template_demos" USING btree ("account_id","status");