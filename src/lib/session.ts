import { Rol } from "@prisma/client";
import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";

import { authOptions } from "@/lib/auth";
import { pathForRole } from "@/lib/routes";

export type CurrentUser = {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  rol: Rol;
  cetproId: string | null;
  ugelId: string | null;
  email?: string | null;
  name?: string | null;
};

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  return session?.user as CurrentUser | undefined;
}

export async function requireUser(roles?: Rol[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles?.length && !roles.includes(user.rol)) {
    redirect(pathForRole(user.rol));
  }
  if ((user.rol === Rol.DIRECTOR || user.rol === Rol.DOCENTE) && !user.cetproId) {
    notFound();
  }
  if (user.rol === Rol.ESPECIALISTA_UGEL && !user.ugelId) {
    notFound();
  }
  return user;
}
