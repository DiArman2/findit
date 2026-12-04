import { Injectable, signal } from '@angular/core';

/**
 * Capa de acceso a datos simulada sobre localStorage.
 * Es el único punto que conoce dónde se guardan los datos: en la siguiente unidad
 * se reemplaza por llamadas HTTP (HttpClient) a la API REST sin tocar los componentes.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  /** Se versiona el prefijo para no mezclar datos de versiones anteriores de la app. */
  private readonly prefijo = 'findit2.v1.';

  /** Se activa si el navegador rechaza guardar (cuota llena o modo privado): la interfaz puede avisar. */
  readonly falloGuardado = signal(false);
  /** Claves cuyo último guardado falló: el aviso solo se quita cuando todas se guardan bien. */
  private readonly fallidas = new Set<string>();

  leer<T>(clave: string, semilla: T): T {
    try {
      const crudo = localStorage.getItem(this.prefijo + clave);
      if (crudo !== null) return JSON.parse(crudo) as T;
    } catch {
      /* almacenamiento no disponible o dato corrupto: se usa la semilla */
    }
    this.guardar(clave, semilla);
    return structuredClone(semilla);
  }

  existe(clave: string): boolean {
    try {
      return localStorage.getItem(this.prefijo + clave) !== null;
    } catch {
      return false;
    }
  }

  guardar<T>(clave: string, valor: T): boolean {
    try {
      localStorage.setItem(this.prefijo + clave, JSON.stringify(valor));
      this.fallidas.delete(clave);
      this.falloGuardado.set(this.fallidas.size > 0);
      return true;
    } catch {
      this.fallidas.add(clave);
      this.falloGuardado.set(true);
      return false;
    }
  }

  /** Borra todos los datos de FindIt (útil para restaurar la demo). */
  reiniciar(): void {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(this.prefijo))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      /* sin acción */
    }
  }
}

/** Genera el siguiente id de una colección. */
export function siguienteId(lista: { id: number }[]): number {
  return lista.reduce((max, x) => Math.max(max, x.id), 0) + 1;
}

/** Fecha y hora LOCAL (yyyy-mm-ddThh:mm:ss, sin zona), igual que los datos de demostración. */
export function ahoraISO(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 19);
}
