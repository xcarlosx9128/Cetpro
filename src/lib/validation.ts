import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import { z } from "zod";

import { normalizeModulo } from "@/lib/documentos";

const dni = z.string().trim().regex(/^\d{8}$/, "El DNI debe tener 8 digitos.");
const requiredText = z.string().trim().min(1, "Campo obligatorio.");
const optionalText = z.string().trim().optional().transform((value) => value || null);
const dateString = z.string().trim().min(1, "Fecha obligatoria.").transform((value) => new Date(`${value}T00:00:00.000Z`));

export const ugelSchema = z.object({
  nombre: requiredText,
  provincia: requiredText
});

export const cetproSchema = z.object({
  ugelId: requiredText,
  codigoModular: requiredText,
  nombre: requiredText,
  direccion: requiredText,
  distrito: requiredText,
  provincia: requiredText
});

export const usuarioSchema = z.object({
  cetproId: optionalText,
  ugelId: optionalText,
  dni,
  nombres: requiredText,
  apellidos: requiredText,
  correo: z.string().trim().toLowerCase().email("Correo invalido."),
  celular: optionalText,
  password: z.string().min(8, "La contrasena debe tener minimo 8 caracteres."),
  rol: z.nativeEnum(Rol)
}).superRefine((value, ctx) => {
  if ((value.rol === Rol.DIRECTOR || value.rol === Rol.DOCENTE) && !value.cetproId) {
    ctx.addIssue({ code: "custom", path: ["cetproId"], message: "El usuario necesita un CETPRO." });
  }
  if (value.rol === Rol.ESPECIALISTA_UGEL && !value.ugelId) {
    ctx.addIssue({ code: "custom", path: ["ugelId"], message: "El especialista UGEL necesita una UGEL." });
  }
});

export const usuarioUpdateSchema = z.object({
  cetproId: optionalText,
  ugelId: optionalText,
  dni,
  nombres: requiredText,
  apellidos: requiredText,
  correo: z.string().trim().toLowerCase().email("Correo invalido."),
  celular: optionalText,
  password: z.string().optional().transform((value, ctx) => {
    if (!value) return null;
    if (value.length < 8) {
      ctx.addIssue({ code: "custom", message: "La contrasena debe tener minimo 8 caracteres." });
      return z.NEVER;
    }
    return value;
  }),
  rol: z.nativeEnum(Rol)
}).superRefine((value, ctx) => {
  if ((value.rol === Rol.DIRECTOR || value.rol === Rol.DOCENTE) && !value.cetproId) {
    ctx.addIssue({ code: "custom", path: ["cetproId"], message: "El usuario necesita un CETPRO." });
  }
  if (value.rol === Rol.ESPECIALISTA_UGEL && !value.ugelId) {
    ctx.addIssue({ code: "custom", path: ["ugelId"], message: "El especialista UGEL necesita una UGEL." });
  }
});

export const periodoSchema = z.object({
  nombre: requiredText,
  fechaInicio: dateString,
  fechaFin: dateString,
  diasRegistroCertificaciones: z.coerce
    .number()
    .int("Debe ser un numero entero.")
    .min(1, "El plazo minimo es 1 dia.")
    .max(365, "El plazo maximo es 365 dias.")
}).refine((value) => value.fechaFin >= value.fechaInicio, {
  path: ["fechaFin"],
  message: "La fecha final no puede ser menor que la fecha inicial."
});

export const estudianteSchema = z.object({
  cicloProgramaEstudioId: requiredText,
  numeroGrupo: z.coerce
    .number()
    .int("Debe ser un numero entero.")
    .min(1, "El grupo minimo es 1.")
    .max(50, "El grupo maximo es 50."),
  dni,
  nombres: requiredText,
  apellidos: requiredText,
  fechaNacimiento: z.string().trim().optional().transform((value) => value ? new Date(`${value}T00:00:00.000Z`) : null)
});

export const documentoSchema = z.object({
  estudianteId: requiredText,
  periodoAcademicoId: requiredText,
  tipo: z.nativeEnum(TipoDocumento),
  modulo: requiredText.transform((value, ctx) => {
    try {
      return normalizeModulo(value);
    } catch (error) {
      ctx.addIssue({
        code: "custom",
        message: error instanceof Error ? error.message : "Modulo invalido."
      });
      return z.NEVER;
    }
  }),
  fechaEmision: dateString,
  archivoUrl: optionalText,
  estado: z.nativeEnum(EstadoDocumento).default(EstadoDocumento.BORRADOR),
  observacion: optionalText
});

export function parseForm<T>(schema: z.ZodType<T>, formData: FormData) {
  const raw = Object.fromEntries(formData.entries());
  return schema.parse(raw);
}

export function parseId(formData: FormData) {
  return requiredText.parse(formData.get("id"));
}
