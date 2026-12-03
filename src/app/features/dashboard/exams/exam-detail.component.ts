import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';

import { AnswerGrid, Exam, ExamPerformance, ExamService, Insights } from './exam.service';

const VALID = /^[A-E]?$/;

@Component({
  selector: 'app-exam-detail',
  standalone: true,
  imports: [DatePipe, DecimalPipe, MatButtonModule, MatCardModule, MatTableModule, MatTabsModule, RouterLink],
  templateUrl: './exam-detail.component.html',
  styleUrl: './exams.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamDetailComponent implements OnInit {
  private readonly service = inject(ExamService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly exam = signal<Exam | null>(null);
  protected readonly grid = signal<AnswerGrid | null>(null);
  protected readonly performance = signal<ExamPerformance | null>(null);
  protected readonly draft = signal<Record<string, string[]>>({});
  protected readonly saving = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly insights = signal<Insights | null>(null);
  protected readonly insightsBusy = signal(false);

  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly destroyRef = inject(DestroyRef);
  protected readonly invalid = computed(() =>
    Object.values(this.draft()).some((row) => row.some((cell) => !VALID.test(cell))),
  );

  private id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.service.get(this.id).subscribe({
      next: (exam) => {
        this.exam.set(exam);
        this.loadGrid();
        this.loadPerformance();
        this.loadInsights();
      },
      error: () => this.error.set('Avaliação não encontrada.'),
    });
    this.destroyRef.onDestroy(() => this.stopPolling());
  }

  protected generateInsights(): void {
    this.insightsBusy.set(true);
    this.error.set(null);
    this.service.generateInsights(this.id).subscribe({
      next: (insights) => this.applyInsights(insights),
      error: (e) => {
        this.insightsBusy.set(false);
        this.error.set(
          e.status === 429
            ? 'Limite diário de insights atingido.'
            : e.status === 422
              ? 'Lance as respostas antes de gerar insights.'
              : 'Não foi possível gerar os insights.',
        );
      },
    });
  }

  protected validateInsights(): void {
    this.service.validateInsights(this.id).subscribe({
      next: (insights) => this.insights.set(insights),
      error: () => this.error.set('Não foi possível validar os insights.'),
    });
  }

  protected toName = (student: { name: string }): string => student.name;

  protected priorityLabel(priority: string): string {
    return priority === 'HIGH' ? 'Alta' : priority === 'MEDIUM' ? 'Média' : 'Baixa';
  }

  private loadInsights(): void {
    this.service.insights(this.id).subscribe({
      next: (insights) => this.applyInsights(insights),
      error: () => undefined,
    });
  }

  private applyInsights(insights: Insights): void {
    this.insights.set(insights);
    this.stopPolling();
    if (insights.status === 'PENDING') {
      this.insightsBusy.set(true);
      this.pollTimer = setTimeout(() => this.loadInsights(), 3000);
    } else {
      this.insightsBusy.set(false);
    }
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }

  protected positions(): number[] {
    return (this.exam()?.questions ?? []).map((q) => q.position);
  }

  protected cell(studentId: string, index: number): string {
    return this.draft()[studentId]?.[index] ?? '';
  }

  protected edit(studentId: string, index: number, raw: string): void {
    const value = raw.trim().toUpperCase().slice(0, 1);
    this.draft.update((current) => {
      const row = [...(current[studentId] ?? [])];
      row[index] = value;
      return { ...current, [studentId]: row };
    });
    this.message.set(null);
  }

  protected save(): void {
    const grid = this.grid();
    if (!grid || this.invalid()) return;
    this.saving.set(true);
    this.error.set(null);
    const students = grid.students.map((s) => ({ studentId: s.studentId, answers: this.draft()[s.studentId] }));
    this.service.saveAnswers(this.id, students).subscribe({
      next: (saved) => {
        this.applyGrid(saved);
        this.saving.set(false);
        this.message.set('Respostas salvas e notas calculadas.');
        this.loadPerformance();
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Não foi possível salvar as respostas.');
      },
    });
  }

  protected remove(): void {
    if (!confirm('Excluir esta avaliação? As respostas e notas lançadas também serão apagadas.')) return;
    this.service.remove(this.id).subscribe({
      next: () => this.router.navigate(['/dashboard/exams']),
      error: () => this.error.set('Não foi possível excluir a avaliação.'),
    });
  }

  protected level(value: number): string {
    return value < 40 ? 'low' : value < 70 ? 'mid' : 'high';
  }

  protected options(counts: Record<string, number>): string {
    return Object.entries(counts)
      .map(([option, total]) => `${option}: ${total}`)
      .join('  ');
  }

  private loadGrid(): void {
    this.service.answers(this.id).subscribe({
      next: (grid) => this.applyGrid(grid),
      error: () => this.error.set('Não foi possível carregar as respostas.'),
    });
  }

  private loadPerformance(): void {
    this.service.performance(this.id).subscribe({
      next: (performance) => this.performance.set(performance),
      error: () => this.error.set('Não foi possível carregar o desempenho.'),
    });
  }

  private applyGrid(grid: AnswerGrid): void {
    this.grid.set(grid);
    const draft: Record<string, string[]> = {};
    grid.students.forEach((s) => (draft[s.studentId] = s.answers.map((a) => a ?? '')));
    this.draft.set(draft);
  }
}
