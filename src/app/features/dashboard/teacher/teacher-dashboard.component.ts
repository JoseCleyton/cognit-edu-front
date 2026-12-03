import { DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

import { SuggestionStatus, TeacherDashboardService } from './teacher-dashboard.service';

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [DecimalPipe, PercentPipe, MatButtonModule, MatCardModule, MatIconModule],
  templateUrl: './teacher-dashboard.component.html',
  styleUrl: './teacher-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherDashboardComponent {
  private readonly service = inject(TeacherDashboardService);

  protected readonly data = toSignal(this.service.load());
  private readonly decisions = signal<Record<string, SuggestionStatus>>({});

  protected readonly pendingCount = computed(
    () => (this.data()?.suggestions ?? []).filter((s) => this.statusOf(s.id, s.status) === 'PENDENTE').length,
  );

  protected statusOf(id: string, initial: SuggestionStatus): SuggestionStatus {
    return this.decisions()[id] ?? initial;
  }

  protected decide(id: string, status: SuggestionStatus): void {
    this.decisions.update((d) => ({ ...d, [id]: status }));
  }
}
