import type { Rol } from "@prisma/client";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      dni: string;
      nombres: string;
      apellidos: string;
      rol: Rol;
      cetproId: string | null;
      ugelId: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    dni: string;
    nombres: string;
    apellidos: string;
    rol: Rol;
    cetproId: string | null;
    ugelId: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    dni: string;
    nombres: string;
    apellidos: string;
    rol: Rol;
    cetproId: string | null;
    ugelId: string | null;
  }
}
