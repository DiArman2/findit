import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Notificacion, NuevaPublicacion } from '../models/models';
import { AuthService } from './auth.service';
import { CasosService } from './casos.service';
import { NotificacionesService } from './notificaciones.service';
import { PublicacionesService } from './publicaciones.service';
import { StorageService } from './storage.service';

const CLAVE = 'Demo2026*';
const ANDREA = 'andrea.morales@espe.edu.ec';
const CARLOS = 'carlos.vera@espe.edu.ec';
const MARIA = 'maria.cedeno@espe.edu.ec';

const perdido = (cambios: Partial<NuevaPublicacion> = {}): NuevaPublicacion => ({
  tipo: 'perdido',
  categoriaId: 5,
  lugarId: 3,
  titulo: 'Mochila azul de tela',
  descripcion: 'Mochila azul de tela con un cierre dañado en el bolsillo frontal.',
  fechaEvento: '2026-12-01',
  ...cambios,
});

const hallazgo = (cambios: Partial<NuevaPublicacion> = {}): NuevaPublicacion =>
  perdido({
    tipo: 'encontrado',
    lugarResguardo: 'Lo tengo conmigo',
    preguntaVerificacion: '¿Qué hay dentro del bolsillo?',
    respuestaVerificacion: 'un paquete de galletas',
    ...cambios,
  });

