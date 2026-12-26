import { Component, computed, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Publicacion } from '../../core/models/models';
import { CasosService } from '../../core/services/casos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { AccionItem, ItemCard } from '../../shared/components/item-card/item-card';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';

const CON_RECLAMOS = 'Hay reclamos en curso: no se puede editar, archivar ni eliminar.';

@Component({
  selector: 'app-mis-publicaciones',
  imports: [ItemCard, EmptyState, ConfirmDialog],
  template: `
    @if (filas().length) {
      <ul class="cuadricula">
        @for (f of filas(); track f.pub.id) {
          <li [id]="'publicacion-' + f.pub.id" tabindex="-1">
            @if (f.pub.motivoModeracion) {
              <p class="panel" role="status">Motivo: {{ f.pub.motivoModeracion }}</p>
            }
            <app-item-card
              [pub]="f.pub"
              [mostrarEstado]="true"
              [modoGestion]="true"
              [acciones]="f.acciones"
              (accion)="actuar($event, f.pub)"
            />
          </li>
        }
      </ul>
    } @else {
      <app-empty-state
        icono="mas"
        titulo="Aún no has publicado nada"
        texto="Cuenta qué perdiste o encontraste y te avisaremos si algo coincide."
        textoAccion="Publicar"
        (accion)="ir('/publicar')"
      />
    }
    <app-confirm-dialog />
  `,
  styles: `
    :host {
      display: block;
      max-width: var(--fi-ancho);
      margin-inline: auto;
      padding: clamp(0.75rem, 2vw, 1.5rem) clamp(0.375rem, 2vw, 1.25rem);
    }

    .cuadricula {
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
      gap: clamp(0.625rem, 1.3vw, 1rem);
      margin-top: 0;
    }

    .cuadricula > li {
      display: flex;
      flex-direction: column;
      gap: var(--fi-hueco);
      min-width: 0;
    }

    app-item-card { flex: 1; height: auto; }
  `,
})
export class MisPublicaciones {
  private readonly pubs = inject(PublicacionesService);
  private readonly casos = inject(CasosService);
  private readonly router = inject(Router);
  private readonly ejecutar = inyectarEjecutor();
  private readonly dialogo = viewChild.required(ConfirmDialog);

  protected readonly filas = computed(() =>
    [...this.pubs.mias()]
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn) || b.id - a.id)
      .map((pub) => ({ pub, acciones: this.accionesDe(pub) })),
  );

  private accionesDe(p: Publicacion): AccionItem[] {
    const motivo = this.casos.tieneActivos(p.id) ? CON_RECLAMOS : undefined;
    const lista: AccionItem[] = [];
    if (p.estado !== 'resuelta' && p.estado !== 'retirada')
      lista.push({ id: 'editar', texto: 'Editar', icono: 'editar', motivo });
    if (p.estado === 'activa')
      lista.push({ id: 'archivar', texto: 'Archivar', icono: 'archivar', motivo });
    if (p.estado === 'archivada')
      lista.push({ id: 'reactivar', texto: 'Reactivar', icono: 'reactivar' });
    if (p.tipo === 'perdido' && (p.estado === 'activa' || p.estado === 'archivada')) {
      lista.push({ id: 'recuperado', texto: 'Ya lo recuperé', icono: 'check' });
    }
    lista.push({ id: 'eliminar', texto: 'Eliminar', icono: 'basura', peligro: true, motivo });
    return lista;
  }

  protected async actuar(accion: string, p: Publicacion): Promise<void> {
    switch (accion) {
      case 'editar':
        this.ir(`/publicar/${p.id}/editar`);
        break;
      case 'archivar':
        this.ejecutar(
          () => this.pubs.archivar(p.id),
          'Publicación archivada. Ya no aparece en el explorador.',
        );
        break;
      case 'reactivar':
        this.ejecutar(() => this.pubs.reactivar(p.id), 'Publicación enviada a revisión.');
        break;
      case 'recuperado': {
        const r = await this.dialogo().abrir({
          titulo: '¿Ya recuperaste el objeto?',
          texto: `"${p.titulo}" quedará como resuelta y no podrás volver a activarla.`,
          confirmar: 'Sí, lo recuperé',
        });
        if (r !== null)
          this.ejecutar(() => this.pubs.marcarRecuperado(p.id), '¡Qué bueno que lo recuperaste!');
        break;
      }
      case 'eliminar': {
        const r = await this.dialogo().abrir({
          titulo: '¿Eliminar la publicación?',
          texto: `"${p.titulo}" se borrará y no se puede deshacer.`,
          confirmar: 'Eliminar',
          peligro: true,
        });
        if (r !== null) this.ejecutar(() => this.pubs.eliminar(p.id), 'Publicación eliminada.');
        break;
      }
    }
  }

  protected ir(ruta: string): void {
    void this.router.navigateByUrl(ruta);
  }
}
