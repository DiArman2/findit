// Filtro y página de una lista de publicaciones guardados en los query params de la URL.
import { computed, inject, Signal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Params, Router } from '@angular/router';
import { FILTRO_VACIO, FiltroPublicaciones, Publicacion, TipoPublicacion } from '../../core/models/models';
import { filtrarPublicaciones } from '../../core/utils/filtros';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** null quita el parámetro de la URL, así solo aparecen los filtros en uso. */
export function filtroAUrl(f: FiltroPublicaciones, pagina: number): Params {
  return {
    q: f.q || null,
    tipo: f.tipo || null,
    categoria: f.categoriaId,
    lugar: f.lugarId,
    desde: f.desde || null,
    hasta: f.hasta || null,
    pagina: pagina > 1 ? pagina : null,
  };
}

/** La URL la puede escribir cualquiera: los valores no válidos se ignoran. */
export function filtroDeUrl(p: ParamMap): { filtro: FiltroPublicaciones; pagina: number } {
  const entero = (clave: string) => {
    const n = Number(p.get(clave));
    return Number.isInteger(n) && n > 0 ? n : null;
  };
  const fecha = (clave: string) => {
    const v = p.get(clave) ?? '';
    return FECHA.test(v) ? v : '';
  };
  const tipo = p.get('tipo');
  const desde = fecha('desde');
  const hasta = fecha('hasta');
  const rangoValido = !desde || !hasta || desde <= hasta;
  return {
    filtro: {
      ...FILTRO_VACIO,
      q: p.get('q') ?? '',
      tipo: tipo === 'perdido' || tipo === 'encontrado' ? (tipo as TipoPublicacion) : '',
      categoriaId: entero('categoria'),
      lugarId: entero('lugar'),
      desde: rangoValido ? desde : '',
      hasta: rangoValido ? hasta : '',
    },
    pagina: entero('pagina') ?? 1,
  };
}

/** Marca las navegaciones que hace la propia lista para no reaplicarlas mientras se escribe. */
const ORIGEN = 'filtro-url';

/** Filtra y pagina una lista; al volver a la vista, el filtro y la página salen de la URL. */
export function inyectarListaFiltrada(
  lista: Signal<readonly Publicacion[]>,
  tamPagina: number | Signal<number>,
) {
  const router = inject(Router);
  const ruta = inject(ActivatedRoute);
  const filtro = signal<FiltroPublicaciones>(FILTRO_VACIO);
  const pedida = signal(1);
  const porPagina = typeof tamPagina === 'number' ? () => tamPagina : tamPagina;

  const filtradas = computed(() => filtrarPublicaciones([...lista()], filtro()));
  const total = computed(() => filtradas().length);
  const pagina = computed(() => Math.min(pedida(), Math.max(1, Math.ceil(total() / porPagina()))));
  const visibles = computed(() => filtradas().slice((pagina() - 1) * porPagina(), pagina() * porPagina()));

  ruta.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
    if (router.currentNavigation()?.extras.info === ORIGEN) return;
    const leido = filtroDeUrl(params);
    filtro.set(leido.filtro);
    pedida.set(leido.pagina);
  });

  const guardar = () =>
    void router.navigate([], {
      relativeTo: ruta,
      queryParams: filtroAUrl(filtro(), pedida()),
      queryParamsHandling: 'merge',
      replaceUrl: true,
      scroll: 'manual',
      info: ORIGEN,
    });

  return {
    porPagina,
    filtro: filtro.asReadonly(),
    total,
    pagina,
    visibles,
    filtrar(f: FiltroPublicaciones): void {
      filtro.set(f);
      pedida.set(1);
      guardar();
    },
    irAPagina(n: number): void {
      pedida.set(n);
      guardar();
    },
  };
}
