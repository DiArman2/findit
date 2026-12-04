import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ahoraISO, StorageService } from './storage.service';

describe('StorageService.falloGuardado', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('mantiene el aviso aunque otra clave se guarde bien, hasta que la fallida se guarde', () => {
    const storage = TestBed.inject(StorageService);
    const original = Storage.prototype.setItem;
    const espia = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
      if (k.endsWith('publicaciones')) throw new DOMException('cuota', 'QuotaExceededError');
      original.call(this, k, v);
    });

    expect(storage.guardar('publicaciones', [1])).toBe(false);
    expect(storage.guardar('coincidencias', [])).toBe(true);
    expect(storage.falloGuardado()).toBe(true);

    espia.mockRestore();
    expect(storage.guardar('publicaciones', [1])).toBe(true);
    expect(storage.falloGuardado()).toBe(false);
  });
});

describe('ahoraISO', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('guarda la hora local: a las 20:30 en Ecuador (UTC-5) sigue siendo el mismo día', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T01:30:00Z'));
    vi.spyOn(Date.prototype, 'getTimezoneOffset').mockReturnValue(300);
    expect(ahoraISO()).toBe('2026-12-03T20:30:00');
  });
});
