import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

import { School, SchoolService } from '../school/school.service';
import { AcademicYear, AcademicYearService } from './academic-year.service';

@Component({
  selector: 'app-academic-year',
  standalone: true,
  imports: [
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    ReactiveFormsModule,
  ],
  templateUrl: './academic-year.component.html',
  styleUrl: './academic-year.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AcademicYearComponent implements OnInit {
  private readonly service = inject(AcademicYearService);
  private readonly schoolService = inject(SchoolService);

  protected readonly columns = ['year', 'period', 'minAverage', 'status'];
  protected readonly schools = signal<School[]>([]);
  protected readonly years = signal<AcademicYear[]>([]);
  protected readonly active = computed(() => this.years().find((y) => y.active) ?? null);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);

  protected readonly schoolId = inject(FormBuilder).nonNullable.control('', Validators.required);
  protected readonly newAverage = inject(FormBuilder).nonNullable.control(6, [
    Validators.required,
    Validators.min(0),
    Validators.max(10),
  ]);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    year: [new Date().getFullYear() + 1, [Validators.required, Validators.min(2000), Validators.max(2100)]],
    startDate: ['', Validators.required],
    endDate: ['', Validators.required],
    minAverage: [6, [Validators.required, Validators.min(0), Validators.max(10)]],
  });

  ngOnInit(): void {
    this.schoolService.list().subscribe({
      next: (schools) => {
        this.schools.set(schools);
        if (schools.length > 0) {
          this.schoolId.setValue(schools[0].id);
          this.load();
        }
      },
      error: () => this.error.set('Não foi possível carregar as escolas.'),
    });
  }

  protected load(): void {
    this.error.set(null);
    this.success.set(null);
    this.service.list(this.schoolId.value).subscribe({
      next: (years) => {
        this.years.set(years);
        const current = years.find((y) => y.active);
        if (current) this.newAverage.setValue(current.minAverage);
      },
      error: () => this.error.set('Não foi possível carregar os anos letivos.'),
    });
  }

  protected start(): void {
    if (this.form.invalid || this.schoolId.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { year, startDate, endDate } = this.form.getRawValue();
    if (endDate <= startDate) {
      this.error.set('A data final deve ser posterior à data inicial.');
      return;
    }
    const current = this.active();
    const warning = current ? ` O ano letivo ${current.year} será encerrado.` : '';
    if (!confirm(`Iniciar o ano letivo ${year}?${warning}`)) return;
    this.error.set(null);
    this.service.start(this.schoolId.value, this.form.getRawValue()).subscribe({
      next: () => {
        this.success.set(`Ano letivo ${year} iniciado.`);
        this.load();
      },
      error: (e) =>
        this.error.set(
          e.status === 409
            ? 'Este ano letivo já foi iniciado para a escola.'
            : e.status === 422
              ? 'Período inválido para o ano informado.'
              : 'Não foi possível iniciar o ano letivo.',
        ),
    });
  }

  protected saveAverage(): void {
    const current = this.active();
    if (!current || this.newAverage.invalid) return;
    this.service.updateMinAverage(this.schoolId.value, current.id, this.newAverage.value).subscribe({
      next: () => {
        this.success.set('Média mínima atualizada. Os alertas e situações já usam o novo valor.');
        this.load();
      },
      error: () => this.error.set('Não foi possível atualizar a média mínima.'),
    });
  }

  protected closeYear(): void {
    const current = this.active();
    if (!current || !confirm(`Encerrar o ano letivo ${current.year}?`)) return;
    this.service.close(this.schoolId.value, current.id).subscribe({
      next: () => {
        this.success.set(`Ano letivo ${current.year} encerrado.`);
        this.load();
      },
      error: () => this.error.set('Não foi possível encerrar o ano letivo.'),
    });
  }
}
