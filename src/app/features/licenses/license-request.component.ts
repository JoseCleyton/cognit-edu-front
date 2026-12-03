import { CurrencyPipe, DatePipe, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';

import { environment } from '../../../environments/environment';
import { saveCheckoutActivation } from './checkout-activation';

type LicenseType = 'INDIVIDUAL' | 'SCHOOL' | 'NETWORK';
type BillingPeriod = 'MONTHLY' | 'ANNUAL';
type PaymentMethod = 'PIX' | 'CREDIT_CARD';

interface CreatedRequest {
  id: string;
  status: string;
  createdAt: string;
  activationToken: string;
}

interface LicensePricing {
  monthlyPrice: number;
  annualPrice: number;
  updatedAt: string;
}

interface PublicRequestStatus {
  status: string;
  paymentStatus: string;
}

interface CheckoutResult {
  checkoutId: string;
  url: string | null;
  qrCodeImage: string | null;
  qrCodePayload: string | null;
  qrCodeExpiresAt: string | null;
}

interface PreferenceResult {
  initPoint: string;
  sandboxInitPoint: string;
}

interface PixQrCode {
  image: string;
  payload: string;
  expiresAt: string | null;
}

function isValidTaxId(digits: string, individual: boolean): boolean {
  if (individual && digits.length === 11) {
    if (/^(\d)\1{10}$/.test(digits)) return false;
    for (let position = 9; position < 11; position++) {
      let sum = 0;
      for (let index = 0; index < position; index++) {
        sum += Number(digits[index]) * (position + 1 - index);
      }
      const checkDigit = (sum * 10) % 11;
      if ((checkDigit === 10 ? 0 : checkDigit) !== Number(digits[position])) return false;
    }
    return true;
  }
  if (!individual && digits.length === 14) {
    if (/^(\d)\1{13}$/.test(digits)) return false;
    for (let position = 12; position < 14; position++) {
      let sum = 0;
      for (let index = 0; index < position; index++) {
        sum += Number(digits[index]) * (((position - 1 - index) % 8) + 2);
      }
      const remainder = sum % 11;
      const checkDigit = remainder < 2 ? 0 : 11 - remainder;
      if (checkDigit !== Number(digits[position])) return false;
    }
    return true;
  }
  return false;
}

@Component({
  selector: 'app-license-request',
  standalone: true,
  imports: [
    CurrencyPipe,
    DatePipe,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './license-request.component.html',
  styleUrl: './license-request.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicenseRequestComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly snackBar = inject(MatSnackBar);
  private readonly accessRequestsUrl = `${environment.apiUrl.replace(/\/$/, '')}/access-requests`;
  private readonly pricingUrl = `${environment.apiUrl.replace(/\/$/, '')}/license-pricing`;

  protected readonly saving = signal(false);
  protected readonly paying = signal(false);
  protected readonly checking = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly pricingError = signal<string | null>(null);
  protected readonly pricing = signal<LicensePricing | null>(null);
  protected readonly requestId = signal<string | null>(null);
  protected readonly step = signal<1 | 2>(1);
  protected readonly billingPeriod = signal<BillingPeriod>('MONTHLY');
  protected readonly paymentMethod = signal<PaymentMethod>('PIX');
  protected readonly pixQrCode = signal<PixQrCode | null>(null);
  protected readonly pixCopied = signal(false);
  protected readonly returnMessage = signal<string | null>(null);
  protected readonly paymentStatus = signal<string | null>(null);
  protected readonly licenseType = signal<LicenseType>('INDIVIDUAL');
  protected readonly localCheckoutPro = environment.localCheckoutPro;

  protected readonly form = this.fb.group({
    licenseType: ['INDIVIDUAL' as LicenseType, Validators.required],
    applicantName: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(320)]],
    phone: ['', [Validators.required, Validators.pattern(/^(?:\+55[ .-]?)?\(?[0-9]{2}\)?[ .-]?[0-9]{4,5}[ .-]?[0-9]{4}$/)]],
    address: ['', [Validators.required, Validators.maxLength(500)]],
    addressNumber: ['', [Validators.required, Validators.maxLength(20)]],
    complement: ['', Validators.maxLength(120)],
    neighborhood: ['', [Validators.required, Validators.maxLength(120)]],
    postalCode: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
    occupation: ['', [Validators.required, Validators.maxLength(120)]],
    taxId: ['', [Validators.required, Validators.maxLength(18)]],
    organizationName: ['', Validators.maxLength(200)],
    contactConsent: [false, Validators.requiredTrue],
  });

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.http.get<LicensePricing>(this.pricingUrl).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (pricing) => this.pricing.set(pricing),
      error: () => this.pricingError.set('Não foi possível carregar os valores dos planos.'),
    });
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const requestId = params.get('solicitacao');
      if (!requestId) return;
      this.requestId.set(requestId);
      this.step.set(2);
      this.loadPaymentStatus(requestId);
    });
  }

  protected selectLicense(type: LicenseType): void {
    this.licenseType.set(type);
    this.form.controls.licenseType.setValue(type);
  }

  protected submitRegistration(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const formValue = this.form.getRawValue();
    const digits = formValue.taxId.replace(/\D/g, '');
    if (!isValidTaxId(digits, formValue.licenseType === 'INDIVIDUAL')) {
      this.error.set(formValue.licenseType === 'INDIVIDUAL'
        ? 'Informe um CPF válido.'
        : 'Informe um CNPJ válido.');
      return;
    }
    if (formValue.licenseType !== 'INDIVIDUAL' && !formValue.organizationName.trim()) {
      this.error.set('Informe o nome da escola ou da rede.');
      return;
    }
    this.error.set(null);
    this.saving.set(true);
    this.http.post<CreatedRequest>(this.accessRequestsUrl, {
      ...formValue,
      taxId: digits,
      organizationName: formValue.licenseType === 'INDIVIDUAL'
        ? formValue.applicantName
        : formValue.organizationName.trim(),
      billingPeriod: 'MONTHLY',
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (request) => {
        this.requestId.set(request.id);
        this.step.set(2);
        this.saving.set(false);
        try {
          saveCheckoutActivation(request.id, request.activationToken);
        } catch {
          this.error.set('Não foi possível salvar o acesso neste navegador. Use o link enviado por e-mail para criar a senha.');
        }
        history.replaceState(null, '', `/cadastro?solicitacao=${encodeURIComponent(request.id)}`);
      },
      error: () => {
        this.error.set('Não foi possível registrar seus dados. Confira as informações e tente novamente.');
        this.saving.set(false);
      },
    });
  }

  protected pay(): void {
    const id = this.requestId();
    if (!id || this.paying()) return;
    this.error.set(null);
    this.paying.set(true);
    if (this.localCheckoutPro) {
      this.http.post<PreferenceResult>(`${environment.apiUrl.replace(/\/$/, '')}/checkout/preferencia`, {
        requestId: id,
        billingPeriod: this.billingPeriod(),
      }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (preference) => {
          this.paying.set(false);
          if (!preference.sandboxInitPoint || !isPlatformBrowser(this.platformId)) {
            this.error.set('O Mercado Pago não retornou o endereço de teste do checkout.');
            return;
          }
          try {
            sessionStorage.setItem('checkoutRequestId', id);
          } catch {
            this.error.set('Não foi possível salvar a solicitação para confirmar o pagamento neste navegador.');
            return;
          }
          window.location.assign(preference.sandboxInitPoint);
        },
        error: (e) => this.checkoutError(e.status),
      });
      return;
    }
    this.http.post<CheckoutResult>(`${this.accessRequestsUrl}/${id}/checkout`, {
      paymentMethod: this.paymentMethod(),
      billingPeriod: this.billingPeriod(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (checkout) => {
        this.paying.set(false);
        if (checkout.url && isPlatformBrowser(this.platformId)) {
          window.location.assign(checkout.url);
        } else if (checkout.qrCodeImage && checkout.qrCodePayload) {
          this.paymentStatus.set('PENDING');
          this.pixQrCode.set({
            image: checkout.qrCodeImage,
            payload: checkout.qrCodePayload,
            expiresAt: checkout.qrCodeExpiresAt,
          });
        }
      },
      error: (e) => this.checkoutError(e.status),
    });
  }

  private checkoutError(status: number): void {
    this.error.set(status === 422
      ? 'O telefone cadastrado precisa incluir o DDD. Volte aos dados e faça um novo cadastro com o telefone completo.'
      : status === 503
        ? 'O pagamento ainda está sendo configurado. Seus dados foram salvos; tente novamente mais tarde.'
        : status === 409 || status === 502
          ? 'Este pagamento precisa ser verificado. Entre em contato com o suporte antes de iniciar outro cadastro.'
          : 'Não foi possível iniciar o pagamento. Tente novamente.');
    this.paying.set(false);
  }

  protected price(period: BillingPeriod): number | null {
    const prices = this.pricing();
    if (!prices) return null;
    return period === 'MONTHLY' ? prices.monthlyPrice : prices.annualPrice;
  }

  protected async copyPixCode(): Promise<void> {
    const payload = this.pixQrCode()?.payload;
    if (!payload || !navigator.clipboard) {
      this.error.set('Não foi possível copiar o código Pix neste navegador.');
      return;
    }
    try {
      await navigator.clipboard.writeText(payload);
      this.pixCopied.set(true);
    } catch {
      this.error.set('Não foi possível copiar o código Pix. Selecione e copie o código manualmente.');
    }
  }

  protected checkPaymentStatus(): void {
    const id = this.requestId();
    if (!id || this.checking()) return;
    this.checking.set(true);
    this.http.post<PublicRequestStatus>(`${this.accessRequestsUrl}/${id}/verify-payment`, null)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (status) => {
          this.checking.set(false);
          this.applyPaymentStatus(status);
          if (status.paymentStatus === 'RECEIVED') {
            this.snackBar.open('Pagamento confirmado com sucesso!', 'Fechar', { duration: 5000 });
          }
        },
        error: () => {
          this.checking.set(false);
          this.error.set('Não foi possível verificar o pagamento. Tente novamente.');
          if (this.returnMessage()) this.returnMessage.set('Não foi possível verificar o pagamento. Tente novamente.');
        },
      });
  }

  protected retryPayment(): void {
    this.returnMessage.set(null);
    this.step.set(2);
  }

  private loadPaymentStatus(id: string): void {
    this.http.get<PublicRequestStatus>(`${this.accessRequestsUrl}/${id}/status`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (status) => {
          this.applyPaymentStatus(status);
        },
        error: () => this.returnMessage.set('Não foi possível consultar o status agora. Consulte seu e-mail após a confirmação.'),
      });
  }

  private applyPaymentStatus(status: PublicRequestStatus): void {
    this.paymentStatus.set(status.paymentStatus);
    this.error.set(null);
    if (status.paymentStatus === 'RECEIVED') {
      this.returnMessage.set('Pagamento confirmado! Continue para criar sua senha.');
    } else if (status.paymentStatus === 'FAILED') {
      this.returnMessage.set('Este pagamento não foi concluído. Você pode iniciar uma nova tentativa.');
    } else if (status.paymentStatus === 'PENDING' && !this.pixQrCode()) {
      this.returnMessage.set('Pagamento pendente. Se já pagou, verifique a confirmação.');
    }
  }
}
