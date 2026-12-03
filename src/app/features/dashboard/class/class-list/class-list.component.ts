import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';

import { SchoolClass, SchoolClassService } from '../class.service';

@Component({
  selector: 'app-class-list',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatTableModule, RouterLink],
  templateUrl: './class-list.component.html',
  styleUrl: './class-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassListComponent implements OnInit {
  private readonly service = inject(SchoolClassService);

  protected readonly columns = ['name', 'academicYear', 'school', 'actions'];
  protected readonly classes = signal<SchoolClass[]>([]);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected remove(schoolClass: SchoolClass): void {
    if (!confirm(`Excluir a turma "${schoolClass.name}"?`)) return;
    this.service.remove(schoolClass.id).subscribe({
      next: () => this.load(),
      error: (e) =>
        this.error.set(
          e.status === 409 ? 'Há professores vinculados a esta turma.' : 'Não foi possível excluir a turma.',
        ),
    });
  }

  private load(): void {
    this.error.set(null);
    this.service.list().subscribe({
      next: (classes) => this.classes.set(classes),
      error: () => this.error.set('Não foi possível carregar as turmas.'),
    });
  }
}
