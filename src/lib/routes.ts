export type RoleName =
  | "ADMINISTRADOR"
  | "DIRECTOR"
  | "DOCENTE"
  | "ESPECIALISTA_UGEL"
  | "ESPECIALISTA_DREL";

export const roleHome: Record<RoleName, string> = {
  ADMINISTRADOR: "/admin/dashboard",
  DIRECTOR: "/director/dashboard",
  DOCENTE: "/docente/dashboard",
  ESPECIALISTA_UGEL: "/ugel/dashboard",
  ESPECIALISTA_DREL: "/drel/dashboard"
};

export function pathForRole(role?: string | null) {
  if (!role) return "/login";
  return roleHome[role as RoleName] ?? "/login";
}
