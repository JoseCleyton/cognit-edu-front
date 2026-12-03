import { ChangeDetectionStrategy, Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';

import { SchoolPayload, SchoolService } from '../school.service';

@Component({
  selector: 'app-school-form',
  standalone: true,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './school-new.component.html',
  styleUrl: './school-new.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolNewComponent implements OnInit {
  // Bound from the ":id" route param (withComponentInputBinding); absent when creating.
  readonly id = input<string>();

  private readonly service = inject(SchoolService);
  private readonly router = inject(Router);

  protected readonly error = signal<string | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    taxId: ['', Validators.maxLength(18)],
    address: ['', Validators.maxLength(300)],
    active: [true],
  });

  ngOnInit(): void {
    const id = this.id();
    if (!id) return;
    this.service.get(id).subscribe({
      next: (s) =>
        this.form.patchValue({ name: s.name, taxId: s.taxId ?? '', address: s.address ?? '', active: s.active }),
      error: () => this.error.set('Não foi possível carregar a escola.'),
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { name, taxId, address, active } = this.form.getRawValue();
    const payload: SchoolPayload = { name, taxId: taxId || null, address: address || null, active };
    const id = this.id();
    const request = id ? this.service.update(id, payload) : this.service.create(payload);
    request.subscribe({
      next: () => this.router.navigateByUrl('/dashboard/schools'),
      error: (e) => this.error.set(e.status === 409 ? 'CNPJ já cadastrado.' : 'Não foi possível salvar a escola.'),
    });
  }
}
