import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';

import { Subject, SubjectService } from '../subject.service';

@Component({
  selector: 'app-subject-list',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatTableModule, RouterLink],
  templateUrl: './subject-list.component.html',
  styleUrl: './subject-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubjectListComponent implements OnInit {
  private readonly service = inject(SubjectService);

  protected readonly columns = ['name', 'school', 'actions'];
  protected readonly subjects = signal<Subject[]>([]);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected remove(subject: Subject): void {
    if (!confirm(`Excluir a disciplina "${subject.name}"?`)) return;
    this.service.remove(subject.id).subscribe({
      next: () => this.load(),
      error: (e) =>
        this.error.set(
          e.status === 409 ? 'Há professores vinculados a esta disciplina.' : 'Não foi possível excluir a disciplina.',
        ),
    });
  }

  private load(): void {
    this.error.set(null);
    this.service.list().subscribe({
      next: (subjects) => this.subjects.set(subjects),
      error: () => this.error.set('Não foi possível carregar as disciplinas.'),
    });
  }
}
