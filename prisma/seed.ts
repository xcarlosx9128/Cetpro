import { EstadoDocumento, PrismaClient, Rol, TipoDocumento } from "@prisma/client";
import bcrypt from "bcrypt";

import { formatDocumentoModular } from "../src/lib/documentos";
import { panaderiaModulo1, panaderiaModulo1Unidades, panaderiaModulo2, panaderiaModulo2Unidades } from "./panaderia-modulo";

const prisma = new PrismaClient();

const password = async (value: string) => bcrypt.hash(value, 12);
async function ensureModulosPlanEstudio() {
  const panaderia = await prisma.planEstudio.findFirst({
    where: {
      codigoBase: "C0610",
      nivelFormacionId: 1,
      correlativoPrograma: "001"
    },
    select: { codigoProgramaCnof: true }
  });

  if (!panaderia) return;

  for (const config of [
    { numeroModulo: 1, nombreModulo: panaderiaModulo1, unidades: panaderiaModulo1Unidades },
    { numeroModulo: 2, nombreModulo: panaderiaModulo2, unidades: panaderiaModulo2Unidades }
  ]) {
    const modulo = await prisma.planEstudioModulo.upsert({
      where: {
        codigoProgramaCnof_numeroModulo: {
          codigoProgramaCnof: panaderia.codigoProgramaCnof,
          numeroModulo: config.numeroModulo
        }
      },
      update: {
        nombreModulo: config.nombreModulo,
        estado: true
      },
      create: {
        codigoProgramaCnof: panaderia.codigoProgramaCnof,
        numeroModulo: config.numeroModulo,
        nombreModulo: config.nombreModulo
      }
    });

    for (const unidad of config.unidades) {
      await prisma.planEstudioModuloUnidad.upsert({
        where: {
          planEstudioModuloId_orden: {
            planEstudioModuloId: modulo.id,
            orden: unidad.orden
          }
        },
        update: {
          unidadCompetencia: unidad.unidadCompetencia,
          unidadDidactica: unidad.unidadDidactica,
          creditos: unidad.creditos,
          horas: unidad.horas,
          capacidades: unidad.capacidades,
          estado: true
        },
        create: {
          ...unidad,
          planEstudioModuloId: modulo.id
        }
      });
    }
  }
}

async function ensureCatalogoPlanes() {
  await prisma.nivelFormacion.upsert({
    where: { id: 1 },
    update: { nombre: "Auxiliar Tecnico" },
    create: { id: 1, nombre: "Auxiliar Tecnico" }
  });
  await prisma.nivelFormacion.upsert({
    where: { id: 2 },
    update: { nombre: "Tecnico" },
    create: { id: 2, nombre: "Tecnico" }
  });

  let planes = await prisma.planEstudio.findMany({
    where: { estado: true },
    orderBy: [{ nivelFormacionId: "asc" }, { codigoProgramaCnof: "asc" }]
  });
  if (planes.length >= 4) {
    await ensureModulosPlanEstudio();
    return planes;
  }

  await prisma.cnofTablaCompleta.upsert({
    where: {
      codigoSector_codigoFamilia_division: {
        codigoSector: "C",
        codigoFamilia: "06",
        division: "10"
      }
    },
    update: {
      sectorNombre: "Industrias manufactureras",
      familiaProductiva: "Industria alimentaria",
      actividadEconomica: "Elaboracion de productos alimenticios"
    },
    create: {
      codigoSector: "C",
      sectorNombre: "Industrias manufactureras",
      codigoFamilia: "06",
      familiaProductiva: "Industria alimentaria",
      division: "10",
      actividadEconomica: "Elaboracion de productos alimenticios"
    }
  });

  await prisma.cnofTablaCompleta.upsert({
    where: {
      codigoSector_codigoFamilia_division: {
        codigoSector: "J",
        codigoFamilia: "62",
        division: "01"
      }
    },
    update: {
      sectorNombre: "Informacion y comunicaciones",
      familiaProductiva: "Tecnologias de la informacion",
      actividadEconomica: "Actividades de programacion informatica"
    },
    create: {
      codigoSector: "J",
      sectorNombre: "Informacion y comunicaciones",
      codigoFamilia: "62",
      familiaProductiva: "Tecnologias de la informacion",
      division: "01",
      actividadEconomica: "Actividades de programacion informatica"
    }
  });

  const fallbackPlanes = [
    {
      codigoBase: "C0610",
      nivelFormacionId: 1,
      correlativoPrograma: "001",
      nombrePrograma: "Panaderia y pasteleria",
      grupoActividad: "Alimentos"
    },
    {
      codigoBase: "C0610",
      nivelFormacionId: 2,
      correlativoPrograma: "002",
      nombrePrograma: "Panificacion industrial",
      grupoActividad: "Alimentos"
    },
    {
      codigoBase: "J6201",
      nivelFormacionId: 1,
      correlativoPrograma: "001",
      nombrePrograma: "Ofimatica",
      grupoActividad: "Tecnologias de la informacion"
    },
    {
      codigoBase: "J6201",
      nivelFormacionId: 2,
      correlativoPrograma: "002",
      nombrePrograma: "Soporte tecnico",
      grupoActividad: "Tecnologias de la informacion"
    }
  ];

  for (const plan of fallbackPlanes) {
    await prisma.planEstudio.upsert({
      where: {
        codigoBase_nivelFormacionId_correlativoPrograma: {
          codigoBase: plan.codigoBase,
          nivelFormacionId: plan.nivelFormacionId,
          correlativoPrograma: plan.correlativoPrograma
        }
      },
      update: {
        nombrePrograma: plan.nombrePrograma,
        grupoActividad: plan.grupoActividad,
        estado: true
      },
      create: {
        ...plan,
        estado: true
      }
    });
  }

  planes = await prisma.planEstudio.findMany({
    where: { estado: true },
    orderBy: [{ nivelFormacionId: "asc" }, { codigoProgramaCnof: "asc" }]
  });

  if (planes.length === 0) {
    throw new Error("No hay planes de estudio disponibles para crear datos iniciales.");
  }

  await ensureModulosPlanEstudio();
  return planes;
}

