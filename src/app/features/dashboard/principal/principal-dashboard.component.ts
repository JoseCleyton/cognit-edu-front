import { DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';

import { PrincipalDashboardService } from './principal-dashboard.service';

@Component({
  selector: 'app-principal-dashboard',
  standalone: true,
  imports: [DecimalPipe, PercentPipe, MatCardModule, MatIconModule, MatTableModule],
  templateUrl: './principal-dashboard.component.html',
  styleUrl: './principal-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrincipalDashboardComponent {
  private readonly service = inject(PrincipalDashboardService);

  protected readonly data = toSignal(this.service.load());
  protected readonly atRiskRate = computed(() => {
    const d = this.data();
    return d && d.totalStudents > 0 ? d.studentsAtRisk / d.totalStudents : 0;
  });

  protected readonly rankingColumns = ['position', 'className', 'teacher', 'studentCount', 'averageScore', 'alertCount'];
  protected readonly usageColumns = ['teacher', 'lastAccess', 'assessments', 'validated', 'pending'];

  protected scoreLevel(score: number): string {
    return score >= 8 ? 'score-good' : score >= 7 ? 'score-regular' : 'score-low';
  }

  protected heatClass(score: number | null): string {
    if (score === null) return 'heat-empty';
    return score >= 7.5 ? 'heat-good' : score >= 6.5 ? 'heat-regular' : score >= 6 ? 'heat-warn' : 'heat-low';
  }
}
