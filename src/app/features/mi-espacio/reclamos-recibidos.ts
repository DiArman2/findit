import { Component, computed, inject, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Caso } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { CasosService, DIAS_EXPIRACION } from '../../core/services/casos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { CasoEstado } from '../../shared/components/caso-estado/caso-estado';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { ScoreRing } from '../../shared/components/score-ring/score-ring';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';
import { enCursoPrimero, OPCIONES_REPORTE, siguientePaso } from './casos-ui';

/** Reclamos sobre mis hallazgos: quien encontró compara las respuestas y decide. */
@Component({
  selector: 'app-reclamos-recibidos',
  imports: [RouterLink, CasoEstado, ConfirmDialog, EmptyState, Icon, ScoreRing],
  template: `
    @if (filas().length) {
      <ul class="lista">
        @for (f of filas(); track f.caso.id) {
          <li class="panel caso" [id]="'caso-' + f.caso.id" tabindex="-1">
            <div class="datos">
              <p class="etiqueta">{{ f.nombre }} dice que es suyo</p>
              <h3>
                <a [routerLink]="['/objeto', f.caso.publicacionId]">{{ f.pub?.titulo }}</a>
              </h3>
              <div class="caja">
                <span class="ayuda">Pregunta</span>
                {{
                  f.pub?.preguntaVerificacion ??
                    'Pide al dueño detalles privados del objeto mediante Mensajes.'
                }}
              </div>
              <div class="cajas">
                <div class="caja">
                  <span class="ayuda">Su respuesta</span> {{ f.caso.respuesta }}
                </div>
                @if (f.correcta) {
                  <div class="caja privada">
                    <span class="ayuda"
                      ><app-icon nombre="candado" [tam]="16" /> Respuesta correcta (privada)</span
                    >
                    {{ f.correcta }}
                  </div>
                }
              </div>
              @if (f.pista !== null) {
                <div class="pista">
                  <app-score-ring [valor]="f.pista" [tam]="72" etiqueta="de parecido" />
                  <p class="ayuda">
                    Palabras en común entre ambas respuestas. Es solo una pista: decides tú.
                  </p>
                </div>
              }
            </div>
            <div class="gestion">
              <app-caso-estado [caso]="f.caso" [contacto]="f.contacto" />
              @if (f.paso.espera; as espera) { <p class="ayuda">{{ espera }}</p> }
              <div class="acciones">
                @if (f.caso.estado === 'abierto') {
                  @if (f.paso.accion) {
                    <button class="btn btn--bosque" type="button" (click)="aceptar(f.caso, f.nombre)">
                      <app-icon nombre="check" [tam]="18" /> Aceptar verificación
                    </button>
                  }
                  <button
                    class="btn btn--peligro"
                    type="button"
                    (click)="rechazar(f.caso, f.nombre)"
                  >
                    <app-icon nombre="cerrar" [tam]="18" /> Rechazar
                  </button>
                }
                @if (f.caso.estado === 'confirmada') {
                  <button
                    class="btn btn--bosque"
                    type="button"
                    (click)="entregar(f.caso, f.nombre)"
                  >
                    <app-icon nombre="entrega" [tam]="18" /> {{ f.paso.accion }}
                  </button>
                }
                @if (f.contacto && !f.enRevision) {
                  <button class="btn btn--peligro" type="button" (click)="reportar(f.caso)">
                    <app-icon nombre="bandera" [tam]="18" /> Reportar problema
                  </button>
                }
              </div>
              @if (f.caso.estado === 'abierto') {
                <p class="ayuda">Si no respondes en {{ dias }} días, el reclamo se cierra solo.</p>
              }
            </div>
          </li>
        }
      </ul>
    } @else {
      <app-empty-state
        icono="entrega"
        titulo="Nadie ha reclamado tus hallazgos"
        texto="Cuando alguien responda tu pregunta de verificación, podrás comparar su respuesta aquí."
        textoAccion="Publicar un hallazgo"
        (accion)="publicar()"
      />
    }
    <app-confirm-dialog />
  `,
  styleUrl: '../../shared/styles/casos.scss',
})
export class ReclamosRecibidos {
  private readonly auth = inject(AuthService);
  private readonly casos = inject(CasosService);
  private readonly pubs = inject(PublicacionesService);
  private readonly router = inject(Router);
  private readonly ejecutar = inyectarEjecutor();
  private readonly dialogo = viewChild.required(ConfirmDialog);

  protected readonly dias = DIAS_EXPIRACION;
  protected readonly filas = computed(() =>
    enCursoPrimero(this.casos.recibidos()).map((caso) => {
      const enCurso = caso.estado !== 'cerrado';
      const nombre = this.auth.nombreUsuario(caso.reclamanteId);
      return {
        caso,
        pub: this.pubs.obtener(caso.publicacionId),
        nombre,
        paso: siguientePaso(caso, false, nombre),
        // La respuesta correcta y la pista sirven para decidir; en un caso cerrado ya no hacen falta
        correcta: enCurso ? this.pubs.respuestaPrivada(caso.publicacionId) : undefined,
        pista: enCurso ? this.casos.pistaRespuesta(caso.id) : null,
        contacto: this.casos.contactoContraparte(caso.id),
        enRevision: !!caso.reporte && !caso.reporte.resolucion,
      };
    }),
  );

  protected async aceptar(c: Caso, nombre: string): Promise<void> {
    const r = await this.dialogo().abrir({
      titulo: `¿Aceptar el reclamo de ${nombre}?`,
      texto: 'Ambos verán el contacto del otro para coordinar la entrega.',
      confirmar: 'Sí, aceptar',
    });
    if (r !== null)
      this.ejecutar(() => this.casos.aceptar(c.id), 'Reclamo aceptado. Ya puedes ver su contacto.');
  }

  protected async rechazar(c: Caso, nombre: string): Promise<void> {
    const nota = await this.dialogo().abrir({
      titulo: `¿Rechazar el reclamo de ${nombre}?`,
      texto: 'No podrá volver a reclamar este objeto.',
      confirmar: 'Sí, rechazar',
      peligro: true,
      motivo: { etiqueta: 'Nota para quien reclama', opcional: true },
    });
    if (nota !== null)
      this.ejecutar(() => this.casos.rechazar(c.id, nota || undefined), 'Reclamo rechazado.');
  }

  protected async entregar(c: Caso, nombre: string): Promise<void> {
    const r = await this.dialogo().abrir({
      titulo: '¿Ya entregaste el objeto?',
      texto: `Le pediremos a ${nombre} que confirme que lo recibió.`,
      confirmar: 'Sí, lo entregué',
    });
    if (r !== null)
      this.ejecutar(() => this.casos.marcarEntregado(c.id), 'Marcado como entregado.');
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

  protected publicar(): void {
    void this.router.navigate(['/publicar'], { queryParams: { tipo: 'encontrado' } });
  }
}
