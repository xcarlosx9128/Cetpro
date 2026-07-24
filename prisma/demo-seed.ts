import { loadEnvConfig } from "@next/env";
import { EstadoDocumento, PrismaClient, Rol, TipoDocumento } from "@prisma/client";
import bcrypt from "bcrypt";

import { formatDocumentoModular } from "../src/lib/documentos";
import { panaderiaModulo1, panaderiaModulo1Unidades, panaderiaModulo2, panaderiaModulo2Unidades } from "./panaderia-modulo";

loadEnvConfig(process.cwd());

const prisma = new PrismaClient();

const publicBaseUrl = (
  process.env.APP_PUBLIC_URL ||
  process.env.NEXTAUTH_URL ||
  "http://localhost:3000"
).replace(/\/$/, "");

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

const periodos = [
  {
    nombre: "Periodo 2025-II",
    fechaInicio: new Date("2025-08-01T00:00:00.000Z"),
    fechaFin: new Date("2025-12-20T00:00:00.000Z"),
    diasRegistroCertificaciones: 30
  },
  {
    nombre: "Periodo 2026-I",
    fechaInicio: new Date("2026-03-01T00:00:00.000Z"),
    fechaFin: new Date("2026-06-20T00:00:00.000Z"),
    diasRegistroCertificaciones: 45
  },
  {
    nombre: "Periodo 2026-II",
    fechaInicio: new Date("2026-08-01T00:00:00.000Z"),
    fechaFin: new Date("2026-12-15T00:00:00.000Z"),
    diasRegistroCertificaciones: 30
  }
];

