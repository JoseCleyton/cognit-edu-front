import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';

import { RiskMonitor, RiskMonitorService } from './risk-monitor.service';

@Component({
  selector: 'app-risk-monitor',
  standalone: true,
  imports: [MatCardModule, MatTableModule],
  templateUrl: './risk-monitor.component.html',
  styleUrl: './risk-monitor.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RiskMonitorComponent implements OnInit {
  private readonly service = inject(RiskMonitorService);

  protected readonly columns = ['student', 'className', 'type', 'level', 'reason'];
  protected readonly data = signal<RiskMonitor | null>(null);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.service.load().subscribe({
      next: (monitor) => this.data.set(monitor),
      error: () => this.error.set('Não foi possível carregar o monitor de risco.'),
    });
  }

  protected typeLabel(type: string): string {
    return type === 'EVASAO' ? 'Evasão (faltas)' : 'Desempenho';
  }

  protected levelLabel(level: string): string {
    return level === 'CRITICO' ? 'Crítico' : level === 'ALTO' ? 'Alto' : 'Moderado';
  }
}
