import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { environment } from '../../../../environments/environment';

interface LearningContent {
  id: string;
  title: string;
  type: string;
  descriptorCode: string;
  component: string;
  gradeYear: number;
  url: string;
  description: string | null;
}

@Component({
  selector: 'app-learning-content-admin',
  standalone: true,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  templateUrl: './learning-content-admin.component.html',
  styleUrl: '../exams/exams.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LearningContentAdminComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/admin/learning-content`;

  protected readonly items = signal<LearningContent[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    type: ['VIDEO', Validators.required],
    descriptorCode: ['', [Validators.required, Validators.pattern(/^EF[0-9]{2}[A-Z]{2}[0-9]{2,3}$/)]],
    component: ['Matemática', [Validators.required, Validators.maxLength(100)]],
    url: ['', [Validators.required, Validators.maxLength(500), Validators.pattern(/^https?:\/\/\S+$/)]],
    description: ['', Validators.maxLength(1000)],
  });

  ngOnInit(): void {
    this.load();
  }

  protected add(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    const value = this.form.getRawValue();
    this.http.post<LearningContent>(this.url, { ...value, descriptorCode: value.descriptorCode.toUpperCase() }).subscribe({
      next: () => {
        this.saving.set(false);
        this.form.patchValue({ title: '', descriptorCode: '', url: '', description: '' });
        this.form.markAsUntouched();
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.error.set(e.status === 409 ? 'Conteúdo já cadastrado para este descritor.' : 'Não foi possível salvar.');
      },
    });
  }

  protected remove(item: LearningContent): void {
    if (!confirm(`Excluir "${item.title}"?`)) return;
    this.http.delete<void>(`${this.url}/${item.id}`).subscribe({
      next: () => this.load(),
      error: () => this.error.set('Não foi possível excluir.'),
    });
  }

  private load(): void {
    this.http.get<LearningContent[]>(this.url).subscribe({
      next: (items) => this.items.set(items),
      error: () => this.error.set('Não foi possível carregar o catálogo.'),
    });
  }
}
