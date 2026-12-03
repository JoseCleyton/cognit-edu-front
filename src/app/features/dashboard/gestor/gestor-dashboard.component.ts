import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, finalize, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';

import { GestorDashboardData, RiskLevel, RiskType, TeacherEngagement } from './gestor-dashboard.model';
import { GestorDashboardService } from './gestor-dashboard.service';

const RISK_LEVEL_LABEL: Record<RiskLevel, string> = {
  CRITICO: 'Crítico',
  ALTO: 'Alto',
  MODERADO: 'Moderado',
};

const RISK_TYPE_LABEL: Record<RiskType, string> = {
  RETENCAO: 'Retenção',
  EVASAO: 'Evasão',
};

@Component({
  selector: 'app-gestor-dashboard',
  standalone: true,
  imports: [DatePipe, DecimalPipe, PercentPipe, MatButtonModule, MatCardModule, MatIconModule, MatTableModule],
  templateUrl: './gestor-dashboard.component.html',
  styleUrl: './gestor-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GestorDashboardComponent {
  private readonly service = inject(GestorDashboardService);

  protected readonly failed = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly refreshing = signal(false);
  private readonly refreshed = signal<GestorDashboardData | undefined>(undefined);
  private readonly loaded = toSignal(
    this.service.load().pipe(
      catchError((error: HttpErrorResponse) => {
        this.failed.set(true);
        this.errorMessage.set(
          error.status === 404
            ? 'O painel consolidado da rede ainda não foi gerado.'
            : 'Não foi possível carregar o painel da rede.',
        );
        return of(undefined);
      }),
    ),
  );
  protected readonly data = computed(() => this.refreshed() ?? this.loaded());
  protected readonly atRiskPercentage = computed(() => {
    const k = this.data()?.kpis;
    return k && k.totalStudents > 0 ? k.studentsAtRisk / k.totalStudents : 0;
  });

  protected readonly engagementColumns = ['school', 'teachers', 'assessments', 'suggestions'];

  protected refresh(): void {
    this.refreshing.set(true);
    this.failed.set(false);
    this.service
      .refresh()
      .pipe(finalize(() => this.refreshing.set(false)))
      .subscribe({
        next: (data) => this.refreshed.set(data),
        error: () => {
          this.errorMessage.set('Não foi possível atualizar o painel da rede.');
          this.failed.set(true);
        },
      });
  }

  protected levelLabel(level: RiskLevel): string {
    return RISK_LEVEL_LABEL[level];
  }

  protected typeLabel(type: RiskType): string {
    return RISK_TYPE_LABEL[type];
  }

  protected heatClass(score: number | null): string {
    if (score === null) return 'heat-empty';
    return score >= 7.5 ? 'heat-good' : score >= 6.5 ? 'heat-regular' : score >= 6 ? 'heat-warn' : 'heat-low';
  }

  protected engagementRate(row: TeacherEngagement): number {
    return row.totalTeachers > 0 ? row.activeTeachers / row.totalTeachers : 0;
  }
}