const ugeles = [
  {
    nombre: "UGEL Huamanga",
    provincia: "Huamanga",
    especialista: {
      dni: "70000004",
      nombres: "Elena",
      apellidos: "Flores Medina",
      correo: "especialista.ugel@ugel.gob.pe",
      celular: "988110001"
    },
    cetpros: [
      {
        codigoModular: "CET-0001",
        nombre: "CETPRO Virgen del Carmen",
        direccion: "Av. Los Artesanos 125",
        distrito: "Ayacucho",
        provincia: "Huamanga",
        director: {
          dni: "70000002",
          nombres: "Rosa",
          apellidos: "Quispe Ramos",
          correo: "director.carmen@cetpro.edu.pe",
          celular: "999111222"
        },
        programas: [
          ["Computacion e Informatica", "Auxiliar Tecnico"],
          ["Confeccion Textil", "Tecnico"],
          ["Asistencia en Cocina", "Auxiliar Tecnico"],
          ["Cosmetologia", "Auxiliar Tecnico"]
        ],
        estudiantes: [
          ["45678901", "Ana Lucia", "Garcia Torres", "2004-05-12", 0],
          ["45678902", "Jorge Luis", "Mendoza Rojas", "2003-10-02", 1],
          ["45678904", "Fiorella", "Quispe Huaman", "2005-02-18", 3],
          ["45678905", "Luis Alberto", "Condori Salazar", "2002-09-22", 2],
          ["45678906", "Daniela", "Paredes Ccora", "2004-12-11", 0],
          ["45679999", "Camila", "Soto Palomino", "2001-07-03", 1]
        ]
      },
      {
        codigoModular: "CET-0002",
        nombre: "CETPRO San Jose Obrero",
        direccion: "Jr. Educacion 450",
        distrito: "San Juan Bautista",
        provincia: "Huamanga",
        director: {
          dni: "70000003",
          nombres: "Miguel",
          apellidos: "Huaman Soto",
          correo: "director.sanjose@cetpro.edu.pe",
          celular: "999333444"
        },
        programas: [
          ["Panaderia y Pasteleria", "Auxiliar Tecnico"],
          ["Electricidad", "Tecnico"],
          ["Carpinteria", "Auxiliar Tecnico"],
          ["Soporte Tecnico", "Tecnico"]
        ],
        estudiantes: [
          ["45678903", "Maria Elena", "Vargas Ccora", "2002-01-25", 0],
          ["45678908", "Rosa Milagros", "Huaman Alarcon", "2004-03-14", 1],
          ["45678909", "Pedro Antonio", "Lopez Yupanqui", "2003-08-09", 2],
          ["45678910", "Karla Patricia", "Rojas Palomino", "2005-11-19", 3],
          ["45679999", "Camila", "Soto Palomino", "2001-07-03", 3],
          ["45678911", "Hector Raul", "Cabrera Medina", "2002-06-30", 0]
        ]
      }
    ]
  },
  {
    nombre: "UGEL Huanta",
    provincia: "Huanta",
    especialista: {
      dni: "70000006",
      nombres: "Maribel",
      apellidos: "Tineo Chavez",
      correo: "especialista.huanta@ugel.gob.pe",
      celular: "988220002"
    },
    cetpros: [
      {
        codigoModular: "CET-0003",
        nombre: "CETPRO Heroes de Huanta",
        direccion: "Av. Mariscal Castilla 210",
        distrito: "Huanta",
        provincia: "Huanta",
        director: {
          dni: "70000007",
          nombres: "Sergio",
          apellidos: "Arango Palomino",
          correo: "director.huanta@cetpro.edu.pe",
          celular: "999444555"
        },
        programas: [
          ["Mecanica Automotriz", "Tecnico"],
          ["Produccion Agropecuaria", "Auxiliar Tecnico"],
          ["Atencion de Cafeteria", "Auxiliar Tecnico"],
          ["Ofimatica", "Auxiliar Tecnico"]
        ],
        estudiantes: [
          ["45678912", "Milagros", "Ticllas Huaman", "2004-01-16", 0],
          ["45678913", "Alonso", "Perez Najarro", "2002-04-08", 1],
          ["45678914", "Ruth", "Ccahuana Soto", "2005-07-27", 2],
          ["45678915", "Joel", "Mamani Pariona", "2003-05-01", 3],
          ["45678916", "Yessenia", "Vasquez Leon", "2004-09-06", 0],
          ["45678917", "Cristian", "Arias De la Cruz", "2001-12-28", 1]
        ]
      },
      {
        codigoModular: "CET-0004",
        nombre: "CETPRO Maria Auxiliadora",
        direccion: "Jr. Los Eucaliptos 315",
        distrito: "Luricocha",
        provincia: "Huanta",
        director: {
          dni: "70000008",
          nombres: "Nancy",
          apellidos: "Ortega Ramos",
          correo: "director.auxiliadora@cetpro.edu.pe",
          celular: "999555666"
        },
        programas: [
          ["Corte y Ensamblaje", "Tecnico"],
          ["Administracion Comercial", "Tecnico"],
          ["Peluqueria", "Auxiliar Tecnico"],
          ["Manualidades Productivas", "Auxiliar Tecnico"]
        ],
        estudiantes: [
          ["45678918", "Luz Marina", "Paucar Huayta", "2002-02-24", 0],
          ["45678919", "Edwin", "Escalante Tello", "2004-10-17", 1],
          ["45678920", "Noelia", "Gomez Quispe", "2005-04-23", 2],
          ["45678921", "Rafael", "Meza Cardenas", "2001-11-02", 3],
          ["45678922", "Brenda", "Chavez Oriundo", "2003-03-31", 0],
          ["45678923", "Cesar", "Valencia Rojas", "2004-08-13", 1]
        ]
      }
    ]
  },
  {
    nombre: "UGEL La Mar",
    provincia: "La Mar",
    especialista: {
      dni: "70000009",
      nombres: "Tomas",
      apellidos: "De la Cruz Cardenas",
      correo: "especialista.lamar@ugel.gob.pe",
      celular: "988330003"
    },
    cetpros: [
      {
        codigoModular: "CET-0005",
        nombre: "CETPRO San Miguel Arcangel",
        direccion: "Av. Principal 901",
        distrito: "San Miguel",
        provincia: "La Mar",
        director: {
          dni: "70000010",
          nombres: "Julia",
          apellidos: "Retamozo Flores",
          correo: "director.sanmiguel@cetpro.edu.pe",
          celular: "999666777"
        },
        programas: [
          ["Soldadura", "Tecnico"],
          ["Instalaciones Sanitarias", "Auxiliar Tecnico"],
          ["Textileria Andina", "Auxiliar Tecnico"],
          ["Operacion de Maquinaria", "Tecnico"]
        ],
        estudiantes: [
          ["45678924", "Marco Antonio", "Sulca Huaman", "2003-06-05", 0],
          ["45678925", "Paola", "Prado Ramos", "2004-12-20", 1],
          ["45678926", "Nicolas", "Orccottoma Perez", "2002-01-11", 2],
          ["45678927", "Carmen Rosa", "Linares Soto", "2005-09-29", 3],
          ["45678928", "Ivan", "Rojas Huayllani", "2001-05-07", 0],
          ["45678929", "Teresa", "Huamani Garay", "2003-02-15", 1]
        ]
      },
      {
        codigoModular: "CET-0006",
        nombre: "CETPRO Valle del Rio Apurimac",
        direccion: "Carretera Marginal km 18",
        distrito: "Ayna",
        provincia: "La Mar",
        director: {
          dni: "70000011",
          nombres: "Victor",
          apellidos: "Sanchez Quica",
          correo: "director.vraem@cetpro.edu.pe",
          celular: "999777888"
        },
        programas: [
          ["Agroindustria", "Tecnico"],
          ["Reparacion de Celulares", "Auxiliar Tecnico"],
          ["Crianza de Animales Menores", "Auxiliar Tecnico"],
          ["Marketing Digital", "Tecnico"]
        ],
        estudiantes: [
          ["45678930", "Roxana", "Quica Curi", "2004-04-30", 0],
          ["45678931", "Jhonatan", "Morales Palomino", "2002-10-12", 1],
          ["45678932", "Evelyn", "Cisneros Tineo", "2003-09-17", 2],
          ["45678933", "Ronald", "Aguirre Ramos", "2001-08-21", 3],
          ["45678934", "Maritza", "Rivera Chavez", "2005-01-04", 0],
          ["45678935", "Alex", "Mendoza Sulca", "2002-07-26", 1]
        ]
      }
    ]
  }
];

