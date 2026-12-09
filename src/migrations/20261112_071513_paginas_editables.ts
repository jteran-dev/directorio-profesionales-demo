import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "inicio" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"portada_titulo" varchar DEFAULT 'Una experiencia a tu altura',
  	"portada_bajada" varchar DEFAULT 'Maquillaje y peinado a domicilio en Santiago y regiones. Cotiza y reserva para tus eventos o producciones. Encuentra a las mejores profesionales en un solo lugar.',
  	"portada_texto_boton" varchar DEFAULT 'Agenda tu hora',
  	"portada_imagen_id" integer,
  	"como_funciona_antetitulo" varchar DEFAULT '¿Cómo funciona?',
  	"como_funciona_titulo" varchar DEFAULT 'Agenda en tres simples pasos',
  	"como_funciona_bajada" varchar DEFAULT 'Una experiencia de reserva diseñada para que encuentres a la profesional perfecta de forma rápida y confiable.',
  	"como_funciona_paso1_titulo" varchar DEFAULT 'Busca la comuna y servicio',
  	"como_funciona_paso1_texto" varchar DEFAULT 'Filtra según tu ubicación y el tipo de atención que buscas',
  	"como_funciona_paso2_titulo" varchar DEFAULT 'Elige profesional y fecha',
  	"como_funciona_paso2_texto" varchar DEFAULT 'Selecciona y agenda tu hora con la profesional que prefieras.',
  	"como_funciona_paso3_titulo" varchar DEFAULT 'Confirma tu cita',
  	"como_funciona_paso3_texto" varchar DEFAULT 'Ingresa tus datos para recibir el correo de confirmación con las instrucciones de reserva',
  	"como_funciona_imagen_id" integer,
  	"destacadas_titulo" varchar DEFAULT 'Profesionales destacadas',
  	"destacadas_texto_boton" varchar DEFAULT 'Explorar todas',
  	"reserva_titulo" varchar DEFAULT 'Reserva sin preocupaciones',
  	"reserva_bajada" varchar DEFAULT 'Las mejores maquilladoras en la puerta de tu casa. Te invitamos a descubrir nuestros servicios, siempre a tu medida.',
  	"reserva_texto_boton" varchar DEFAULT 'Agenda tu hora',
  	"reserva_imagen_id" integer,
  	"tipos_de_servicio_titulo" varchar DEFAULT 'Tipos de servicios',
  	"tipos_de_servicio_tarjeta1_texto" varchar DEFAULT 'Editorial · sesión de fotos',
  	"tipos_de_servicio_tarjeta1_tipo_id" integer,
  	"tipos_de_servicio_tarjeta1_imagen_id" integer,
  	"tipos_de_servicio_tarjeta2_texto" varchar DEFAULT 'Novias y madrinas',
  	"tipos_de_servicio_tarjeta2_tipo_id" integer,
  	"tipos_de_servicio_tarjeta2_imagen_id" integer,
  	"tipos_de_servicio_tarjeta3_texto" varchar DEFAULT 'Social · invitada',
  	"tipos_de_servicio_tarjeta3_tipo_id" integer,
  	"tipos_de_servicio_tarjeta3_imagen_id" integer,
  	"meta_titulo" varchar,
  	"meta_descripcion" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "trabaja_con_nosotros" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar DEFAULT 'Trabaja con muac',
  	"bajada" varchar DEFAULT 'Recibe reservas mientras nosotras gestionamos tu agenda y te conectamos con nuevas clientas. Postula, revisamos tu perfil y tu trabajo, y si quedas seleccionada te enviamos el enlace para activar tu membresía.',
  	"beneficio1" varchar DEFAULT 'Agenda y pagos gestionados por muac',
  	"beneficio2" varchar DEFAULT 'Clientas nuevas en tus comunas',
  	"beneficio3" varchar DEFAULT 'Tu portafolio de Instagram como vitrina',
  	"imagen_id" integer,
  	"titulo_formulario" varchar DEFAULT 'Postula a muac',
  	"texto_boton" varchar DEFAULT 'Enviar postulación',
  	"titulo_gracias" varchar DEFAULT '¡Gracias por postular!',
  	"texto_gracias" varchar DEFAULT 'Recibimos tu postulación. Revisaremos tu perfil y tu portafolio, y te escribiremos al correo que nos dejaste.',
  	"meta_titulo" varchar,
  	"meta_descripcion" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_portada_imagen_id_media_id_fk" FOREIGN KEY ("portada_imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_como_funciona_imagen_id_media_id_fk" FOREIGN KEY ("como_funciona_imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_reserva_imagen_id_media_id_fk" FOREIGN KEY ("reserva_imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_tipos_de_servicio_tarjeta1_tipo_id_tipos_id_fk" FOREIGN KEY ("tipos_de_servicio_tarjeta1_tipo_id") REFERENCES "public"."tipos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_tipos_de_servicio_tarjeta1_imagen_id_media_id_fk" FOREIGN KEY ("tipos_de_servicio_tarjeta1_imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_tipos_de_servicio_tarjeta2_tipo_id_tipos_id_fk" FOREIGN KEY ("tipos_de_servicio_tarjeta2_tipo_id") REFERENCES "public"."tipos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_tipos_de_servicio_tarjeta2_imagen_id_media_id_fk" FOREIGN KEY ("tipos_de_servicio_tarjeta2_imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_tipos_de_servicio_tarjeta3_tipo_id_tipos_id_fk" FOREIGN KEY ("tipos_de_servicio_tarjeta3_tipo_id") REFERENCES "public"."tipos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "inicio" ADD CONSTRAINT "inicio_tipos_de_servicio_tarjeta3_imagen_id_media_id_fk" FOREIGN KEY ("tipos_de_servicio_tarjeta3_imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "trabaja_con_nosotros" ADD CONSTRAINT "trabaja_con_nosotros_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "inicio_portada_portada_imagen_idx" ON "inicio" USING btree ("portada_imagen_id");
  CREATE INDEX "inicio_como_funciona_como_funciona_imagen_idx" ON "inicio" USING btree ("como_funciona_imagen_id");
  CREATE INDEX "inicio_reserva_reserva_imagen_idx" ON "inicio" USING btree ("reserva_imagen_id");
  CREATE INDEX "inicio_tipos_de_servicio_tarjeta1_tipos_de_servicio_tarj_idx" ON "inicio" USING btree ("tipos_de_servicio_tarjeta1_tipo_id");
  CREATE INDEX "inicio_tipos_de_servicio_tarjeta1_tipos_de_servicio_ta_1_idx" ON "inicio" USING btree ("tipos_de_servicio_tarjeta1_imagen_id");
  CREATE INDEX "inicio_tipos_de_servicio_tarjeta2_tipos_de_servicio_tarj_idx" ON "inicio" USING btree ("tipos_de_servicio_tarjeta2_tipo_id");
  CREATE INDEX "inicio_tipos_de_servicio_tarjeta2_tipos_de_servicio_ta_1_idx" ON "inicio" USING btree ("tipos_de_servicio_tarjeta2_imagen_id");
  CREATE INDEX "inicio_tipos_de_servicio_tarjeta3_tipos_de_servicio_tarj_idx" ON "inicio" USING btree ("tipos_de_servicio_tarjeta3_tipo_id");
  CREATE INDEX "inicio_tipos_de_servicio_tarjeta3_tipos_de_servicio_ta_1_idx" ON "inicio" USING btree ("tipos_de_servicio_tarjeta3_imagen_id");
  CREATE INDEX "trabaja_con_nosotros_imagen_idx" ON "trabaja_con_nosotros" USING btree ("imagen_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "inicio" CASCADE;
  DROP TABLE "trabaja_con_nosotros" CASCADE;`)
}
