# MUAC – Directorio de profesionales (demo)

Demo del sitio de muac: directorio de maquilladoras y peinadoras con reservas (Reservo) y membresía pagada por las profesionales.

Desarrollado por Delta Digital con **Next.js 16 + Payload CMS 3 + PostgreSQL 17**.

## Requisitos

- Node.js 24 y npm 11
- PostgreSQL 17 con una base de datos para el proyecto

## Puesta en marcha (entorno local)

1. Copia `.env.example` como `.env` y completa los valores (`DATABASE_URL`, `PAYLOAD_SECRET`, etc.).
2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Levanta el servidor de desarrollo:

   ```bash
   npm run dev
   ```

4. Abre el panel en http://localhost:3000/admin. La primera vez te pedirá crear el usuario administrador.
5. Carga las listas iniciales del directorio (comunas, servicios y tipos):

   ```bash
   npm run payload run scripts/cargar-listas.ts
   ```

## Comandos útiles

| Comando | Para qué sirve |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en http://localhost:3000 |
| `npm run generate:types` | Regenera `src/payload-types.ts` después de cambiar colecciones |
| `npm run generate:importmap` | Regenera el mapa de componentes del panel |
| `npm run build` | Compila el sitio para producción |

## Estructura principal

- `src/collections/` — colecciones del panel (Profesionales, Comunas, Servicios, Tipos, Postulaciones, Documentos, Páginas, Medios, Usuarios)
- `src/globals/` — ajustes generales del sitio (WhatsApp, barra de promociones, botón Tienda)
- `src/access/` — reglas de quién puede ver o editar cada cosa
- `src/app/(frontend)/` — páginas públicas del sitio
- `scripts/` — scripts de apoyo (carga de datos iniciales)

## Notas

- En desarrollo, Payload actualiza las tablas de la base de datos automáticamente al cambiar una colección. En producción se usan migraciones (`npm run payload migrate:create` y `npm run payload migrate`).
- Los adjuntos de las postulaciones se guardan en `private/` (fuera de la carpeta pública) y no se suben al repositorio.
- Todo el contenido visible del sitio y del panel debe estar en español.