async function ensureUgel(nombre: string, provincia: string) {
  const existing = await prisma.ugel.findFirst({ where: { nombre, provincia } });
  if (existing) {
    return prisma.ugel.update({
      where: { id: existing.id },
      data: { nombre, provincia, estado: true }
    });
  }

  return prisma.ugel.create({
    data: { nombre, provincia, estado: true }
  });
}

async function ensurePeriodo(data: (typeof periodos)[number]) {
  const existing = await prisma.periodoAcademico.findFirst({ where: { nombre: data.nombre } });
  if (existing) {
    return prisma.periodoAcademico.update({
      where: { id: existing.id },
      data: { ...data, estado: true }
    });
  }

  return prisma.periodoAcademico.create({
    data: { ...data, estado: true }
  });
}

async function ensureUsuario(data: {
  cetproId?: string;
  ugelId?: string;
  dni: string;
  nombres: string;
  apellidos: string;
  correo: string;
  celular?: string;
  passwordHash: string;
  rol: Rol;
}) {
  return prisma.usuario.upsert({
    where: { correo: data.correo },
    update: { ...data, estado: true },
    create: { ...data, estado: true }
  });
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

  const actividades = [
    {
      codigoSector: "C",
      sectorNombre: "Industrias manufactureras",
      codigoFamilia: "06",
      familiaProductiva: "Industria alimentaria",
      division: "10",
      actividadEconomica: "Elaboracion de productos alimenticios"
    },
    {
      codigoSector: "J",
      sectorNombre: "Informacion y comunicaciones",
      codigoFamilia: "62",
      familiaProductiva: "Tecnologias de la informacion",
      division: "01",
      actividadEconomica: "Actividades de programacion informatica"
    }
  ];

  for (const actividad of actividades) {
    await prisma.cnofTablaCompleta.upsert({
      where: {
        codigoSector_codigoFamilia_division: {
          codigoSector: actividad.codigoSector,
          codigoFamilia: actividad.codigoFamilia,
          division: actividad.division
        }
      },
      update: actividad,
      create: actividad
    });
  }

  const fallbackPlanes = [
    ["C0610", 1, "001", "Panaderia y pasteleria", "Alimentos"],
    ["C0610", 2, "002", "Panificacion industrial", "Alimentos"],
    ["J6201", 1, "001", "Ofimatica", "Tecnologias de la informacion"],
    ["J6201", 2, "002", "Soporte tecnico", "Tecnologias de la informacion"]
  ] as const;

  for (const [codigoBase, nivelFormacionId, correlativoPrograma, nombrePrograma, grupoActividad] of fallbackPlanes) {
    await prisma.planEstudio.upsert({
      where: {
        codigoBase_nivelFormacionId_correlativoPrograma: {
          codigoBase,
          nivelFormacionId,
          correlativoPrograma
        }
      },
      update: {
        nombrePrograma,
        grupoActividad,
        estado: true
      },
      create: {
        codigoBase,
        nivelFormacionId,
        correlativoPrograma,
        nombrePrograma,
        grupoActividad,
        estado: true
      }
    });
  }

  planes = await prisma.planEstudio.findMany({
    where: { estado: true },
    orderBy: [{ nivelFormacionId: "asc" }, { codigoProgramaCnof: "asc" }]
  });

  if (planes.length === 0) {
    throw new Error("No hay planes de estudio disponibles para crear datos demo.");
  }

  await ensureModulosPlanEstudio();
  return planes;
}

