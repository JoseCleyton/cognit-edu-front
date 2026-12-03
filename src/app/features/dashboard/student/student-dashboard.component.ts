import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';

import { AlunoDashboardData, AlunoDashboardService } from './student-dashboard.service';

const TYPE_LABEL: Record<string, string> = { VIDEO: 'Vídeo', LEITURA: 'Leitura', DESAFIO: 'Desafio' };

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [DatePipe, DecimalPipe, PercentPipe, MatButtonModule, MatCardModule, MatCheckboxModule, MatIconModule],
  templateUrl: './student-dashboard.component.html',
  styleUrl: './student-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StudentDashboardComponent implements OnInit {
  private readonly service = inject(AlunoDashboardService);

  protected readonly data = signal<AlunoDashboardData | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly refreshing = signal(false);

  protected readonly progress = computed(() => {
    const trail = this.data()?.trail ?? [];
    return trail.length ? trail.filter((s) => s.done).length / trail.length : 0;
  });

  ngOnInit(): void {
    this.service.load().subscribe({
      next: (data) => this.data.set(data),
      error: (e) =>
        this.error.set(
          e.status === 404
            ? 'Seu login ainda não está vinculado a um cadastro de aluno. Fale com a secretaria.'
            : 'Não foi possível carregar seu painel.',
        ),
    });
  }

  protected typeLabel(type: string): string {
    return TYPE_LABEL[type] ?? type;
  }

  protected refresh(): void {
    this.refreshing.set(true);
    this.service.refreshTrail().subscribe({
      next: (data) => {
        this.data.set(data);
        this.refreshing.set(false);
      },
      error: () => {
        this.refreshing.set(false);
        this.error.set('Não foi possível atualizar a trilha.');
      },
    });
  }

  protected toggle(id: string, done: boolean): void {
    this.setDone(id, done);
    this.service.markStep(id, done).subscribe({
      error: () => {
        this.setDone(id, !done);
        this.error.set('Não foi possível salvar o progresso.');
      },
    });
  }

  private setDone(id: string, done: boolean): void {
    this.data.update((d) => (d ? { ...d, trail: d.trail.map((s) => (s.id === id ? { ...s, done } : s)) } : d));
  }
}
