import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

import { Assignment, AttendanceService, AttendanceSheet, MyClasses } from './attendance.service';

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
  ],
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttendanceComponent implements OnInit {
  private readonly service = inject(AttendanceService);

  protected readonly columns = ['present', 'registration', 'name'];
  protected readonly info = signal<MyClasses | null>(null);
  protected readonly assignment = signal<Assignment | null>(null);
  protected readonly lesson = signal(1);
  protected readonly sheet = signal<AttendanceSheet | null>(null);
  protected readonly present = signal<ReadonlySet<string>>(new Set());
  protected readonly saving = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly lessons = computed(() =>
    Array.from({ length: this.info()?.maxLessons ?? 0 }, (_, index) => index + 1),
  );
  protected readonly editable = computed(() => this.sheet()?.schoolDay === true);
  protected readonly allPresent = computed(() => {
    const students = this.sheet()?.students ?? [];
    return students.length > 0 && students.every((s) => this.present().has(s.studentId));
  });
  protected readonly somePresent = computed(() => this.present().size > 0 && !this.allPresent());

  ngOnInit(): void {
    this.service.myClasses().subscribe({
      next: (info) => {
        this.info.set(info);
        if (info.assignments.length > 0) this.selectAssignment(info.assignments[0]);
      },
      error: () => this.error.set('Não foi possível carregar suas turmas.'),
    });
  }

  protected selectAssignment(assignment: Assignment): void {
    this.assignment.set(assignment);
    this.loadSheet();
  }

  protected selectLesson(lesson: number): void {
    this.lesson.set(lesson);
    this.loadSheet();
  }

  protected toggle(studentId: string, checked: boolean): void {
    const next = new Set(this.present());
    if (checked) next.add(studentId);
    else next.delete(studentId);
    this.present.set(next);
    this.message.set(null);
  }

  protected toggleAll(checked: boolean): void {
    const students = this.sheet()?.students ?? [];
    this.present.set(checked ? new Set(students.map((s) => s.studentId)) : new Set());
    this.message.set(null);
  }

  protected save(): void {
    const assignment = this.assignment();
    const today = this.info()?.today;
    if (!assignment || !today) return;
    this.saving.set(true);
    this.error.set(null);
    this.service
      .save(assignment.classId, assignment.subjectId, today, this.lesson(), [...this.present()])
      .subscribe({
        next: (sheet) => {
          this.applySheet(sheet);
          this.saving.set(false);
          this.message.set('Chamada registrada com sucesso.');
        },
        error: (e) => {
          this.saving.set(false);
          this.error.set(
            e.status === 422
              ? 'Não é possível registrar a chamada para esta data.'
              : 'Não foi possível salvar a chamada.',
          );
        },
      });
  }

  protected compareAssignments(a: Assignment | null, b: Assignment | null): boolean {
    return a?.classId === b?.classId && a?.subjectId === b?.subjectId;
  }

  private loadSheet(): void {
    const assignment = this.assignment();
    const today = this.info()?.today;
    if (!assignment || !today) return;
    this.message.set(null);
    this.error.set(null);
    this.service.sheet(assignment.classId, assignment.subjectId, today, this.lesson()).subscribe({
      next: (sheet) => this.applySheet(sheet),
      error: () => this.error.set('Não foi possível carregar a lista de alunos.'),
    });
  }

  private applySheet(sheet: AttendanceSheet): void {
    this.sheet.set(sheet);
    this.present.set(new Set(sheet.students.filter((s) => s.present).map((s) => s.studentId)));
  }
}
