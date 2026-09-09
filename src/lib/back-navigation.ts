import { roleHome } from "@/lib/routes";

// Use known destinations so direct links also have a reliable way back.
export function getBackNavigation(pathname: string): { href: string; label: string } | null {
  const segments = pathname.split("/").filter(Boolean);
  const [role, section, id] = segments;
  const dashboard = Object.values(roleHome).find((href) => href === `/${role}/dashboard`);

  if (!dashboard || section === "dashboard") return null;

  if (role === "director") {
    if (section === "qr" && id) {
      return { href: `/director/estudiantes/${id}`, label: "Volver al estudiante" };
    }
    if (section === "estudiantes" && id) {
      return { href: "/director/estudiantes", label: "Volver a estudiantes" };
    }
    if (section === "ciclos" && id) {
      return { href: "/director/ciclos", label: "Volver a ciclos" };
    }
    if (section === "documentos" && id) {
      return { href: "/director/documentos", label: "Volver a títulos" };
    }
  }

  return { href: dashboard, label: "Volver al panel" };
}
