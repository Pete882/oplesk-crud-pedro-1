import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabase } from "./supabase.ts";

export type Usuario = {
  id: string;
  correo: string;
  nombre: string;
  pais: string | null;
  creado_en: string;
  deleted_at: string | null;
};

/** Correo ya registrado (incluye usuarios con soft delete: el unique es global). */
export class DuplicateEmailError extends Error {
  constructor() {
    super("El correo ya está registrado");
    this.name = "DuplicateEmailError";
  }
}

const TABLA = "usuarios";
const COLUMNAS = "id, correo, nombre, pais, creado_en, deleted_at";

function esDuplicado(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

function cliente(): SupabaseClient {
  return getSupabase();
}

/** Lista solo usuarios activos (deleted_at is null). */
export async function listarUsuarios(): Promise<Usuario[]> {
  const { data, error } = await cliente()
    .from(TABLA)
    .select(COLUMNAS)
    .is("deleted_at", null)
    .order("creado_en", { ascending: false });

  if (error) throw new Error(`No se pudo listar usuarios: ${error.message}`);
  return (data ?? []) as Usuario[];
}

/** Devuelve un usuario activo o null si no existe / está eliminado. */
export async function obtenerUsuario(id: string): Promise<Usuario | null> {
  const { data, error } = await cliente()
    .from(TABLA)
    .select(COLUMNAS)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) throw new Error(`No se pudo leer el usuario: ${error.message}`);
  return (data as Usuario | null) ?? null;
}

export async function crearUsuario(input: {
  correo: string;
  nombre: string;
  pais?: string;
}): Promise<Usuario> {
  const { data, error } = await cliente()
    .from(TABLA)
    .insert({ correo: input.correo, nombre: input.nombre, pais: input.pais ?? null })
    .select(COLUMNAS)
    .single();

  if (esDuplicado(error)) throw new DuplicateEmailError();
  if (error) throw new Error(`No se pudo crear el usuario: ${error.message}`);
  return data as Usuario;
}

/** Actualiza nombre, correo y/o país de un usuario activo. Devuelve null si no existe. */
export async function actualizarUsuario(
  id: string,
  patch: { correo?: string; nombre?: string; pais?: string | null },
): Promise<Usuario | null> {
  const { data, error } = await cliente()
    .from(TABLA)
    .update(patch)
    .eq("id", id)
    .is("deleted_at", null)
    .select(COLUMNAS)
    .maybeSingle();

  if (esDuplicado(error)) throw new DuplicateEmailError();
  if (error) throw new Error(`No se pudo actualizar el usuario: ${error.message}`);
  return (data as Usuario | null) ?? null;
}

/**
 * Soft delete: solo escribe deleted_at. Nunca se borra la fila.
 * Devuelve false si el usuario no existe o ya estaba eliminado.
 */
export async function eliminarUsuario(id: string): Promise<boolean> {
  const { data, error } = await cliente()
    .from(TABLA)
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .is("deleted_at", null)
    .select("id")
    .maybeSingle();

  if (error) throw new Error(`No se pudo eliminar el usuario: ${error.message}`);
  return data !== null;
}