function nivelIdFromText(nivel: string) {
  return nivel.toLowerCase().includes("auxiliar") ? 1 : 2;
}

function tokenFor(codigoModular: string, dni: string) {
  return `demo-${codigoModular.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${dni}`;
}

function dateFromDay(day: number) {
  return new Date(`2026-06-${String(day).padStart(2, "0")}T00:00:00.000Z`);
}

function documentStatus(index: number) {
  const statuses = [
    EstadoDocumento.VALIDADO,
    EstadoDocumento.VALIDADO,
    EstadoDocumento.BORRADOR,
    EstadoDocumento.OBSERVADO,
    EstadoDocumento.VALIDADO,
    EstadoDocumento.ANULADO
  ];

  return statuses[index % statuses.length];
}

function observacionFor(estado: EstadoDocumento) {
  if (estado === EstadoDocumento.OBSERVADO) {
    return "Falta subsanar la denominacion del programa antes de validar.";
  }

  if (estado === EstadoDocumento.ANULADO) {
    return "Documento anulado por registro duplicado en fase de control.";
  }

  if (estado === EstadoDocumento.BORRADOR) {
    return "Pendiente de revision por la direccion del CETPRO.";
  }

  return null;
}

async function main() {
  const adminPassword = await password("Admin123!");
  const directorPassword = await password("Director123!");
  const ugelPassword = await password("Ugel123!");
  const drelPassword = await password("Drel123!");

  const admin = await ensureUsuario({
    dni: "70000001",
    nombres: "Administrador",
    apellidos: "Regional",
    correo: "admin@drel.gob.pe",
    celular: "988000001",
    passwordHash: adminPassword,
    rol: Rol.ADMINISTRADOR
  });

  await ensureUsuario({
    dni: "70000005",
    nombres: "Carlos",
    apellidos: "Paredes Vega",
    correo: "especialista.drel@drel.gob.pe",
    celular: "988000005",
    passwordHash: drelPassword,
    rol: Rol.ESPECIALISTA_DREL
  });

  const periodoByName = new Map<string, Awaited<ReturnType<typeof ensurePeriodo>>>();
  for (const periodo of periodos) {
    const record = await ensurePeriodo(periodo);
    periodoByName.set(record.nombre, record);
  }

  const periodoActivo = periodoByName.get("Periodo 2026-I");
  const periodoHistorico = periodoByName.get("Periodo 2025-II");
  if (!periodoActivo || !periodoHistorico) {
    throw new Error("No se pudieron preparar los periodos demo.");
  }

  const catalogoPlanes = await ensureCatalogoPlanes();
  const planesPorNivel = new Map<number, typeof catalogoPlanes>();
  for (const plan of catalogoPlanes) {
    const planesNivel = planesPorNivel.get(plan.nivelFormacionId) ?? [];
    planesNivel.push(plan);
    planesPorNivel.set(plan.nivelFormacionId, planesNivel);
  }

  const directorByCetpro = new Map<string, Awaited<ReturnType<typeof ensureUsuario>>>();
  const studentsForAudit: Array<{ estudianteId: string; cetproId: string; directorId: string }> = [];
  let globalStudentIndex = 0;
  let planCursor = 0;

  for (const ugelSeed of ugeles) {
    const ugel = await ensureUgel(ugelSeed.nombre, ugelSeed.provincia);
    await ensureUsuario({
      ...ugelSeed.especialista,
      ugelId: ugel.id,
      passwordHash: ugelPassword,
      rol: Rol.ESPECIALISTA_UGEL
    });

    for (const cetproSeed of ugelSeed.cetpros) {
      const cetpro = await prisma.cetpro.upsert({
        where: { codigoModular: cetproSeed.codigoModular },
        update: {
          ugelId: ugel.id,
          nombre: cetproSeed.nombre,
          direccion: cetproSeed.direccion,
          distrito: cetproSeed.distrito,
          provincia: cetproSeed.provincia,
          estado: true
        },
        create: {
          ugelId: ugel.id,
          codigoModular: cetproSeed.codigoModular,
          nombre: cetproSeed.nombre,
          direccion: cetproSeed.direccion,
          distrito: cetproSeed.distrito,
          provincia: cetproSeed.provincia,
          estado: true
        }
      });

      const director = await ensureUsuario({
        ...cetproSeed.director,
        cetproId: cetpro.id,
        passwordHash: directorPassword,
        rol: Rol.DIRECTOR
      });
      directorByCetpro.set(cetpro.id, director);

      const programas = cetproSeed.programas.map(([, nivel]) => {
        const nivelFormacionId = nivelIdFromText(String(nivel));
        const planesNivel = planesPorNivel.get(nivelFormacionId) ?? catalogoPlanes;
        const programa = planesNivel[planCursor % planesNivel.length] ?? catalogoPlanes[planCursor % catalogoPlanes.length];
        planCursor += 1;
        return programa;
      });

      const ciclo = await prisma.cicloAcademico.upsert({
        where: { cetproId_nombre: { cetproId: cetpro.id, nombre: "Ciclo 2026-I" } },
        update: {
          fechaInicio: new Date("2026-03-01T00:00:00.000Z"),
          fechaFin: new Date("2026-06-30T00:00:00.000Z"),
          estado: true
        },
        create: {
          cetproId: cetpro.id,
          nombre: "Ciclo 2026-I",
          fechaInicio: new Date("2026-03-01T00:00:00.000Z"),
          fechaFin: new Date("2026-06-30T00:00:00.000Z"),
          estado: true
        }
      });

      const codigosPrograma = [...new Set(programas.map((programa) => programa.codigoProgramaCnof))];
      await prisma.cicloProgramaEstudio.createMany({
        data: codigosPrograma.map((codigoProgramaCnof) => ({
          cicloAcademicoId: ciclo.id,
          codigoProgramaCnof,
          estado: true
        })),
        skipDuplicates: true
      });

      const aperturas = await prisma.cicloProgramaEstudio.findMany({
        where: { cicloAcademicoId: ciclo.id },
        select: { id: true, codigoProgramaCnof: true }
      });
      await prisma.cicloProgramaGrupo.createMany({
        data: aperturas.map((apertura) => ({
          cicloProgramaEstudioId: apertura.id,
          numeroGrupo: 1,
          numeroModulo: 1
        })),
        skipDuplicates: true
      });
      const aperturaByCodigo = new Map(aperturas.map((apertura) => [apertura.codigoProgramaCnof, apertura]));

      for (const [dni, nombres, apellidos, fechaNacimiento, programaIndex] of cetproSeed.estudiantes) {
        const programa = programas[Number(programaIndex)];
        const apertura = aperturaByCodigo.get(programa.codigoProgramaCnof);
        const publicToken = tokenFor(cetproSeed.codigoModular, String(dni));
        const estudiante = await prisma.estudiante.upsert({
          where: { cetproId_dni: { cetproId: cetpro.id, dni: String(dni) } },
          update: {
            codigoProgramaCnof: programa.codigoProgramaCnof,
            cicloProgramaEstudioId: apertura?.id,
            nombres: String(nombres),
            apellidos: String(apellidos),
            fechaNacimiento: new Date(`${fechaNacimiento}T00:00:00.000Z`),
            publicToken,
            estado: true
          },
          create: {
            cetproId: cetpro.id,
            codigoProgramaCnof: programa.codigoProgramaCnof,
            cicloProgramaEstudioId: apertura?.id,
            dni: String(dni),
            nombres: String(nombres),
            apellidos: String(apellidos),
            fechaNacimiento: new Date(`${fechaNacimiento}T00:00:00.000Z`),
            publicToken,
            estado: true
          }
        });

        studentsForAudit.push({ estudianteId: estudiante.id, cetproId: cetpro.id, directorId: director.id });

        const status = documentStatus(globalStudentIndex);
        const certDate = dateFromDay((globalStudentIndex % 20) + 1);
        const certNumber = formatDocumentoModular({
          correlativo: globalStudentIndex + 1,
          codigoPrograma: programa.codigoProgramaCnof,
          modulo: "M1",
          dni: String(dni),
          fechaEmision: certDate
        });
        await prisma.documentoAcademico.upsert({
          where: { cetproId_numeroDocumento: { cetproId: cetpro.id, numeroDocumento: certNumber } },
          update: {
            estudianteId: estudiante.id,
            periodoAcademicoId: periodoActivo.id,
            tipo: TipoDocumento.CERTIFICADO,
            nombrePrograma: programa.nombrePrograma,
            modulo: "M1",
            fechaEmision: certDate,
            archivoUrl: status === EstadoDocumento.VALIDADO ? `${publicBaseUrl}/demo/documentos/${certNumber}.pdf` : null,
            qrUrl: `${publicBaseUrl}/verificar/${estudiante.publicToken}`,
            estado: status,
            observacion: observacionFor(status)
          },
          create: {
            estudianteId: estudiante.id,
            cetproId: cetpro.id,
            periodoAcademicoId: periodoActivo.id,
            tipo: TipoDocumento.CERTIFICADO,
            numeroDocumento: certNumber,
            nombrePrograma: programa.nombrePrograma,
            modulo: "M1",
            fechaEmision: certDate,
            archivoUrl: status === EstadoDocumento.VALIDADO ? `${publicBaseUrl}/demo/documentos/${certNumber}.pdf` : null,
            qrUrl: `${publicBaseUrl}/verificar/${estudiante.publicToken}`,
            estado: status,
            observacion: observacionFor(status)
          }
        });

        if (globalStudentIndex % 3 === 0) {
          const titleDate = dateFromDay((globalStudentIndex % 18) + 3);
          const titleNumber = formatDocumentoModular({
            correlativo: globalStudentIndex + 1,
            codigoPrograma: programa.codigoProgramaCnof,
            modulo: "M2",
            dni: String(dni),
            fechaEmision: titleDate
          });
          await prisma.documentoAcademico.upsert({
            where: { cetproId_numeroDocumento: { cetproId: cetpro.id, numeroDocumento: titleNumber } },
            update: {
              estudianteId: estudiante.id,
              periodoAcademicoId: periodoActivo.id,
              tipo: TipoDocumento.TITULO_TECNICO,
              nombrePrograma: programa.nombrePrograma,
              modulo: "M2",
              fechaEmision: titleDate,
              archivoUrl: `${publicBaseUrl}/demo/documentos/${titleNumber}.pdf`,
              qrUrl: `${publicBaseUrl}/verificar/${estudiante.publicToken}`,
              estado: EstadoDocumento.VALIDADO,
              observacion: null
            },
            create: {
              estudianteId: estudiante.id,
              cetproId: cetpro.id,
              periodoAcademicoId: periodoActivo.id,
              tipo: TipoDocumento.TITULO_TECNICO,
              numeroDocumento: titleNumber,
              nombrePrograma: programa.nombrePrograma,
              modulo: "M2",
              fechaEmision: titleDate,
              archivoUrl: `${publicBaseUrl}/demo/documentos/${titleNumber}.pdf`,
              qrUrl: `${publicBaseUrl}/verificar/${estudiante.publicToken}`,
              estado: EstadoDocumento.VALIDADO,
              observacion: null
            }
          });
        }

        if (globalStudentIndex % 5 === 1) {
          const oldDate = new Date("2025-12-28T00:00:00.000Z");
          const oldNumber = formatDocumentoModular({
            correlativo: globalStudentIndex + 1,
            codigoPrograma: programa.codigoProgramaCnof,
            modulo: "M1",
            dni: String(dni),
            fechaEmision: oldDate
          });
          await prisma.documentoAcademico.upsert({
            where: { cetproId_numeroDocumento: { cetproId: cetpro.id, numeroDocumento: oldNumber } },
            update: {
              estudianteId: estudiante.id,
              periodoAcademicoId: periodoHistorico.id,
              tipo: TipoDocumento.TITULO_AUXILIAR_TECNICO,
              nombrePrograma: programa.nombrePrograma,
              modulo: "M1",
              fechaEmision: oldDate,
              archivoUrl: `${publicBaseUrl}/demo/documentos/${oldNumber}.pdf`,
              qrUrl: `${publicBaseUrl}/verificar/${estudiante.publicToken}`,
              estado: EstadoDocumento.VALIDADO,
              observacion: null
            },
            create: {
              estudianteId: estudiante.id,
              cetproId: cetpro.id,
              periodoAcademicoId: periodoHistorico.id,
              tipo: TipoDocumento.TITULO_AUXILIAR_TECNICO,
              numeroDocumento: oldNumber,
              nombrePrograma: programa.nombrePrograma,
              modulo: "M1",
              fechaEmision: oldDate,
              archivoUrl: `${publicBaseUrl}/demo/documentos/${oldNumber}.pdf`,
              qrUrl: `${publicBaseUrl}/verificar/${estudiante.publicToken}`,
              estado: EstadoDocumento.VALIDADO,
              observacion: null
            }
          });
        }

        globalStudentIndex += 1;
      }
    }
  }

  await prisma.auditoria.deleteMany({
    where: { accion: { startsWith: "DEMO_" } }
  });

  const documentos = await prisma.documentoAcademico.findMany({
    orderBy: { numeroDocumento: "asc" },
    take: 8
  });

  await prisma.auditoria.createMany({
    data: documentos.map((documento, index) => {
      const director = directorByCetpro.get(documento.cetproId);
      return {
        usuarioId: director?.id ?? admin.id,
        accion: documento.estado === EstadoDocumento.VALIDADO
          ? "DEMO_VALIDAR"
          : documento.estado === EstadoDocumento.OBSERVADO
            ? "DEMO_OBSERVAR"
            : documento.estado === EstadoDocumento.ANULADO
              ? "DEMO_ANULAR"
              : "DEMO_REGISTRAR",
        tablaAfectada: "DocumentoAcademico",
        registroId: documento.id,
        detalle: JSON.stringify({
          numeroDocumento: documento.numeroDocumento,
          estado: documento.estado,
          presentacion: true,
          paso: index + 1
        })
      };
    })
  });

  await prisma.auditoria.create({
    data: {
      usuarioId: admin.id,
      accion: "DEMO_CARGA_DATOS",
      tablaAfectada: "Sistema",
      registroId: "demo-seed",
      detalle: JSON.stringify({
        publicBaseUrl,
        estudiantes: studentsForAudit.length,
        nota: "Carga idempotente de datos para simulacion y presentacion"
      })
    }
  });

  const [ugelCount, cetproCount, userCount, periodoCount, programaCount, estudianteCount, documentoCount] = await Promise.all([
    prisma.ugel.count(),
    prisma.cetpro.count(),
    prisma.usuario.count(),
    prisma.periodoAcademico.count(),
    prisma.planEstudio.count(),
    prisma.estudiante.count(),
    prisma.documentoAcademico.count()
  ]);

  const porEstado = await prisma.documentoAcademico.groupBy({
    by: ["estado"],
    _count: { estado: true },
    orderBy: { estado: "asc" }
  });

  console.log("Datos demo cargados.");
  console.log(`URL publica: ${publicBaseUrl}`);
  console.log(
    JSON.stringify(
      {
        ugeles: ugelCount,
        cetpros: cetproCount,
        usuarios: userCount,
        periodos: periodoCount,
        programas: programaCount,
        estudiantes: estudianteCount,
        documentos: documentoCount,
        documentosPorEstado: Object.fromEntries(porEstado.map((item) => [item.estado, item._count.estado]))
      },
      null,
      2
    )
  );
  console.log("Credenciales demo:");
  console.log("admin@drel.gob.pe / Admin123!");
  console.log("director.carmen@cetpro.edu.pe / Director123!");
  console.log("director.sanjose@cetpro.edu.pe / Director123!");
  console.log("director.huanta@cetpro.edu.pe / Director123!");
  console.log("especialista.ugel@ugel.gob.pe / Ugel123!");
  console.log("especialista.drel@drel.gob.pe / Drel123!");
  console.log("DNI para busqueda publica:");
  console.log("45678901, 45678903, 45679999");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
