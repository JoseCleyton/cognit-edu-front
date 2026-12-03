import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { Descriptor, ExamService } from './exam.service';

const BNCC_CODE = /^[A-Z]{2}[0-9]{2}[A-Z]{2,3}[0-9]{2,3}$/;

function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

@Component({
  selector: 'app-exam-new',
  standalone: true,
  imports: [
    MatAutocompleteModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './exam-new.component.html',
  styleUrl: './exams.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExamNewComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly exams = inject(ExamService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly options = ['A', 'B', 'C', 'D', 'E'];
  protected readonly today = localToday();
  protected readonly suggestions = signal<Descriptor[]>([]);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  private classId = '';
  private subjectId = '';

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(2000)],
    appliedOn: [localToday(), Validators.required],
    questions: this.fb.array([this.newQuestion(), this.newQuestion(), this.newQuestion()]),
  });

  protected get questions(): FormArray {
    return this.form.controls.questions;
  }

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.classId = params.get('classId') ?? '';
    this.subjectId = params.get('subjectId') ?? '';
    if (!this.classId || !this.subjectId) this.router.navigate(['/dashboard/exams']);
  }

  protected addQuestion(): void {
    if (this.questions.length < 60) this.questions.push(this.newQuestion());
  }

  protected removeQuestion(index: number): void {
    if (this.questions.length > 1) this.questions.removeAt(index);
  }

  protected search(query: string): void {
    const q = query.trim();
    if (q.length < 2) {
      this.suggestions.set([]);
      return;
    }
    this.exams.descriptors(q).subscribe({
      next: (items) => this.suggestions.set(items),
      error: () => this.suggestions.set([]),
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.error.set(null);
    this.exams
      .create({
        classId: this.classId,
        subjectId: this.subjectId,
        title: value.title.trim(),
        description: value.description.trim() || null,
        appliedOn: value.appliedOn,
        questions: value.questions.map((q: { code: string; option: string; statement: string }) => ({
          descriptorCode: q.code.trim().toUpperCase(),
          correctOption: q.option,
          statement: q.statement.trim() || null,
        })),
      })
      .subscribe({
        next: (exam) => this.router.navigate(['/dashboard/exams', exam.id]),
        error: (e) => {
          this.saving.set(false);
          this.error.set(
            e.status === 422 ? 'A data da avaliação não pode ser futura.' : 'Não foi possível criar a avaliação.',
          );
        },
      });
  }

  private newQuestion() {
    return this.fb.group({
      code: ['', [Validators.required, Validators.pattern(BNCC_CODE)]],
      option: ['A', Validators.required],
      statement: ['', Validators.maxLength(500)],
    });
  }
}
