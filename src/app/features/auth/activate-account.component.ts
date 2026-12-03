import { HttpClient } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, Input, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { environment } from '../../../environments/environment';
import { clearCheckoutActivation, getCheckoutActivation } from '../licenses/checkout-activation';

@Component({
  selector: 'app-activate-account',
  standalone: true,
  imports: [MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule, RouterLink],
  template: `
    <main class="activation-page">
      <mat-card>
        <mat-card-content>
          <a class="brand" routerLink="/">CognitEdu</a>
          @if (checking()) {
            <p role="status">Consultando os dados de acesso...</p>
          } @else if (ready()) {
            @if (requestId) {
              <p role="status">Pagamento recebido com sucesso!</p>
            }
            <h1>Crie sua senha</h1>
            <p>Defina uma senha segura para ativar seu acesso ao CognitEdu.</p>
            <p>Seu usuário: <strong>{{ login() }}</strong></p>
            @if (error(); as message) { <p class="error" role="alert">{{ message }}</p> }
            <form [formGroup]="form" (ngSubmit)="submit()">
              <mat-form-field appearance="outline">
                <mat-label>Nova senha</mat-label>
                <input matInput type="password" formControlName="password" autocomplete="new-password" />
                <mat-hint>No mínimo 12 caracteres.</mat-hint>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Confirme a senha</mat-label>
                <input matInput type="password" formControlName="confirmation" autocomplete="new-password" />
              </mat-form-field>
              <button mat-flat-button color="primary" type="submit" [disabled]="saving()">
                {{ saving() ? 'Salvando...' : 'Criar senha' }}
              </button>
            </form>
          } @else {
            <h1>Crie sua senha</h1>
            @if (error(); as message) { <p class="error" role="alert">{{ message }}</p> }
          }
        </mat-card-content>
      </mat-card>
    </main>
  `,
  styles: [`
    .activation-page { display:grid; place-items:center; min-height:100vh; padding:24px; background:#f7f8fc; }
    mat-card { width:min(100%, 460px); border:1px solid #e5e9f2; border-radius:12px; }
    mat-card-content { display:grid; gap:12px; padding:32px; }
    .brand { color:#3658d4; font-weight:750; text-decoration:none; }
    h1 { margin:8px 0 0; color:#17234c; }
    p { color:#69748c; line-height:1.55; }
    form { display:grid; gap:8px; margin-top:8px; }
    .error { color:#b4232d; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivateAccountComponent implements OnInit {
  @Input() requestId: string | null = null;
  @Input() paymentConfirmed = false;
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/auth/activate`;
  private token = '';

  protected readonly saving = signal(false);
  protected readonly ready = signal(false);
  protected readonly checking = signal(false);
  protected readonly login = signal('');
  protected readonly error = signal<string | null>(null);
  protected readonly form = this.fb.group({
    password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(72)]],
    confirmation: ['', Validators.required],
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.requestId) {
      this.loadBrowserToken(this.requestId, this.paymentConfirmed);
      return;
    }
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.requestId = params.get('solicitacao');
      if (this.requestId) {
        this.loadBrowserToken(this.requestId, false);
        return;
      }
      this.token = params.get('token') ?? '';
      if (!this.token) this.error.set('O link de ativação está incompleto.');
      else this.loadActivationLogin();
    });
  }

  private loadBrowserToken(requestId: string, confirmed: boolean): void {
    try {
      this.token = getCheckoutActivation(requestId) ?? '';
    } catch {
      this.error.set('Não foi possível acessar a solicitação neste navegador. Use o link enviado por e-mail.');
      return;
    }
    if (!this.token) {
      this.error.set('Abra esta página na mesma aba do cadastro ou use o link enviado por e-mail.');
      return;
    }
    if (confirmed) {
      this.loadActivationLogin();
      return;
    }
    this.checking.set(true);
    this.http.get<{ paymentStatus: string }>(
      `${environment.apiUrl.replace(/\/$/, '')}/access-requests/${encodeURIComponent(requestId)}/status`,
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (status) => {
        this.checking.set(false);
        if (status.paymentStatus === 'RECEIVED') this.loadActivationLogin();
        else this.error.set('O pagamento ainda não foi confirmado. Retorne ao cadastro para verificá-lo.');
      },
      error: () => {
        this.checking.set(false);
        this.error.set('Não foi possível consultar o pagamento. Tente novamente.');
      },
    });
  }

  private loadActivationLogin(): void {
    this.ready.set(false);
    this.login.set('');
    this.error.set(null);
    this.checking.set(true);
    this.http.post<{ login: string }>(`${this.url}/details`, { token: this.token })
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (result) => {
          this.login.set(result.login);
          this.checking.set(false);
          this.ready.set(true);
        },
        error: (error) => {
          this.checking.set(false);
          this.error.set(error.status === 410
            ? 'Este link expirou ou já foi usado. Solicite um novo link ao suporte.'
            : 'Não foi possível consultar os dados de acesso. Atualize a página e tente novamente.');
        },
      });
  }

  protected submit(): void {
    if (!this.ready() || this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const { password, confirmation } = this.form.getRawValue();
    if (password !== confirmation) {
      this.error.set('As senhas não correspondem.');
      return;
    }
    this.error.set(null);
    this.saving.set(true);
    const url = this.requestId ? `${this.url}/browser` : this.url;
    this.http.post<{ login: string } | null>(url, { token: this.token, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (this.requestId) {
            try {
              clearCheckoutActivation(this.requestId);
            } catch {
              this.error.set('A senha foi criada, mas não foi possível limpar os dados deste navegador.');
            }
          }
          this.token = '';
          this.saving.set(false);
          void this.router.navigate(['/login'], {
            replaceUrl: true, state: { activatedLogin: result?.login ?? this.login() },
          });
        },
        error: (error) => {
          this.error.set(error.status === 410
            ? 'Este link expirou ou já foi usado. Solicite um novo link ao suporte.'
            : 'Não foi possível definir a senha. Confira os dados e tente novamente.');
          this.saving.set(false);
        },
      });
  }
}
