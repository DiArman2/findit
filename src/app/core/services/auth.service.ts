import { computed, inject, Injectable, signal } from '@angular/core';
import { CLAVE_DEMO, USUARIOS } from '../data/mock-data';
import { Contacto, Usuario } from '../models/models';
import { ahoraISO, siguienteId, StorageService } from './storage.service';

export type ResultadoAuth = { ok: true; usuario: Usuario } | { ok: false; error: string };

/**
 * Hash SIMULADO (FNV-1a) para no guardar claves en texto plano en la demo.
 * No es seguro: en la API real el servidor usará bcrypt/argon2 y nunca el navegador.
 */
export function hashSimulado(texto: string): string {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${(h >>> 0).toString(16)}-${texto.length}`;
}

/** Autenticación simulada (RF12). En la API real: POST /api/auth/login y /registro. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storage = inject(StorageService);

  private readonly usuarios = signal<Usuario[]>(this.storage.leer('usuarios', USUARIOS));
  private readonly sesionId = signal<number | null>(this.storage.leer<number | null>('sesion', null));

  readonly usuarioActual = computed(() => this.usuarios().find((u) => u.id === this.sesionId()) ?? null);
  readonly autenticado = computed(() => this.usuarioActual() !== null);
  readonly esAdmin = computed(() => this.usuarioActual()?.rol === 'admin');

  /** Cuentas de demostración que ofrece la pantalla de acceso (sin hash ni teléfono). */
  readonly cuentasDemo = USUARIOS.map(({ nombre, correo, rol }) => ({ nombre, correo, rol }));
  readonly claveDemo = CLAVE_DEMO;

  login(correo: string, clave: string): ResultadoAuth {
    const u = this.usuarios().find((x) => x.correo.toLowerCase() === correo.trim().toLowerCase());
    if (!u || u.claveHash !== hashSimulado(clave)) return { ok: false, error: 'Correo o contraseña incorrectos.' };
    this.fijarSesion(u.id);
    return { ok: true, usuario: u };
  }

  registrar(nombre: string, correo: string, clave: string, telefono?: string): ResultadoAuth {
    const existe = this.usuarios().some((x) => x.correo.toLowerCase() === correo.trim().toLowerCase());
    if (existe) return { ok: false, error: 'Ya existe una cuenta con ese correo.' };
    const nuevo: Usuario = {
      id: siguienteId(this.usuarios()),
      nombre: nombre.trim(),
      correo: correo.trim().toLowerCase(),
      claveHash: hashSimulado(clave),
      rol: 'usuario',
      telefono: telefono?.trim() || undefined,
      creadoEn: ahoraISO(),
    };
    this.actualizarUsuarios([...this.usuarios(), nuevo]);
    this.fijarSesion(nuevo.id);
    return { ok: true, usuario: nuevo };
  }

  actualizarPerfil(nombre: string, telefono?: string): void {
    const actual = this.usuarioActual();
    if (!actual) return;
    this.actualizarUsuarios(
      this.usuarios().map((u) =>
        u.id === actual.id ? { ...u, nombre: nombre.trim(), telefono: telefono?.trim() || undefined } : u,
      ),
    );
  }

  logout(): void {
    this.fijarSesion(null);
  }

  nombreUsuario(id: number): string {
    return this.usuarios().find((u) => u.id === id)?.nombre ?? 'Usuario';
  }

  idsAdministradores(): number[] {
    return this.usuarios().filter((u) => u.rol === 'admin').map((u) => u.id);
  }

  /** Datos de contacto de un usuario. Solo debe llamarse cuando un caso aceptado lo permite (ver CasosService). */
  contactoDe(id: number): Contacto | null {
    const u = this.usuarios().find((x) => x.id === id);
    return u ? { nombre: u.nombre, correo: u.correo, telefono: u.telefono } : null;
  }

  private fijarSesion(id: number | null): void {
    this.sesionId.set(id);
    this.storage.guardar('sesion', id);
  }

  private actualizarUsuarios(lista: Usuario[]): void {
    this.usuarios.set(lista);
    this.storage.guardar('usuarios', lista);
  }
}
