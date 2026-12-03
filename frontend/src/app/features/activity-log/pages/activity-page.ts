import { retainQuery, keepServerPage } from '../../../shared/navigation/query-memory';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityApi } from '../data-access/activity-api';
import { ActivityQuery, activityQuery } from '../models/requests/activity-query';
import {
  ActivityDetailResponse,
  ActivityPageResponse,
} from '../models/responses/activity-responses';
import { QueryState } from '../../../shared/http/query-state';
import { TraceFilters } from '../../../shared/traceability/trace-filters';
import { TraceFiltersValue } from '../../../shared/traceability/trace-query';
import { PeruTimestamp } from '../../../shared/traceability/peru-timestamp';
import { PageHeader } from '../../../shared/ui/page-header';
import { Feedback } from '../../../shared/ui/feedback';
import { Pagination } from '../../../shared/ui/pagination';
import { InformationDialog } from '../../../shared/ui/information-dialog';
import { activityLabel } from '../../../shared/traceability/activity-labels';
import { reportActivityFields } from '../models/report-activity-detail';

@Component({
  selector: 'app-activity-page',
  imports: [
    RouterLink,
    TraceFilters,
    PeruTimestamp,
    PageHeader,
    Feedback,
    Pagination,
    InformationDialog,
  ],
  templateUrl: './activity-page.html',
  styles: `
    .activity-description {
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }
  `,
})
export class ActivityPage {
  protected readonly activityLabel = activityLabel;
  protected readonly reportActivityFields = reportActivityFields;
  private readonly api = inject(ActivityApi);
  protected readonly list = new QueryState<ActivityQuery, ActivityPageResponse>((query) =>
    this.api.list(query),
  );
  protected readonly detail = new QueryState<number, ActivityDetailResponse>((id) =>
    this.api.detail(id),
  );
  protected readonly selected = signal<number | null>(null);
  protected readonly query = signal<ActivityQuery>({ pagina: 1, tamanoPagina: 20 });
  constructor() {
    retainQuery('bitacora/consulta', { query: this.query });
    keepServerPage(
      () => this.query().pagina,
      this.list.result,
      this.list.loading,
      (pagina) => {
        this.query.update((query) => ({ ...query, pagina }));
        this.load();
      },
    );
    this.load();
  }
  protected load(): void {
    this.closeDetail();
    this.list.load(this.query());
  }
  protected filter(value: TraceFiltersValue): void {
    this.query.set(activityQuery(value));
    this.load();
  }
  protected page(pagina: number): void {
    const result = this.list.result();
    if (!result || pagina < 1 || pagina > result.totalPaginas) return;
    this.query.update((query) => ({ ...query, pagina }));
    this.load();
  }
  protected show(id: number): void {
    this.selected.set(id);
    this.detail.load(id);
  }
  protected closeDetail(): void {
    this.detail.clear();
    this.selected.set(null);
  }
}
