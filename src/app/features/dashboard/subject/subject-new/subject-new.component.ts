import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';

import { School, SchoolService } from '../../school/school.service';
import { SubjectService } from '../subject.service';

@Component({
  selector: 'app-subject-new',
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
  templateUrl: './subject-new.component.html',
  styleUrl: './subject-new.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubjectNewComponent implements OnInit {
  // Bound from the ":id" route param (withComponentInputBinding); absent when creating.
  readonly id = input<string>();

  private readonly service = inject(SubjectService);
  private readonly schoolService = inject(SchoolService);
  private readonly router = inject(Router);

  protected readonly schools = signal<School[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    schoolId: ['', Validators.required],
  });

  ngOnInit(): void {
    this.schoolService.list().subscribe({
      next: (schools) => this.schools.set(schools),
      error: () => this.error.set('Não foi possível carregar as escolas.'),
    });

    const id = this.id();
    if (!id) return;
    this.service.get(id).subscribe({
      next: (s) => this.form.patchValue({ name: s.name, schoolId: s.schoolId }),
      error: () => this.error.set('Não foi possível carregar a disciplina.'),
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const payload = this.form.getRawValue();
    const id = this.id();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: () => this.router.navigateByUrl('/dashboard/subjects'),
      error: (e) =>
        this.error.set(
          e.status === 409 ? 'Disciplina já cadastrada para esta escola.' : 'Não foi possível salvar a disciplina.',
        ),
    });
  }
}
