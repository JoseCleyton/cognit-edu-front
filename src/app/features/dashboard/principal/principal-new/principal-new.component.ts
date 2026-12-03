import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';

import { School, SchoolService } from '../../school/school.service';
import { PrincipalPayload, PrincipalService } from '../principal.service';

@Component({
  selector: 'app-principal-new',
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
  templateUrl: './principal-new.component.html',
  styleUrl: './principal-new.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrincipalNewComponent implements OnInit {
  // Bound from the ":id" route param (withComponentInputBinding); absent when creating.
  readonly id = input<string>();

  private readonly service = inject(PrincipalService);
  private readonly schoolService = inject(SchoolService);
  private readonly router = inject(Router);

  protected readonly schools = signal<School[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    birthDate: ['', Validators.required],
    address: ['', Validators.maxLength(300)],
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
      next: (p) =>
        this.form.patchValue({
          name: p.name,
          birthDate: p.birthDate,
          address: p.address ?? '',
          schoolId: p.schoolId,
        }),
      error: () => this.error.set('Não foi possível carregar o diretor.'),
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, birthDate, address, schoolId } = this.form.getRawValue();
    const payload: PrincipalPayload = { name, birthDate, address: address || null, schoolId };
    const id = this.id();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: () => this.router.navigateByUrl('/dashboard/principals'),
      error: () => this.error.set('Não foi possível salvar o diretor.'),
    });
  }
}
