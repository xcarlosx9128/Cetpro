# SIRCET–CETPRO

Sistema de Registro de Certificados y Títulos de CETPRO.

Plataforma web para registro, control y verificación pública mediante QR de certificados y títulos emitidos por CETPRO asociados a UGEL y DREL.

## Stack

- Next.js App Router + TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL
- NextAuth con credenciales
- Hash bcrypt con `bcrypt`
- Validaciones con Zod
- QR PNG con `qrcode`

## Configuracion local

1. Instalar dependencias:

```bash
npm install
```

2. Configurar variables de entorno. Copia `.env.example` a `.env` y cambia los valores segun tu entorno:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/cetpro_qr?schema=public"
NEXTAUTH_SECRET="cambia-este-secreto-largo-en-produccion"
NEXTAUTH_URL="http://localhost:3000"
APP_PUBLIC_URL="http://localhost:3000"
```

3. Crear la base de datos PostgreSQL `cetpro_qr`.

4. Ejecutar migraciones y seed:

```bash
npm run prisma:migrate
npm run prisma:seed
```

5. Levantar el sistema:

```bash
npm run dev
```

Abrir `http://localhost:3000`.

## Preparacion para GitHub

El repositorio esta preparado para publicarse sin dependencias instaladas, builds locales ni secretos. Antes de subirlo, revisa estos puntos:

- No subir `.env`; usa `.env.example` como plantilla publica.
- No subir `node_modules`, `.next`, `.codex-run`, bases de datos locales ni archivos `*.tsbuildinfo`.
- Mantener `package-lock.json` para instalaciones reproducibles.
- Cambiar `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `APP_PUBLIC_URL` y `DATABASE_URL` en cada ambiente de despliegue.
- GitHub Actions ejecuta `npm ci`, `npm run lint` y `npm run build` en cada push a `main` y en pull requests.

Comandos sugeridos para el primer push:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
```

## Credenciales seed

- Administrador: `admin@drel.gob.pe` / `Admin123!`
- Director CETPRO 1: `director.carmen@cetpro.edu.pe` / `Director123!`
- Director CETPRO 2: `director.sanjose@cetpro.edu.pe` / `Director123!`
- Especialista UGEL: `especialista.ugel@ugel.gob.pe` / `Ugel123!`
- Especialista DREL: `especialista.drel@drel.gob.pe` / `Drel123!`

## Rutas principales

- Publicas: `/login`, `/verificar/[publicToken]`
- Administrador: `/admin/dashboard`, `/admin/ugel`, `/admin/cetpros`, `/admin/usuarios`, `/admin/periodos`, `/admin/auditoria`
- Director: `/director/dashboard`, `/director/cetpro`, `/director/programas`, `/director/estudiantes`, `/director/documentos`, `/director/qr/[estudianteId]`
- UGEL: `/ugel/dashboard`, `/ugel/cetpros`, `/ugel/reportes`, `/ugel/estudiantes`, `/ugel/documentos`
- DREL: `/drel/dashboard`, `/drel/linea-base`, `/drel/reportes`, `/drel/ugel`, `/drel/cetpros`, `/drel/documentos`

## Seguridad y alcance

- Middleware protege rutas por rol.
- Los filtros de datos se centralizan en `src/lib/access.ts`.
- El director solo opera sobre su `cetproId`.
- El especialista UGEL solo consulta CETPRO de su `ugelId`.
- El especialista DREL consulta todo.
- La verificacion publica usa `publicToken`, no IDs internos.
- La pagina publica solo muestra documentos `VALIDADO` y enmascara DNI.

## Mejoras agregadas

- Unicidad de DNI de estudiante por CETPRO.
- Unicidad de numero de documento por CETPRO.
- Exportacion CSV de reportes de documentos.
- Auditoria para creacion, edicion, validacion, observacion y anulacion.
- `.env.example` incluido como plantilla publica de configuracion.