async function createCicloConAperturas(cetproId: string, nombre: string, codigosPrograma: string[]) {
  const ciclo = await prisma.cicloAcademico.create({
    data: {
      cetproId,
      nombre,
      fechaInicio: new Date("2026-03-01T00:00:00.000Z"),
      fechaFin: new Date("2026-06-30T00:00:00.000Z")
    }
  });

  const codigosUnicos = [...new Set(codigosPrograma)];
  await prisma.cicloProgramaEstudio.createMany({
    data: codigosUnicos.map((codigoProgramaCnof) => ({
      cicloAcademicoId: ciclo.id,
      codigoProgramaCnof
    })),
    skipDuplicates: true
  });

  const aperturas = await prisma.cicloProgramaEstudio.findMany({
    where: { cicloAcademicoId: ciclo.id },
    include: { planEstudio: true }
  });

  await prisma.cicloProgramaGrupo.createMany({
    data: aperturas.map((apertura) => ({
      cicloProgramaEstudioId: apertura.id,
      numeroGrupo: 1,
      numeroModulo: 1
    })),
    skipDuplicates: true
  });

  return {
    ciclo,
    aperturasPorCodigo: new Map(aperturas.map((apertura) => [apertura.codigoProgramaCnof, apertura]))
  };
}

async function main() {
  await prisma.auditoria.deleteMany();
  await prisma.documentoAcademico.deleteMany();
  await prisma.estudiante.deleteMany();
  await prisma.cicloProgramaEstudio.deleteMany();
  await prisma.cicloAcademico.deleteMany();
  await prisma.usuario.deleteMany();
  await prisma.periodoAcademico.deleteMany();
  await prisma.cetpro.deleteMany();
  await prisma.ugel.deleteMany();

  const planes = await ensureCatalogoPlanes();
  const planA1 = planes[0];
  const planA2 = planes[1] ?? planes[0];
  const planB1 = planes[2] ?? planes[0];
  const planB2 = planes[3] ?? planes[1] ?? planes[0];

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

  const [cicloA, cicloB] = await Promise.all([
    createCicloConAperturas(cetproA.id, "Ciclo 2026-I", [planA1.codigoProgramaCnof, planA2.codigoProgramaCnof]),
    createCicloConAperturas(cetproB.id, "Ciclo 2026-I", [planB1.codigoProgramaCnof, planB2.codigoProgramaCnof])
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
  const docentePassword = await password("Profesor123!");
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
        dni: "70000006",
        nombres: "Profesor",
        apellidos: "Demo",
        correo: "profesor@cetpro.edu.pe",
        celular: "999555666",
        passwordHash: docentePassword,
        rol: Rol.DOCENTE
      },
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

  const aperturaA1 = cicloA.aperturasPorCodigo.get(planA1.codigoProgramaCnof);
  const aperturaA2 = cicloA.aperturasPorCodigo.get(planA2.codigoProgramaCnof);
  const aperturaB1 = cicloB.aperturasPorCodigo.get(planB1.codigoProgramaCnof);

  const [estudianteA1, estudianteA2, estudianteB1] = await Promise.all([
    prisma.estudiante.create({
      data: {
        cetproId: cetproA.id,
        codigoProgramaCnof: planA1.codigoProgramaCnof,
        cicloProgramaEstudioId: aperturaA1?.id,
        dni: "45678901",
        nombres: "Ana Lucia",
        apellidos: "Garcia Torres",
        fechaNacimiento: new Date("2004-05-12T00:00:00.000Z")
      }
    }),
    prisma.estudiante.create({
      data: {
        cetproId: cetproA.id,
        codigoProgramaCnof: planA2.codigoProgramaCnof,
        cicloProgramaEstudioId: aperturaA2?.id,
        dni: "45678902",
        nombres: "Jorge Luis",
        apellidos: "Mendoza Rojas",
        fechaNacimiento: new Date("2003-10-02T00:00:00.000Z")
      }
    }),
    prisma.estudiante.create({
      data: {
        cetproId: cetproB.id,
        codigoProgramaCnof: planB1.codigoProgramaCnof,
        cicloProgramaEstudioId: aperturaB1?.id,
        dni: "45678903",
        nombres: "Maria Elena",
        apellidos: "Vargas Ccora",
        fechaNacimiento: new Date("2002-01-25T00:00:00.000Z")
      }
    })
  ]);

  const fechaDoc1 = new Date("2026-05-10T00:00:00.000Z");
  const fechaDoc2 = new Date("2026-05-12T00:00:00.000Z");
  const fechaDoc3 = new Date("2026-05-18T00:00:00.000Z");
  const fechaDoc4 = new Date("2026-05-20T00:00:00.000Z");

  await prisma.documentoAcademico.createMany({
    data: [
      {
        estudianteId: estudianteA1.id,
        cetproId: cetproA.id,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.CERTIFICADO,
        numeroDocumento: formatDocumentoModular({
          correlativo: 1,
          codigoPrograma: planA1.codigoProgramaCnof,
          modulo: "M1",
          dni: estudianteA1.dni,
          fechaEmision: fechaDoc1
        }),
        nombrePrograma: planA1.nombrePrograma,
        modulo: "M1",
        fechaEmision: fechaDoc1,
        estado: EstadoDocumento.VALIDADO
      },
      {
        estudianteId: estudianteA1.id,
        cetproId: cetproA.id,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.TITULO_AUXILIAR_TECNICO,
        numeroDocumento: formatDocumentoModular({
          correlativo: 2,
          codigoPrograma: planA1.codigoProgramaCnof,
          modulo: "M1",
          dni: estudianteA1.dni,
          fechaEmision: fechaDoc2
        }),
        nombrePrograma: planA1.nombrePrograma,
        modulo: "M1",
        fechaEmision: fechaDoc2,
        estado: EstadoDocumento.VALIDADO
      },
      {
        estudianteId: estudianteA2.id,
        cetproId: cetproA.id,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.CERTIFICADO,
        numeroDocumento: formatDocumentoModular({
          correlativo: 3,
          codigoPrograma: planA2.codigoProgramaCnof,
          modulo: "M1",
          dni: estudianteA2.dni,
          fechaEmision: fechaDoc3
        }),
        nombrePrograma: planA2.nombrePrograma,
        modulo: "M1",
        fechaEmision: fechaDoc3,
        estado: EstadoDocumento.BORRADOR,
        observacion: "Pendiente de validacion interna"
      },
      {
        estudianteId: estudianteB1.id,
        cetproId: cetproB.id,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.TITULO_TECNICO,
        numeroDocumento: formatDocumentoModular({
          correlativo: 1,
          codigoPrograma: planB1.codigoProgramaCnof,
          modulo: "M1",
          dni: estudianteB1.dni,
          fechaEmision: fechaDoc4
        }),
        nombrePrograma: planB1.nombrePrograma,
        modulo: "M1",
        fechaEmision: fechaDoc4,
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
  console.log("profesor@cetpro.edu.pe / Profesor123!");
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
