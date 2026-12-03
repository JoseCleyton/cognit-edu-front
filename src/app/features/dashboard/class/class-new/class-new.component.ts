import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';

import { School, SchoolService } from '../../school/school.service';
import { SchoolClassService } from '../class.service';

@Component({
  selector: 'app-class-new',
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
  templateUrl: './class-new.component.html',
  styleUrl: './class-new.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassNewComponent implements OnInit {
  // Bound from the ":id" route param (withComponentInputBinding); absent when creating.
  readonly id = input<string>();

  private readonly service = inject(SchoolClassService);
  private readonly schoolService = inject(SchoolService);
  private readonly router = inject(Router);

  protected readonly schools = signal<School[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    schoolId: ['', Validators.required],
    name: ['', [Validators.required, Validators.maxLength(100)]],
    academicYear: [new Date().getFullYear(), [Validators.required, Validators.min(2000), Validators.max(2100)]],
  });

  ngOnInit(): void {
    this.schoolService.list().subscribe({
      next: (schools) => this.schools.set(schools),
      error: () => this.error.set('Não foi possível carregar as escolas.'),
    });

    const id = this.id();
    if (!id) return;
    this.service.get(id).subscribe({
      next: (c) => this.form.patchValue({ name: c.name, academicYear: c.academicYear, schoolId: c.schoolId }),
      error: () => this.error.set('Não foi possível carregar a turma.'),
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
      next: () => this.router.navigateByUrl('/dashboard/classes'),
      error: (e) =>
        this.error.set(
          e.status === 409
            ? 'Turma já cadastrada para esta escola e ano letivo.'
            : 'Não foi possível salvar a turma.',
        ),
    });
  }
}
