import { Component, computed, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Caso } from '../../core/models/models';
import { CasosService, DIAS_EXPIRACION } from '../../core/services/casos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { CasoEstado } from '../../shared/components/caso-estado/caso-estado';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';
import { enCursoPrimero, OPCIONES_REPORTE, siguientePaso } from './casos-ui';

/** Reclamos que hice. Nunca muestra la respuesta correcta. */
@Component({
  selector: 'app-mis-reclamos',
  imports: [FormsModule, RouterLink, CasoEstado, ConfirmDialog, EmptyState, Icon],
  template: `
    @if (filas().length) {
      <ul class="lista">
        @for (f of filas(); track f.caso.id) {
          <li class="panel caso" [id]="'caso-' + f.caso.id" tabindex="-1">
            <div class="datos">
              @if (f.pub; as p) {
                <h3>
                  <a [routerLink]="['/objeto', p.id]">{{ p.titulo }}</a>
                </h3>
                <div class="caja">
                  <span class="ayuda">Pregunta</span>
                  {{
                    p.preguntaVerificacion ??
                      'Describe detalles privados del objeto que permitan verificar que es tuyo.'
                  }}
                </div>
              } @else {
                <h3>Publicación eliminada</h3>
              }
              <div class="caja"><span class="ayuda">Tu respuesta</span> {{ f.caso.respuesta }}</div>
              @if (f.caso.estado === 'abierto') {
                <p class="ayuda">
                  Si no hay respuesta en {{ dias }} días, el reclamo se cierra y podrás volver a
                  enviarlo.
                </p>
              }
            </div>
            @if (f.caso.estado === 'abierto' && f.caso.contactoId) {
              <form (submit)="$event.preventDefault(); responder(f.caso.id)">
                <label [for]="'verificacion-' + f.caso.id"
                  >Describe detalles que acrediten que el objeto es tuyo</label
                >
                <textarea
                  class="control"
                  [id]="'verificacion-' + f.caso.id"
                  [name]="'verificacion-' + f.caso.id"
                  [(ngModel)]="respuestas[f.caso.id]"
                  maxlength="2000"
                  required
                ></textarea>
                <button class="btn" [class.btn--bosque]="!!f.paso.accion" type="submit">
                  {{ f.paso.accion ?? 'Actualizar detalles de verificación' }}
                </button>
              </form>
            }
            <div class="gestion">
              <app-caso-estado [caso]="f.caso" [contacto]="f.contacto" />
              @if (f.paso.espera; as espera) { <p class="ayuda">{{ espera }}</p> }
              <div class="acciones">
                @if (f.caso.estado === 'entregado') {
                  <button
                    class="btn btn--bosque"
                    type="button"
                    (click)="confirmar(f.caso, f.pub?.titulo)"
                  >
                    <app-icon nombre="check" [tam]="18" /> {{ f.paso.accion }}
                  </button>
                }
                @if (f.contacto && !f.enRevision) {
                  <button class="btn btn--peligro" type="button" (click)="reportar(f.caso)">
                    <app-icon nombre="bandera" [tam]="18" /> Reportar problema
                  </button>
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

  protected readonly respuestas: Record<number, string> = {};
  protected responder(id: number): void {
    this.ejecutar(
      () => this.casos.responderVerificacion(id, this.respuestas[id] ?? ''),
      'Verificación enviada.',
    );
  }
  protected readonly dias = DIAS_EXPIRACION;
  protected readonly filas = computed(() =>
    enCursoPrimero(this.casos.mios()).map((caso) => ({
      caso,
      pub: this.pubs.obtener(caso.publicacionId),
      contacto: this.casos.contactoContraparte(caso.id),
      paso: siguientePaso(caso, true),
      enRevision: !!caso.reporte && !caso.reporte.resolucion,
    })),
  );

  protected async confirmar(c: Caso, titulo = 'el objeto'): Promise<void> {
    const r = await this.dialogo().abrir({
      titulo: '¿Ya tienes el objeto?',
      texto: `Al confirmar que recibiste "${titulo}" el caso se cierra y las publicaciones quedan resueltas.`,
      confirmar: 'Sí, lo recibí',
    });
    if (r !== null)
      this.ejecutar(() => this.casos.confirmarRecepcion(c.id), '¡Listo! El caso quedó cerrado.');
  }

  protected async reportar(c: Caso): Promise<void> {
    const motivo = await this.dialogo().abrir(OPCIONES_REPORTE);
    if (motivo !== null) {
      this.ejecutar(
        () => this.casos.reportar(c.id, motivo),
        'Reporte enviado. La administración lo revisará.',
      );
    }
  }

  protected explorar(): void {
    void this.router.navigate(['/'], { queryParams: { tipo: 'encontrado' }, fragment: 'explorar' });
  }
}
