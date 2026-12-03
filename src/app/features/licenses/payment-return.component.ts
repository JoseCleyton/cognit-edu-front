import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from '../../../environments/environment';
import { ActivateAccountComponent } from '../auth/activate-account.component';

interface PublicRequestStatus {
  status: string;
  paymentStatus: string;
}

@Component({
  selector: 'app-payment-return',
  standalone: true,
  imports: [RouterLink, ActivateAccountComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="payment-return">
      <h1>Retorno do pagamento</h1>
      <p role="status">{{ message() }}</p>
      @if (confirmed()) {
        <app-activate-account [requestId]="requestId" [paymentConfirmed]="true" />
      }
      @if (requestId && !confirmed()) {
        <button type="button" [disabled]="checking()" (click)="confirm()">Verificar novamente</button>
      }
      <a routerLink="/">Voltar ao início</a>
    </main>
  `,
  styles: [`
    .payment-return { max-width: 40rem; margin: 4rem auto; padding: 2rem; }
    button, a { margin-right: 1rem; }
  `],
})
export class PaymentReturnComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly checking = signal(false);
  protected readonly confirmed = signal(false);
  protected readonly message = signal('Aguardando informações do pagamento.');
  protected requestId: string | null = null;

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const reference = this.route.snapshot.queryParamMap.get('external_reference')
      ?? this.route.snapshot.queryParamMap.get('solicitacao');
    if (reference && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reference)) {
      this.requestId = reference;
    } else {
      try {
        this.requestId = sessionStorage.getItem('checkoutRequestId');
      } catch {
        this.message.set('Não foi possível recuperar a solicitação neste navegador.');
        return;
      }
    }
    if (!this.requestId) {
      this.message.set('Solicitação não encontrada. Retorne ao cadastro na mesma aba usada para iniciar o pagamento.');
    } else {
      this.message.set('Pagamento pendente. Se já pagou, verifique a confirmação.');
    }
    if (this.requestId) {
      this.http.get<PublicRequestStatus>(`${environment.apiUrl.replace(/\/$/, '')}/access-requests/${encodeURIComponent(this.requestId)}/status`)
        .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
          next: (status) => {
            if (status.paymentStatus === 'RECEIVED') this.showResult('approved');
          },
          error: () => this.message.set('Não foi possível consultar o pagamento. Tente verificar novamente.'),
        });
    }
  }

  protected confirm(): void {
    if (!this.requestId || this.checking()) return;
    this.checking.set(true);
    this.message.set('Consultando o Mercado Pago...');
    const url = `${environment.apiUrl.replace(/\/$/, '')}/access-requests/${encodeURIComponent(this.requestId)}/verify-payment`;
    this.http.post<PublicRequestStatus>(url, null).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (status) => this.showResult(status.paymentStatus === 'RECEIVED' ? 'approved' : status.paymentStatus),
      error: () => this.showError(),
    });
  }

  private showResult(status: string): void {
    this.checking.set(false);
    if (status === 'approved') {
      this.confirmed.set(true);
      this.message.set('Pagamento recebido com sucesso!');
      this.snackBar.open('Pagamento confirmado com sucesso!', 'Fechar', { duration: 5000 });
    } else if (status === 'rejected' || status === 'cancelled' || status === 'FAILED') {
      this.message.set('Pagamento não aprovado. Verifique a situação no Mercado Pago.');
    } else {
      this.message.set('Pagamento ainda não confirmado. Verifique novamente em alguns instantes.');
    }
  }

  private showError(): void {
    this.checking.set(false);
    this.message.set('Não foi possível confirmar o pagamento. Verifique novamente antes de iniciar outro checkout.');
  }
}
