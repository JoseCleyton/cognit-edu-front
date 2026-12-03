import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

import { School, SchoolService } from '../school/school.service';
import { CalendarDay, CalendarKind, CalendarService } from './calendar.service';

const KIND_LABEL: Record<CalendarKind, string> = {
  NATIONAL_HOLIDAY: 'Feriado nacional',
  OPTIONAL_HOLIDAY: 'Ponto facultativo',
  LOCAL_HOLIDAY: 'Feriado local',
  RECESS: 'Recesso / dia não letivo',
};

const WRITABLE_KINDS: CalendarKind[] = ['LOCAL_HOLIDAY', 'RECESS', 'NATIONAL_HOLIDAY', 'OPTIONAL_HOLIDAY'];

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [
    DatePipe,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatTableModule,
    ReactiveFormsModule,
  ],
  templateUrl: './calendar.component.html',
  styleUrl: './calendar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarComponent implements OnInit {
  private readonly service = inject(CalendarService);
  private readonly schoolService = inject(SchoolService);

  protected readonly columns = ['date', 'kind', 'description', 'actions'];
  protected readonly kinds = WRITABLE_KINDS;
  protected readonly schools = signal<School[]>([]);
  protected readonly days = signal<CalendarDay[]>([]);
  protected readonly error = signal<string | null>(null);

  protected readonly filter = inject(FormBuilder).nonNullable.group({
    schoolId: ['', Validators.required],
    year: [new Date().getFullYear(), [Validators.required, Validators.min(2000), Validators.max(2100)]],
  });
  protected readonly form = inject(FormBuilder).nonNullable.group({
    date: ['', Validators.required],
    kind: ['LOCAL_HOLIDAY' as CalendarKind, Validators.required],
    description: ['', [Validators.required, Validators.maxLength(200)]],
  });

  ngOnInit(): void {
    this.schoolService.list().subscribe({
      next: (schools) => {
        this.schools.set(schools);
        if (schools.length > 0) {
          this.filter.patchValue({ schoolId: schools[0].id });
          this.load();
        }
      },
      error: () => this.error.set('Não foi possível carregar as escolas.'),
    });
  }

  protected kindLabel(kind: CalendarKind): string {
    return KIND_LABEL[kind];
  }

  protected weekday(date: string): string {
    return new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' });
  }

  protected load(): void {
    if (this.filter.invalid) return;
    const { schoolId, year } = this.filter.getRawValue();
    this.error.set(null);
    this.service.list(schoolId, year).subscribe({
      next: (days) => this.days.set(days),
      error: () => this.error.set('Não foi possível carregar o calendário.'),
    });
  }

  protected add(): void {
    if (this.form.invalid || this.filter.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { schoolId, year } = this.filter.getRawValue();
    const { date, kind, description } = this.form.getRawValue();
    if (!date.startsWith(`${year}-`)) {
      this.error.set(`A data deve pertencer ao ano ${year}.`);
      return;
    }
    this.error.set(null);
    this.service.save(schoolId, date, kind, description.trim()).subscribe({
      next: () => {
        this.form.reset({ date: '', kind: 'LOCAL_HOLIDAY', description: '' });
        this.load();
      },
      error: (e) =>
        this.error.set(
          e.status === 422 ? 'Fins de semana já não são dias letivos.' : 'Não foi possível salvar a data.',
        ),
    });
  }

  protected remove(day: CalendarDay): void {
    if (!confirm(`Remover "${day.description}" do calendário? O dia voltará a ser letivo.`)) return;
    this.service.remove(this.filter.getRawValue().schoolId, day.date).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Não foi possível remover a data.'),
    });
  }
}
