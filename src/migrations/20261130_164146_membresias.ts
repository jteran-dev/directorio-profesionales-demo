import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_profesionales_membresia_plan" AS ENUM('completo', 'basico');
  CREATE TYPE "public"."enum_profesionales_membresia_medio" AS ENUM('mercadopago', 'transferencia', 'otro');
  CREATE TYPE "public"."enum_profesionales_membresia_estado_suscripcion" AS ENUM('pending', 'authorized', 'paused', 'cancelled');
  CREATE TYPE "public"."enum_pagos_plan" AS ENUM('completo', 'basico');
  CREATE TYPE "public"."enum_pagos_medio" AS ENUM('mercadopago', 'transferencia', 'otro');
  CREATE TYPE "public"."enum_pagos_estado" AS ENUM('aprobado', 'rechazado', 'pendiente');
  CREATE TABLE "pagos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"detalle_titulo" varchar,
  	"profesional_id" integer NOT NULL,
  	"plan" "enum_pagos_plan",
  	"monto" numeric NOT NULL,
  	"meses" numeric DEFAULT 1 NOT NULL,
  	"medio" "enum_pagos_medio" DEFAULT 'transferencia' NOT NULL,
  	"estado" "enum_pagos_estado" DEFAULT 'aprobado' NOT NULL,
  	"fecha" timestamp(3) with time zone NOT NULL,
  	"pagado_hasta" timestamp(3) with time zone,
  	"id_externo" varchar,
  	"detalle" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "membresias" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"precio_completo" numeric DEFAULT 14900 NOT NULL,
  	"precio_basico" numeric DEFAULT 7900 NOT NULL,
  	"dias_prueba" numeric DEFAULT 30 NOT NULL,
  	"dias_aviso" numeric DEFAULT 3 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "profesionales" ALTER COLUMN "foto_id" DROP NOT NULL;
  ALTER TABLE "profesionales" ADD COLUMN "email" varchar;
  ALTER TABLE "profesionales" ADD COLUMN "telefono" varchar;
  ALTER TABLE "profesionales" ADD COLUMN "membresia_plan" "enum_profesionales_membresia_plan";
  ALTER TABLE "profesionales" ADD COLUMN "membresia_medio" "enum_profesionales_membresia_medio";
  ALTER TABLE "profesionales" ADD COLUMN "membresia_enlace_pago" varchar;
  ALTER TABLE "profesionales" ADD COLUMN "membresia_enviar_enlace" boolean DEFAULT false;
  ALTER TABLE "profesionales" ADD COLUMN "membresia_suscripcion" varchar;
  ALTER TABLE "profesionales" ADD COLUMN "membresia_estado_suscripcion" "enum_profesionales_membresia_estado_suscripcion";
  ALTER TABLE "profesionales" ADD COLUMN "membresia_token_pago" varchar;
  ALTER TABLE "profesionales" ADD COLUMN "membresia_prueba_usada" boolean DEFAULT false;
  ALTER TABLE "profesionales" ADD COLUMN "membresia_ultimo_aviso" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pagos_id" integer;
  ALTER TABLE "pagos" ADD CONSTRAINT "pagos_profesional_id_profesionales_id_fk" FOREIGN KEY ("profesional_id") REFERENCES "public"."profesionales"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pagos_profesional_idx" ON "pagos" USING btree ("profesional_id");
  CREATE UNIQUE INDEX "pagos_id_externo_idx" ON "pagos" USING btree ("id_externo");
  CREATE INDEX "pagos_updated_at_idx" ON "pagos" USING btree ("updated_at");
  CREATE INDEX "pagos_created_at_idx" ON "pagos" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pagos_fk" FOREIGN KEY ("pagos_id") REFERENCES "public"."pagos"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "profesionales_membresia_membresia_token_pago_idx" ON "profesionales" USING btree ("membresia_token_pago");
  CREATE INDEX "payload_locked_documents_rels_pagos_id_idx" ON "payload_locked_documents_rels" USING btree ("pagos_id");`)

  // Link de pago para las profesionales que ya existen: token aleatorio de 24 bytes en base64url (32 caracteres)
  await db.execute(sql`
  UPDATE "profesionales"
  SET "membresia_token_pago" = translate(
    encode(decode(substr(replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''), 1, 48), 'hex'), 'base64'),
    '+/', '-_'
  )
  WHERE "membresia_token_pago" IS NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pagos" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "membresias" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pagos" CASCADE;
  DROP TABLE "membresias" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_pagos_fk";
  
  DROP INDEX "profesionales_membresia_membresia_token_pago_idx";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_pagos_id_idx";
  ALTER TABLE "profesionales" ALTER COLUMN "foto_id" SET NOT NULL;
  ALTER TABLE "profesionales" DROP COLUMN "email";
  ALTER TABLE "profesionales" DROP COLUMN "telefono";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_plan";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_medio";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_enlace_pago";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_enviar_enlace";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_suscripcion";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_estado_suscripcion";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_token_pago";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_prueba_usada";
  ALTER TABLE "profesionales" DROP COLUMN "membresia_ultimo_aviso";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pagos_id";
  DROP TYPE "public"."enum_profesionales_membresia_plan";
  DROP TYPE "public"."enum_profesionales_membresia_medio";
  DROP TYPE "public"."enum_profesionales_membresia_estado_suscripcion";
  DROP TYPE "public"."enum_pagos_plan";
  DROP TYPE "public"."enum_pagos_medio";
  DROP TYPE "public"."enum_pagos_estado";`)
}
