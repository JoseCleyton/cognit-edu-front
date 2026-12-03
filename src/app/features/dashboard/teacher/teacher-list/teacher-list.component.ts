import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';

import { Teacher, TeacherService } from '../teacher.service';

@Component({
  selector: 'app-teacher-list',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatTableModule, RouterLink],
  templateUrl: './teacher-list.component.html',
  styleUrl: './teacher-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherListComponent implements OnInit {
  private readonly service = inject(TeacherService);

  protected readonly columns = ['name', 'school', 'class', 'subject', 'phone', 'actions'];
  protected readonly teachers = signal<Teacher[]>([]);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected remove(teacher: Teacher): void {
    if (!confirm(`Excluir o professor "${teacher.name}"?`)) return;
    this.service.remove(teacher.id).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Não foi possível excluir o professor.'),
    });
  }

  private load(): void {
    this.error.set(null);
    this.service.list().subscribe({
      next: (teachers) => this.teachers.set(teachers),
      error: () => this.error.set('Não foi possível carregar os professores.'),
    });
  }
}
