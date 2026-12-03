import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';

import { Principal, PrincipalService } from '../principal.service';

@Component({
  selector: 'app-principal-list',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatCardModule, MatIconModule, MatTableModule, RouterLink],
  templateUrl: './principal-list.component.html',
  styleUrl: './principal-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrincipalListComponent implements OnInit {
  private readonly service = inject(PrincipalService);

  protected readonly columns = ['name', 'school', 'birthDate', 'address', 'actions'];
  protected readonly principals = signal<Principal[]>([]);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.load();
  }

  protected remove(principal: Principal): void {
    if (!confirm(`Excluir o diretor "${principal.name}"?`)) return;
    this.service.remove(principal.id).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Não foi possível excluir o diretor.'),
    });
  }

  private load(): void {
    this.error.set(null);
    this.service.list().subscribe({
      next: (principals) => this.principals.set(principals),
      error: () => this.error.set('Não foi possível carregar os diretores.'),
    });
  }
}
