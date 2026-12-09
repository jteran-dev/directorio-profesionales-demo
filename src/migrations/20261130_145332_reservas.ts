import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_reservas_resultado" AS ENUM('confirmada', 'hora_tomada', 'error');
  CREATE TYPE "public"."enum_reservas_modalidad" AS ENUM('local', 'domicilio');
  CREATE TABLE "reservas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"resultado" "enum_reservas_resultado" NOT NULL,
  	"profesional_id" integer,
  	"cita_reservo" varchar,
  	"servicio" varchar,
  	"fecha_hora" timestamp(3) with time zone,
  	"modalidad" "enum_reservas_modalidad",
  	"nombre" varchar NOT NULL,
  	"email" varchar,
  	"telefono" varchar,
  	"direccion" varchar,
  	"detalle" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "profesionales" ADD COLUMN "direccion_local" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "reservas_id" integer;
  ALTER TABLE "reservas" ADD CONSTRAINT "reservas_profesional_id_profesionales_id_fk" FOREIGN KEY ("profesional_id") REFERENCES "public"."profesionales"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "reservas_profesional_idx" ON "reservas" USING btree ("profesional_id");
  CREATE INDEX "reservas_updated_at_idx" ON "reservas" USING btree ("updated_at");
  CREATE INDEX "reservas_created_at_idx" ON "reservas" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reservas_fk" FOREIGN KEY ("reservas_id") REFERENCES "public"."reservas"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_reservas_id_idx" ON "payload_locked_documents_rels" USING btree ("reservas_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reservas" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "reservas" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_reservas_fk";
  
  DROP INDEX "payload_locked_documents_rels_reservas_id_idx";
  ALTER TABLE "profesionales" DROP COLUMN "direccion_local";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "reservas_id";
  DROP TYPE "public"."enum_reservas_resultado";
  DROP TYPE "public"."enum_reservas_modalidad";`)
}
