import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';

import { School, SchoolService } from '../school.service';

@Component({
  selector: 'app-school-list',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatIconModule, MatTableModule, RouterLink],
  templateUrl: './school-list.component.html',
  styleUrl: './school-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchoolListComponent implements OnInit {
  private readonly service = inject(SchoolService);

  protected readonly columns = ['name', 'taxId', 'address', 'active', 'actions'];
  protected readonly schools = signal<School[]>([]);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected remove(school: School): void {
    if (!confirm(`Excluir a escola "${school.name}"?`)) return;
    this.service.remove(school.id).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Não foi possível excluir a escola.'),
    });
  }

  private load(): void {
    this.error.set(null);
    this.service.list().subscribe({
      next: (schools) => this.schools.set(schools),
      error: () => this.error.set('Não foi possível carregar as escolas.'),
    });
  }
}
