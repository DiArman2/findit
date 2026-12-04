import { Component, computed, inject, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Caso } from '../../core/models/models';
import { CasosService, DIAS_EXPIRACION } from '../../core/services/casos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { CasoEstado } from '../../shared/components/caso-estado/caso-estado';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';
import { enCursoPrimero, OPCIONES_REPORTE } from './casos-ui';

/** Reclamos que hice. Nunca muestra la respuesta correcta. */
@Component({
  selector: 'app-mis-reclamos',
  imports: [RouterLink, CasoEstado, ConfirmDialog, EmptyState, Icon],
  template: `
    @if (filas().length) {
      <ul class="lista">
        @for (f of filas(); track f.caso.id) {
          <li class="panel caso">
            <div class="datos">
              @if (f.pub; as p) {
                <h3><a [routerLink]="['/objeto', p.id]">{{ p.titulo }}</a></h3>
                <div class="caja"><span class="ayuda">Pregunta</span> {{ p.preguntaVerificacion }}</div>
              } @else {
                <h3>Publicación eliminada</h3>
              }
              <div class="caja"><span class="ayuda">Tu respuesta</span> {{ f.caso.respuesta }}</div>
              @if (f.caso.estado === 'abierto') {
                <p class="ayuda">Si no hay respuesta en {{ dias }} días, el reclamo se cierra y podrás volver a enviarlo.</p>
              }
            </div>
            <div class="gestion">
              <app-caso-estado [caso]="f.caso" [contacto]="f.contacto" />
              <div class="acciones">
                @if (f.caso.estado === 'entregado') {
                  <button class="btn btn--bosque" type="button" (click)="confirmar(f.caso, f.pub?.titulo)"><app-icon nombre="check" [tam]="18" /> Confirmar que lo recibí</button>
                }
                @if (f.contacto && !f.enRevision) {
                  <button class="btn btn--peligro" type="button" (click)="reportar(f.caso)"><app-icon nombre="bandera" [tam]="18" /> Reportar problema</button>
                }
              </div>
            </div>
          </li>
        }
      </ul>
    } @else {
      <app-empty-state
        icono="pregunta"
        titulo="No has reclamado ningún objeto"
        texto="Si ves algo tuyo entre los hallazgos, responde su pregunta de verificación."
        textoAccion="Explorar hallazgos"
        (accion)="explorar()"
      />
    }
    <app-confirm-dialog />
  `,
  styleUrl: '../../shared/styles/casos.scss',
})
export class MisReclamos {
  private readonly casos = inject(CasosService);
  private readonly pubs = inject(PublicacionesService);
  private readonly router = inject(Router);
  private readonly ejecutar = inyectarEjecutor();
  private readonly dialogo = viewChild.required(ConfirmDialog);

  protected readonly dias = DIAS_EXPIRACION;
  protected readonly filas = computed(() =>
    enCursoPrimero(this.casos.mios()).map((caso) => ({
      caso,
      pub: this.pubs.obtener(caso.publicacionId),
      contacto: this.casos.contactoContraparte(caso.id),
      enRevision: !!caso.reporte && !caso.reporte.resolucion,
    })),
  );

  protected async confirmar(c: Caso, titulo = 'el objeto'): Promise<void> {
    const r = await this.dialogo().abrir({
      titulo: '¿Ya tienes el objeto?',
      texto: `Al confirmar que recibiste "${titulo}" el caso se cierra y las publicaciones quedan resueltas.`,
      confirmar: 'Sí, lo recibí',
    });
    if (r !== null) this.ejecutar(() => this.casos.confirmarRecepcion(c.id), '¡Listo! El caso quedó cerrado.');
  }

  protected async reportar(c: Caso): Promise<void> {
    const motivo = await this.dialogo().abrir(OPCIONES_REPORTE);
    if (motivo !== null) {
      this.ejecutar(() => this.casos.reportar(c.id, motivo), 'Reporte enviado. La administración lo revisará.');
    }
  }

  protected explorar(): void {
    void this.router.navigate(['/'], { queryParams: { tipo: 'encontrado' }, fragment: 'explorar' });
  }
}
