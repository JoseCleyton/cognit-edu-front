import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';

import { SchoolClass, SchoolClassService } from '../../class/class.service';
import { School, SchoolService } from '../../school/school.service';
import { Subject, SubjectService } from '../../subject/subject.service';
import { TeacherPayload, TeacherService } from '../teacher.service';

@Component({
  selector: 'app-teacher-new',
  standalone: true,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './teacher-new.component.html',
  styleUrl: './teacher-new.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherNewComponent implements OnInit {
  // Bound from the ":id" route param (withComponentInputBinding); absent when creating.
  readonly id = input<string>();

  private readonly service = inject(TeacherService);
  private readonly schoolService = inject(SchoolService);
  private readonly classService = inject(SchoolClassService);
  private readonly subjectService = inject(SubjectService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly schools = signal<School[]>([]);
  protected readonly classes = signal<SchoolClass[]>([]);
  protected readonly subjects = signal<Subject[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    address: ['', Validators.maxLength(300)],
    phone: ['', Validators.maxLength(20)],
    email: ['', [Validators.email, Validators.maxLength(200)]],
    schoolId: ['', Validators.required],
    schoolClassId: [''],
    subjectId: [''],
  });

  ngOnInit(): void {
    this.schoolService.list().subscribe({
      next: (schools) => this.schools.set(schools),
      error: () => this.error.set('Não foi possível carregar as escolas.'),
    });

    // Classes and subjects belong to a school, so they follow the selected school.
    this.form.controls.schoolId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((schoolId) => {
        this.form.patchValue({ schoolClassId: '', subjectId: '' });
        this.loadSchoolOptions(schoolId);
      });

    const id = this.id();
    if (!id) return;
    this.service.get(id).subscribe({
      next: (t) => {
        this.loadSchoolOptions(t.schoolId);
        this.form.patchValue(
          {
            name: t.name,
            address: t.address ?? '',
            phone: t.phone ?? '',
            email: t.email ?? '',
            schoolId: t.schoolId,
            schoolClassId: t.schoolClassId ?? '',
            subjectId: t.subjectId ?? '',
          },
          { emitEvent: false },
        );
      },
      error: () => this.error.set('Não foi possível carregar o professor.'),
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, address, phone, email, schoolId, schoolClassId, subjectId } = this.form.getRawValue();
    const payload: TeacherPayload = {
      name,
      address: address || null,
      phone: phone || null,
      email: email || null,
      schoolId,
      schoolClassId: schoolClassId || null,
      subjectId: subjectId || null,
    };
    const id = this.id();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: () => this.router.navigateByUrl('/dashboard/teachers'),
      error: (e) =>
        this.error.set(
          e.status === 409
            ? 'Esta turma já possui um professor para esta disciplina.'
            : 'Não foi possível salvar o professor.',
        ),
    });
  }

  private loadSchoolOptions(schoolId: string): void {
    if (!schoolId) {
      this.classes.set([]);
      this.subjects.set([]);
      return;
    }
    this.classService.list(schoolId).subscribe((classes) => this.classes.set(classes));
    this.subjectService.list(schoolId).subscribe((subjects) => this.subjects.set(subjects));
  }
}
