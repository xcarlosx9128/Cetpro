import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";

import { CertificationOverview } from "@/components/certification-overview";
import { DashboardCards } from "@/components/dashboard-cards";
import { PageHeader } from "@/components/page-header";
import { getCetproCertificationRows } from "@/lib/certification-summary";
import { formatDate } from "@/lib/format";
import { certificationWindow, isCertificationWindowActive } from "@/lib/periodos";
import { prisma } from "@/lib/prisma";
import { getDashboardStats } from "@/lib/stats";
import { requireUser } from "@/lib/session";

export default async function UgelDashboardPage() {
  const user = await requireUser([Rol.ESPECIALISTA_UGEL]);
  const cetproWhere = { ugelId: user.ugelId ?? "__sin_acceso__" };
  const [stats, certificationRows, periodos, cetpros] = await Promise.all([
    getDashboardStats(user),
    getCetproCertificationRows(cetproWhere),
    prisma.periodoAcademico.findMany({
      where: { estado: true },
      orderBy: { fechaFin: "desc" }
    }),
    prisma.cetpro.findMany({
      where: { ...cetproWhere, estado: true },
      orderBy: { nombre: "asc" }
    })
  ]);

  const periodosActivos = periodos.filter(isCertificationWindowActive);
  const periodoIds = periodosActivos.map((periodo) => periodo.id);
  const periodoWhere = periodoIds.length
    ? { periodoAcademicoId: { in: periodoIds } }
    : { periodoAcademicoId: "__sin_periodo_activo__" };

  const avanceCetpro = await Promise.all(
    cetpros.map(async (cetpro) => {
      const [certificados, titulos, validados, pendientes] = await Promise.all([
        prisma.documentoAcademico.count({
          where: { cetproId: cetpro.id, tipo: TipoDocumento.CERTIFICADO, ...periodoWhere }
        }),
        prisma.documentoAcademico.count({
          where: {
            cetproId: cetpro.id,
            tipo: { in: [TipoDocumento.TITULO_AUXILIAR_TECNICO, TipoDocumento.TITULO_TECNICO] },
            ...periodoWhere
          }
        }),
        prisma.documentoAcademico.count({
          where: { cetproId: cetpro.id, estado: EstadoDocumento.VALIDADO, ...periodoWhere }
        }),
        prisma.documentoAcademico.count({
          where: {
            cetproId: cetpro.id,
            estado: { in: [EstadoDocumento.BORRADOR, EstadoDocumento.OBSERVADO] },
            ...periodoWhere
          }
        })
      ]);
      const total = certificados + titulos;
      const avanceValidacion = total ? Math.round((validados / total) * 100) : 0;

      return {
        cetpro,
        certificados,
        titulos,
        total,
        validados,
        pendientes,
        inicioRegistro: total > 0,
        avanceValidacion
      };
    })
  );

  const cetprosIniciados = avanceCetpro.filter((item) => item.inicioRegistro).length;
  const totalCertificacionesVentana = avanceCetpro.reduce((sum, item) => sum + item.total, 0);

  return (
    <>
      <PageHeader
        title="Dashboard UGEL"
        description="Seguimiento de los CETPRO de la jurisdiccion asignada."
      />
      <DashboardCards stats={stats} />
      <CertificationOverview rows={certificationRows} />
      <section className="mt-5 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink-900">Avance de ingreso por CETPRO</h2>
            <p className="mt-1 text-sm text-ink-500">
              Seguimiento de certificados y titulos registrados durante la ventana activa de ingreso.
            </p>
          </div>
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="rounded-md bg-brand-50 px-3 py-2 text-brand-700">
              <span className="block text-xs font-semibold">CETPRO iniciaron</span>
              <span className="text-lg font-bold">{cetprosIniciados} / {cetpros.length}</span>
            </div>
            <div className="rounded-md bg-ink-50 px-3 py-2 text-ink-700">
              <span className="block text-xs font-semibold">Certificaciones registradas</span>
              <span className="text-lg font-bold">{totalCertificacionesVentana}</span>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-md border border-ink-100 bg-ink-50 p-3 text-sm text-ink-600">
          {periodosActivos.length ? (
            periodosActivos.map((periodo) => {
              const window = certificationWindow(periodo);
              return (
                <p key={periodo.id}>
                  Ventana activa: {periodo.nombre}, del {formatDate(window.inicio)} al {formatDate(window.fin)}.
                </p>
              );
            })
          ) : (
            <p>No hay ventana activa de ingreso de certificaciones en este momento.</p>
          )}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>CETPRO</th>
                <th>Estado de registro</th>
                <th>Certificados</th>
                <th>Titulos</th>
                <th>Total</th>
                <th>Validados</th>
                <th>Pendientes</th>
                <th>Avance validacion</th>
              </tr>
            </thead>
            <tbody>
              {avanceCetpro.map((item) => (
                <tr key={item.cetpro.id}>
                  <td className="font-medium text-ink-900">{item.cetpro.nombre}</td>
                  <td>
                    <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ${item.inicioRegistro ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-amber-200"}`}>
                      {item.inicioRegistro ? "Inicio registro" : "Sin iniciar"}
                    </span>
                  </td>
                  <td>{item.certificados}</td>
                  <td>{item.titulos}</td>
                  <td>{item.total}</td>
                  <td>{item.validados}</td>
                  <td>{item.pendientes}</td>
                  <td>{item.avanceValidacion}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
