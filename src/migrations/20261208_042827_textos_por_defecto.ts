import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ajustes" ALTER COLUMN "email_notificaciones" SET DEFAULT 'contacto@ejemplo.cl';
  ALTER TABLE "trabaja_con_nosotros" ALTER COLUMN "beneficio1" SET DEFAULT 'Agenda en línea conectada a tu Reservo';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ajustes" ALTER COLUMN "email_notificaciones" DROP DEFAULT;
  ALTER TABLE "trabaja_con_nosotros" ALTER COLUMN "beneficio1" SET DEFAULT 'Agenda y pagos gestionados por muac';`)
}
