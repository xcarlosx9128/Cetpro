import { PrismaClient, EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

const password = async (value: string) => bcrypt.hash(value, 12);

async function main() {
  await prisma.auditoria.deleteMany();
  await prisma.documentoAcademico.deleteMany();
  await prisma.estudiante.deleteMany();
  await prisma.programaEstudio.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.periodoAcademico.deleteMany();
  await prisma.cetpro.deleteMany();
  await prisma.ugel.deleteMany();

  const ugel = await prisma.ugel.create({
    data: {
      nombre: "UGEL Huamanga",
      provincia: "Huamanga"
    }
  });

  const [cetproA, cetproB] = await Promise.all([
    prisma.cetpro.create({
      data: {
        ugelId: ugel.id,
        codigoModular: "CET-0001",
        nombre: "CETPRO Virgen del Carmen",
        direccion: "Av. Los Artesanos 125",
        distrito: "Ayacucho",
        provincia: "Huamanga"
      }
    }),
    prisma.cetpro.create({
      data: {
        ugelId: ugel.id,
        codigoModular: "CET-0002",
        nombre: "CETPRO San Jose Obrero",
        direccion: "Jr. Educacion 450",
        distrito: "San Juan Bautista",
        provincia: "Huamanga"
      }
    })
  ]);

  const periodo = await prisma.periodoAcademico.create({
    data: {
      nombre: "Periodo 2026-I",
      fechaInicio: new Date("2026-03-01T00:00:00.000Z"),
      fechaFin: new Date("2026-04-30T00:00:00.000Z"),
      diasRegistroCertificaciones: 45
    }
  });

  const adminPassword = await password("Admin123!");
  const directorPassword = await password("Director123!");
  const ugelPassword = await password("Ugel123!");
  const drelPassword = await password("Drel123!");

  const admin = await prisma.usuario.create({
    data: {
      dni: "70000001",
      nombres: "Administrador",
      apellidos: "Regional",
      correo: "admin@drel.gob.pe",
      passwordHash: adminPassword,
      rol: Rol.ADMINISTRADOR
    }
  });

  await prisma.usuario.createMany({
    data: [
      {
        cetproId: cetproA.id,
        dni: "70000002",
        nombres: "Rosa",
        apellidos: "Quispe Ramos",
        correo: "director.carmen@cetpro.edu.pe",
        celular: "999111222",
        passwordHash: directorPassword,
        rol: Rol.DIRECTOR
      },
      {
        cetproId: cetproB.id,
        dni: "70000003",
        nombres: "Miguel",
        apellidos: "Huaman Soto",
        correo: "director.sanjose@cetpro.edu.pe",
        celular: "999333444",
        passwordHash: directorPassword,
        rol: Rol.DIRECTOR
      },
      {
        ugelId: ugel.id,
        dni: "70000004",
        nombres: "Elena",
        apellidos: "Flores Medina",
        correo: "especialista.ugel@ugel.gob.pe",
        passwordHash: ugelPassword,
        rol: Rol.ESPECIALISTA_UGEL
      },
      {
        dni: "70000005",
        nombres: "Carlos",
        apellidos: "Paredes Vega",
        correo: "especialista.drel@drel.gob.pe",
        passwordHash: drelPassword,
        rol: Rol.ESPECIALISTA_DREL
      }
    ]
  });

  const [programaA1, programaA2, programaB1] = await Promise.all([
    prisma.programaEstudio.create({
      data: { cetproId: cetproA.id, nombre: "Computacion e Informatica", nivel: "Auxiliar Tecnico" }
    }),
    prisma.programaEstudio.create({
      data: { cetproId: cetproA.id, nombre: "Confeccion Textil", nivel: "Tecnico" }
    }),
    prisma.programaEstudio.create({
      data: { cetproId: cetproB.id, nombre: "Panaderia y Pasteleria", nivel: "Auxiliar Tecnico" }
    }),
    prisma.programaEstudio.create({
      data: { cetproId: cetproB.id, nombre: "Electricidad", nivel: "Tecnico" }
    })
  ]);

  const [estudianteA1, estudianteA2, estudianteB1] = await Promise.all([
    prisma.estudiante.create({
      data: {
        cetproId: cetproA.id,
        programaEstudioId: programaA1.id,
        dni: "45678901",
        nombres: "Ana Lucia",
        apellidos: "Garcia Torres",
        fechaNacimiento: new Date("2004-05-12T00:00:00.000Z")
      }
    }),
    prisma.estudiante.create({
      data: {
        cetproId: cetproA.id,
        programaEstudioId: programaA2.id,
        dni: "45678902",
        nombres: "Jorge Luis",
        apellidos: "Mendoza Rojas",
        fechaNacimiento: new Date("2003-10-02T00:00:00.000Z")
      }
    }),
    prisma.estudiante.create({
      data: {
        cetproId: cetproB.id,
        programaEstudioId: programaB1.id,
        dni: "45678903",
        nombres: "Maria Elena",
        apellidos: "Vargas Ccora",
        fechaNacimiento: new Date("2002-01-25T00:00:00.000Z")
      }
    })
  ]);

  await prisma.documentoAcademico.createMany({
    data: [
      {
        estudianteId: estudianteA1.id,
        cetproId: cetproA.id,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.CERTIFICADO,
        numeroDocumento: "CERT-VC-2026-001",
        nombrePrograma: programaA1.nombre,
        fechaEmision: new Date("2026-05-10T00:00:00.000Z"),
        estado: EstadoDocumento.VALIDADO
      },
      {
        estudianteId: estudianteA1.id,
        cetproId: cetproA.id,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.TITULO_AUXILIAR_TECNICO,
        numeroDocumento: "TAT-VC-2026-002",
        nombrePrograma: programaA1.nombre,
        fechaEmision: new Date("2026-05-12T00:00:00.000Z"),
        estado: EstadoDocumento.VALIDADO
      },
      {
        estudianteId: estudianteA2.id,
        cetproId: cetproA.id,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.CERTIFICADO,
        numeroDocumento: "CERT-VC-2026-003",
        nombrePrograma: programaA2.nombre,
        fechaEmision: new Date("2026-05-18T00:00:00.000Z"),
        estado: EstadoDocumento.BORRADOR,
        observacion: "Pendiente de validacion interna"
      },
      {
        estudianteId: estudianteB1.id,
        cetproId: cetproB.id,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.TITULO_TECNICO,
        numeroDocumento: "TT-SJ-2026-001",
        nombrePrograma: programaB1.nombre,
        fechaEmision: new Date("2026-05-20T00:00:00.000Z"),
        estado: EstadoDocumento.VALIDADO
      }
    ]
  });

  await prisma.auditoria.create({
    data: {
      usuarioId: admin.id,
      accion: "SEED_INICIAL",
      tablaAfectada: "Sistema",
      registroId: "seed",
      detalle: "Datos iniciales para demostracion multi-CETPRO"
    }
  });

  console.log("Seed completado.");
  console.log("Credenciales:");
  console.log("admin@drel.gob.pe / Admin123!");
  console.log("director.carmen@cetpro.edu.pe / Director123!");
  console.log("director.sanjose@cetpro.edu.pe / Director123!");
  console.log("especialista.ugel@ugel.gob.pe / Ugel123!");
  console.log("especialista.drel@drel.gob.pe / Drel123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
