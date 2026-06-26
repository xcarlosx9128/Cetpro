import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const credentialsSchema = z.object({
  login: z.string().trim().min(1),
  password: z.string().min(1)
});

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt"
  },
  pages: {
    signIn: "/login"
  },
  providers: [
    CredentialsProvider({
      name: "Credenciales",
      credentials: {
        login: { label: "Correo o DNI", type: "text" },
        password: { label: "Contrasena", type: "password" }
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const login = parsed.data.login.toLowerCase();
        const user = await prisma.usuario.findFirst({
          where: {
            estado: true,
            OR: [{ correo: login }, { dni: parsed.data.login }]
          }
        });

        if (!user) return null;

        const validPassword = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!validPassword) return null;

        return {
          id: user.id,
          name: `${user.nombres} ${user.apellidos}`,
          email: user.correo,
          dni: user.dni,
          nombres: user.nombres,
          apellidos: user.apellidos,
          rol: user.rol,
          cetproId: user.cetproId,
          ugelId: user.ugelId
        };
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.dni = user.dni;
        token.nombres = user.nombres;
        token.apellidos = user.apellidos;
        token.rol = user.rol;
        token.cetproId = user.cetproId;
        token.ugelId = user.ugelId;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id);
        session.user.dni = String(token.dni);
        session.user.nombres = String(token.nombres);
        session.user.apellidos = String(token.apellidos);
        session.user.rol = token.rol;
        session.user.cetproId = token.cetproId ?? null;
        session.user.ugelId = token.ugelId ?? null;
      }
      return session;
    }
  }
};
