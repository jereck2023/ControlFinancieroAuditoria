import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { AreasApi } from '../data-access/areas-api';
import { AreaResponse } from '../models/responses/area-response';

@Component({
  selector: 'app-area-filter',
  imports: [ReactiveFormsModule],
  template: `
    <label [for]="fieldId()" class="form-label">Área institucional</label>
    <select [id]="fieldId()" class="form-select" [formControl]="control()">
      <option [ngValue]="null">Todas las áreas</option>
      @for (area of areas(); track area.areaId) {
        <option [ngValue]="area.areaId">{{ area.nombre }}{{ area.activo ? '' : ' (inactiva)' }}</option>
      }
    </select>
    @if (loading()) {
      <small class="form-text" role="status">Cargando áreas…</small>
    } @else if (failed()) {
      <small class="form-text" role="status">No se pudieron cargar las áreas.</small>
      <button type="button" class="btn btn-link btn-sm p-0 ms-1" (click)="load()">
        Reintentar
      </button>
    }
  `,
})
export class AreaFilter {
  readonly fieldId = input.required<string>();
  readonly control = input.required<FormControl<number | null>>();
  private readonly api = inject(AreasApi);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly areas = signal<AreaResponse[]>([]);
  protected readonly loading = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.failed.set(false);
    this.api
      .list()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (areas) => this.areas.set(areas),
        error: () => this.failed.set(true),
      });
  }
}
