import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

import { Assignment, AttendanceService } from '../attendance/attendance.service';
import { ClassStatus, ExamService, ExamSummary } from './exam.service';

@Component({
  selector: 'app-exam-list',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    MatTableModule,
    RouterLink,
  ],
  templateUrl: './exam-list.component.html',
  styleUrl: './exams.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamListComponent implements OnInit {
  private readonly exams = inject(ExamService);
  private readonly attendance = inject(AttendanceService);
  private readonly router = inject(Router);

  protected readonly columns = ['title', 'appliedOn', 'questions', 'graded', 'actions'];
  protected readonly assignments = signal<Assignment[]>([]);
  protected readonly assignment = signal<Assignment | null>(null);
  protected readonly items = signal<ExamSummary[]>([]);
  protected readonly classStatus = signal<ClassStatus | null>(null);
  protected readonly statusColumns = ['student', 'average', 'status'];
  protected readonly loaded = signal(false);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.attendance.myClasses().subscribe({
      next: (info) => {
        this.assignments.set(info.assignments);
        this.loaded.set(true);
        if (info.assignments.length > 0) this.select(info.assignments[0]);
      },
      error: () => {
        this.loaded.set(true);
        this.error.set('Não foi possível carregar suas turmas.');
      },
    });
  }

  protected select(assignment: Assignment): void {
    this.assignment.set(assignment);
    this.error.set(null);
    this.exams.list(assignment.classId, assignment.subjectId).subscribe({
      next: (items) => this.items.set(items),
      error: () => this.error.set('Não foi possível carregar as avaliações.'),
    });
    this.exams.classStatus(assignment.classId, assignment.subjectId).subscribe({
      next: (status) => this.classStatus.set(status),
      error: () => this.classStatus.set(null),
    });
  }

  protected statusLabel(status: string): string {
    return { APROVADO: 'Aprovado', RECUPERACAO: 'Em recuperação', REPROVADO: 'Reprovado', SEM_NOTAS: 'Sem notas' }[
      status
    ] as string;
  }

  protected compare(a: Assignment | null, b: Assignment | null): boolean {
    return a?.classId === b?.classId && a?.subjectId === b?.subjectId;
  }

  protected create(): void {
    const a = this.assignment();
    if (a) this.router.navigate(['/dashboard/exams/new'], { queryParams: { classId: a.classId, subjectId: a.subjectId } });
  }

  protected remove(exam: ExamSummary): void {
    const warning = exam.gradedStudents > 0 ? ' As respostas e notas lançadas também serão apagadas.' : '';
    if (!confirm(`Excluir a avaliação "${exam.title}"?${warning}`)) return;
    this.exams.remove(exam.id).subscribe({
      next: () => this.items.update((list) => list.filter((e) => e.id !== exam.id)),
      error: () => this.error.set('Não foi possível excluir a avaliação.'),
    });
  }
}