describe('PublicacionesService (permisos y reglas, RF01, RF02 y RF10)', () => {
  let pubs: PublicacionesService;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    pubs = TestBed.inject(PublicacionesService);
    auth = TestBed.inject(AuthService);
  });

  const entrar = (correo: string) => auth.login(correo, CLAVE);

  it('publicar es libre: la publicación sale activa al instante, sin aprobación', () => {
    entrar(ANDREA);
    const p = pubs.crear(perdido());
    expect(p.estado).toBe('activa');
    expect(pubs.activas().some((x) => x.id === p.id)).toBe(true);
  });

  it('exige sesión y no deja publicar a la administración', () => {
    expect(() => pubs.crear(perdido())).toThrow(/iniciar sesión/);
    entrar('admin@espe.edu.ec');
    expect(() => pubs.crear(perdido())).toThrow(/modera/);
  });

  it('un hallazgo exige lugar, pregunta y respuesta de verificación', () => {
    entrar(CARLOS);
    expect(() => pubs.crear(hallazgo({ preguntaVerificacion: '' }))).toThrow(/pregunta/);
    expect(() => pubs.crear(hallazgo({ respuestaVerificacion: '' }))).toThrow(/respuesta/);
    expect(() => pubs.crear(hallazgo({ lugarResguardo: '' }))).toThrow(/dónde/);
    expect(pubs.crear(hallazgo()).estado).toBe('activa');
  });

  it('un reporte de pérdida no guarda datos de hallazgo', () => {
    entrar(ANDREA);
    const p = pubs.crear(perdido({ respuestaVerificacion: 'no debería guardarse' }));
    expect(p.respuestaVerificacion).toBeUndefined();
  });

  it('crear una publicación que coincide avisa a ambos autores una sola vez', () => {
    // Andrea ya tenía otro reporte de mochila: se cuenta solo el aviso del reporte nuevo.
    const avisos = (hallazgoTitulo: string) =>
      TestBed.inject(NotificacionesService)
        .mias()
        .filter((n) => n.tipo === 'coincidencia' && n.mensaje.includes(hallazgoTitulo) && n.mensaje.includes('tu "Mochila azul de tela"'));
    entrar(CARLOS);
    pubs.crear(hallazgo({ titulo: 'Mochila azul de tela encontrada', descripcion: 'Mochila azul de tela con el cierre dañado en el bolsillo.' }));
    entrar(ANDREA);
    const p = pubs.crear(perdido());
    expect(avisos('Mochila azul de tela encontrada').length).toBe(1);
    pubs.actualizar(p.id, perdido({ titulo: 'Mochila azul de tela (editada)' }));
    expect(avisos('Mochila azul de tela encontrada').length).toBe(1); // editar no repite el aviso
  });

  it('solo el autor edita, archiva o elimina su publicación', () => {
    entrar(ANDREA);
    const p = pubs.crear(perdido());
    entrar(MARIA);
    expect(() => pubs.actualizar(p.id, perdido())).toThrow(/autor/);
    expect(() => pubs.archivar(p.id)).toThrow(/autor/);
    expect(() => pubs.eliminar(p.id)).toThrow(/permiso/);
    expect(() => pubs.reactivar(p.id)).toThrow(/autor/);
  });

  it('el autor archiva y reactiva; el tipo no cambia al editar', () => {
    entrar(ANDREA);
    const p = pubs.crear(perdido());
    pubs.archivar(p.id);
    expect(pubs.obtener(p.id)?.estado).toBe('archivada');
    pubs.reactivar(p.id);
    expect(pubs.obtener(p.id)?.estado).toBe('activa');
    pubs.actualizar(p.id, hallazgo({ titulo: 'Intento cambiar el tipo' }));
    expect(pubs.obtener(p.id)?.tipo).toBe('perdido');
  });

  it('no se edita, archiva ni elimina con reclamos en curso (validado en el servicio)', () => {
    const casos = TestBed.inject(CasosService);
    entrar(CARLOS);
    const h = pubs.crear(hallazgo());
    entrar(MARIA);
    casos.reclamar(h.id, 'galletas');
    entrar(CARLOS);
    expect(() => pubs.actualizar(h.id, hallazgo())).toThrow(/reclamos en curso/);
    expect(() => pubs.archivar(h.id)).toThrow(/reclamos en curso/);
    expect(() => pubs.eliminar(h.id)).toThrow(/reclamos en curso/);
  });

  it('la administración retira contenido con motivo, avisa al autor y cierra los reclamos', () => {
    const casos = TestBed.inject(CasosService);
    entrar(CARLOS);
    const h = pubs.crear(hallazgo());
    entrar(MARIA);
    const c = casos.reclamar(h.id, 'galletas');

    entrar('admin@espe.edu.ec');
    expect(() => pubs.eliminar(h.id)).toThrow(/motivo/);
    pubs.eliminar(h.id, 'Contiene datos personales visibles');
    expect(pubs.obtener(h.id)).toBeUndefined();
    expect(casos.obtener(c.id)?.resultado).toBe('moderacion');

    entrar(CARLOS);
    expect(TestBed.inject(NotificacionesService).mias().some((n) => n.mensaje.includes('retirada por moderación'))).toBe(true);
  });

  it('quien perdió un objeto puede marcarlo como recuperado, pero no el de otra persona', () => {
    entrar(ANDREA);
    const p = pubs.crear(perdido());
    entrar(MARIA);
    expect(() => pubs.marcarRecuperado(p.id)).toThrow();
    entrar(ANDREA);
    pubs.marcarRecuperado(p.id);
    expect(pubs.obtener(p.id)?.estado).toBe('resuelta');
  });

  describe('aviso a la administración por cada publicación nueva', () => {
    afterEach(() => vi.restoreAllMocks());

    const avisosDe = (usuarioId: number) =>
      TestBed.inject(StorageService)
        .leer<Notificacion[]>('notificaciones', [])
        .filter((n) => n.usuarioId === usuarioId && n.mensaje.startsWith('Nueva publicación'));

    it('avisa a cada administrador con el título, el tipo y el enlace a Moderación', () => {
      // Una segunda cuenta de administración (id 4) para comprobar que avisa a todas
      vi.spyOn(auth, 'idsAdministradores').mockReturnValue([1, 4]);
      entrar(ANDREA);
      pubs.crear(hallazgo({ titulo: 'Termo metálico verde' }));
      for (const id of [1, 4]) {
        const avisos = avisosDe(id);
        expect(avisos).toHaveLength(1);
        expect(avisos[0]).toMatchObject({
          tipo: 'sistema',
          mensaje: 'Nueva publicación: "Termo metálico verde" (encontrado)',
          enlace: '/admin?tab=moderacion',
          leida: false,
        });
      }
    });

    it('quien publica no recibe ese aviso, aunque figure entre los administradores', () => {
      entrar(ANDREA);
      const andrea = auth.usuarioActual()!.id;
      vi.spyOn(auth, 'idsAdministradores').mockReturnValue([1, andrea]);
      pubs.crear(perdido());
      expect(avisosDe(andrea)).toHaveLength(0);
      expect(avisosDe(1)).toHaveLength(1);
      expect(TestBed.inject(NotificacionesService).mias().some((n) => n.mensaje.startsWith('Nueva publicación'))).toBe(false);
    });
  });
});
