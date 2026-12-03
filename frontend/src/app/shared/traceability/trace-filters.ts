import { retainForm } from '../navigation/query-memory';
import { Component, inject, input, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { FieldError } from '../forms/field-error';
import { Session } from '../../core/auth/session';
import { AreaFilter } from '../../features/areas/components/area-filter';
import { TraceFiltersValue, optionalId, optionalPeruDate, peruDateRange } from './trace-query';
import { activityLabels } from './activity-labels';

const defaults: TraceFiltersValue = {
  usuarioId: null,
  areaId: null,
  documentoFinancieroId: null,
  registroFinancieroId: null,
  tipoAccion: '',
  tipoActividad: '',
  fechaDesde: '',
  fechaHasta: '',
  tamanoPagina: 20,
};

@Component({
  selector: 'app-trace-filters',
  imports: [ReactiveFormsModule, FieldError, AreaFilter],
  templateUrl: './trace-filters.html',
})
export class TraceFilters {
  readonly mode = input.required<'history' | 'activity'>();
  readonly busy = input(false);
  readonly apply = output<TraceFiltersValue>();
  private readonly fb = inject(FormBuilder);
  protected readonly auditor = inject(Session).identity()?.roles.includes('Auditor') ?? false;
  protected readonly activityOptions = Object.values(activityLabels);
  protected readonly form = this.fb.group(
    {
      usuarioId: this.fb.control<number | null>(null, optionalId),
      areaId: this.fb.control<number | null>(null, optionalId),
      documentoFinancieroId: this.fb.control<number | null>(null, optionalId),
      registroFinancieroId: this.fb.control<number | null>(null, optionalId),
      tipoAccion: this.fb.nonNullable.control<TraceFiltersValue['tipoAccion']>(''),
      tipoActividad: this.fb.nonNullable.control(''),
      fechaDesde: this.fb.nonNullable.control('', optionalPeruDate),
      fechaHasta: this.fb.nonNullable.control('', optionalPeruDate),
      tamanoPagina: this.fb.nonNullable.control(20),
    },
    { validators: peruDateRange },
  );
  constructor() {
    retainForm(() => this.mode() + '/formulario', this.form);
  }
  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.valid && !this.busy()) {
      const value = this.form.getRawValue();
      this.apply.emit({ ...value, areaId: this.auditor ? value.areaId : null });
    }
  }
  protected clear(): void {
    this.form.reset(defaults);
    this.submit();
  }
}
