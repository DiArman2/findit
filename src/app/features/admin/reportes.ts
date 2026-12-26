import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Caso } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { CasoEstado } from '../../shared/components/caso-estado/caso-estado';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';
import { FilaReporte, inyectarReportes } from './reportes-datos';

/** Casos reportados: la administración decide con ambas respuestas a la vista, sin ver contactos. */
@Component({
  selector: 'app-reportes',
  imports: [DatePipe, RouterLink, CasoEstado, ConfirmDialog, EmptyState, Icon],
  template: `
    @if (pendientes().length) {
      <ul class="lista">
        @for (f of pendientes(); track f.caso.id) {
          <li class="panel caso" [id]="'caso-' + f.caso.id" tabindex="-1">
            <div class="datos">
              <p class="etiqueta">Reporte pendiente</p>
              <h3>
                <a [routerLink]="['/objeto', f.caso.publicacionId]">{{ f.pub?.titulo }}</a>
              </h3>
              <div class="caja reporte">
                <span class="ayuda"
                  ><app-icon nombre="bandera" [tam]="16" /> {{ f.autor }} ({{ f.rol }}) ·
                  {{ f.caso.reporte!.fecha | date: 'dd/MM/yyyy HH:mm' }}</span
                >
                {{ f.caso.reporte!.motivo }}
              </div>
              <p class="ayuda">Reclama: {{ f.reclama }} · Encontró: {{ f.encontro }}</p>
              <div class="caja">
                <span class="ayuda">Pregunta</span> {{ f.pub?.preguntaVerificacion }}
              </div>
              <div class="cajas">
                <div class="caja">
                  <span class="ayuda">Respuesta de quien reclama</span> {{ f.caso.respuesta }}
                </div>
                <div class="caja privada">
                  <span class="ayuda"
                    ><app-icon nombre="candado" [tam]="16" /> Respuesta correcta (privada)</span
                  >
                  {{ f.correcta }}
                </div>
              </div>
            </div>
            <div class="gestion">
              <app-caso-estado [caso]="f.caso" />
              <div class="acciones">
                <button
                  class="btn btn--bosque"
                  type="button"
                  [attr.aria-label]="'Resolver el reporte de ' + f.pub?.titulo"
                  (click)="resolver(f.caso, f.pub!.titulo)"
                >
                  <app-icon nombre="escudo" [tam]="18" /> Resolver
                </button>
              </div>
            </div>
          </li>
        }
      </ul>
    } @else {
      <app-empty-state
        icono="escudo"
        titulo="No hay reportes pendientes"
        texto="Aquí aparecen los casos que reporta alguna de las partes."
      />
    }

    @if (atendidos().length) {
      <details class="panel" [open]="atendidos().some(esCasoEnlazado)">
        <summary>
          Reportes resueltos ({{ atendidos().length }}) <app-icon nombre="abajo" [tam]="20" />
        </summary>
        <ul class="lista">
          @for (f of atendidos(); track f.caso.id) {
            <li class="caja resuelto" [id]="'caso-' + f.caso.id" tabindex="-1">
              <strong>{{ f.pub?.titulo ?? 'Publicación retirada o eliminada' }}</strong>
              <span class="ayuda"
                >{{ f.autor }} reportó el {{ f.caso.reporte!.fecha | date: 'dd/MM/yyyy HH:mm' }}:
                {{ f.caso.reporte!.motivo }}</span
              >
              @if (f.caso.reporte!.resolucion; as decision) {
                <p><app-icon nombre="check" [tam]="18" /> Decisión: {{ decision }}</p>
              } @else {
                <p>
                  <app-icon nombre="info" [tam]="18" /> Sin decisión: la publicación ya no existe.
                </p>
              }
            </li>
          }
        </ul>
      </details>
    }
    <app-confirm-dialog />
  `,
  styleUrls: ['../../shared/styles/casos.scss', './reportes.scss'],
})
export class Reportes {
  readonly caso = input<string>();
  private readonly auth = inject(AuthService);
  private readonly casos = inject(CasosService);
  private readonly pubs = inject(PublicacionesService);
  private readonly ejecutar = inyectarEjecutor();
  private readonly datos = inyectarReportes();
  private readonly dialogo = viewChild.required(ConfirmDialog);

  protected readonly pendientes = computed(() => this.datos.pendientes().map((f) => this.fila(f)));
  protected readonly atendidos = computed(() => this.datos.atendidos().map((f) => this.fila(f)));
  protected readonly esCasoEnlazado = (f: FilaReporte) => f.caso.id === Number(this.caso());

  private fila(f: FilaReporte) {
    const porId = f.caso.reporte!.porId;
    return {
      ...f,
      autor: this.auth.nombreUsuario(porId),
      rol: porId === f.caso.reclamanteId ? 'quien reclama' : 'quien encontró',
      reclama: this.auth.nombreUsuario(f.caso.reclamanteId),
      encontro: f.pub ? this.auth.nombreUsuario(this.casos.quienEncontro(f.caso)!) : '',
      correcta: this.pubs.respuestaPrivada(f.caso.publicacionId),
    };
  }

  protected async resolver(c: Caso, titulo: string): Promise<void> {
    const cerrado = c.estado === 'cerrado';
    const decision = await this.dialogo().abrir({
      titulo: 'Resolver el reporte',
      texto: cerrado
        ? `El caso de "${titulo}" ya está cerrado: solo se guardará tu decisión y ambas partes la recibirán.`
        : `El caso de "${titulo}" se cerrará y ambas partes recibirán tu decisión.`,
      confirmar: cerrado ? 'Guardar decisión' : 'Cerrar el caso',
      motivo: { etiqueta: 'Decisión', minimo: 5 },
    });
    if (decision !== null) {
      this.ejecutar(
        () => this.casos.resolverReporte(c.id, decision),
        'Reporte resuelto. Avisamos a ambas partes.',
      );
    }
  }
}
