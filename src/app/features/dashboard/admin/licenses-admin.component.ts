import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { environment } from '../../../../environments/environment';

type LicenseType = 'NETWORK' | 'SCHOOL' | 'INDIVIDUAL';
type LicenseStatus = 'PROVISIONAL' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
type BillingPeriod = 'MONTHLY' | 'ANNUAL';
type AccessRequestStatus = 'REQUESTED' | 'PAYMENT_PENDING' | 'PAID' | 'REJECTED';
type PaymentStatus = 'NOT_STARTED' | 'PENDING' | 'RECEIVED' | 'OVERDUE' | 'FAILED' | 'REFUNDED';

interface License {
  id: string;
  type: LicenseType | null;
  status: LicenseStatus;
  networkName: string | null;
  networkId: string | null;
  tenantName: string | null;
  tenantId: string | null;
  createdAt: string;
  expiresOn: string | null;
  manuallyGranted: boolean;
}

interface LicensePage {
  items: License[];
  page: number;
  size: number;
  hasNext: boolean;
}

interface AccessRequest {
  id: string;
  licenseType: LicenseType;
  billingPeriod: BillingPeriod;
  applicantName: string;
  email: string;
  phone: string;
  address: string;
  occupation: string;
  taxId: string;
  organizationName: string;
  status: AccessRequestStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: 'PIX' | 'CREDIT_CARD' | 'PIX_AUTOMATIC' | 'CHECKOUT_PRO' | null;
  priceCents: number | null;
  asaasCheckoutId: string | null;
  provisionedUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AccessRequestPage {
  items: AccessRequest[];
  page: number;
  size: number;
  hasNext: boolean;
}

interface LicensePricing {
  monthlyPrice: number;
  annualPrice: number;
  updatedAt: string;
}

@Component({
  selector: 'app-licenses-admin',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, MatButtonModule, MatCardModule, ReactiveFormsModule],
  templateUrl: './licenses-admin.component.html',
  styleUrl: '../exams/exams.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LicensesAdminComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/admin/licenses`;
  private readonly pricingUrl = `${this.url}/pricing`;
  private readonly pageSize = 25;

  protected readonly result = signal<LicensePage | null>(null);
  protected readonly requests = signal<AccessRequestPage | null>(null);
  protected readonly loading = signal(false);
  protected readonly requestsLoading = signal(false);
  protected readonly savingLicense = signal<string | null>(null);
  protected readonly pricingLoading = signal(false);
  protected readonly pricingSaving = signal(false);
  protected readonly pricingError = signal<string | null>(null);
  protected readonly pricingSaved = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly requestsError = signal<string | null>(null);
  protected readonly requestedPage = signal(0);
  protected readonly requestedRequestsPage = signal(0);
  protected readonly editingLicense = signal<string | null>(null);
  protected readonly pricingForm = this.fb.group({
    monthlyPrice: [50, [Validators.required, Validators.min(0.01), Validators.max(99999999.99)]],
    annualPrice: [500, [Validators.required, Validators.min(0.01), Validators.max(99999999.99)]],
  });
  protected readonly typeLabels: Record<LicenseType, string> = {
    NETWORK: 'Rede',
    SCHOOL: 'Escola',
    INDIVIDUAL: 'Particular',
  };
  protected readonly statusLabels: Record<LicenseStatus, string> = {
    PROVISIONAL: 'Provisória',
    ACTIVE: 'Ativa',
    SUSPENDED: 'Suspensa',
    CANCELLED: 'Cancelada',
  };
  protected readonly requestStatusLabels: Record<AccessRequestStatus, string> = {
    REQUESTED: 'Solicitada',
    PAYMENT_PENDING: 'Pagamento pendente',
    PAID: 'Paga',
    REJECTED: 'Rejeitada',
  };
  protected readonly paymentStatusLabels: Record<PaymentStatus, string> = {
    NOT_STARTED: 'Não iniciado',
    PENDING: 'Pendente',
    RECEIVED: 'Recebido',
    OVERDUE: 'Vencido',
    FAILED: 'Falhou',
    REFUNDED: 'Reembolsado',
  };

  ngOnInit(): void {
    this.load(0);
    this.loadRequests(0);
    this.loadPricing();
  }

  protected loadPricing(): void {
    if (this.pricingLoading()) return;
    this.pricingLoading.set(true);
    this.pricingError.set(null);
    this.http.get<LicensePricing>(this.pricingUrl).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (pricing) => {
        this.pricingForm.setValue({
          monthlyPrice: pricing.monthlyPrice,
          annualPrice: pricing.annualPrice,
        });
        this.pricingLoading.set(false);
      },
      error: () => {
        this.pricingError.set('Não foi possível carregar os valores configurados.');
        this.pricingLoading.set(false);
      },
    });
  }

  protected savePricing(): void {
    if (this.pricingForm.invalid || this.pricingSaving()) {
      this.pricingForm.markAllAsTouched();
      return;
    }
    this.pricingSaving.set(true);
    this.pricingError.set(null);
    this.pricingSaved.set(false);
    this.http.put<LicensePricing>(this.pricingUrl, this.pricingForm.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pricing) => {
          this.pricingForm.setValue({
            monthlyPrice: pricing.monthlyPrice,
            annualPrice: pricing.annualPrice,
          });
          this.pricingSaved.set(true);
          this.pricingSaving.set(false);
        },
        error: () => {
          this.pricingError.set('Não foi possível salvar os valores. Verifique os preços e tente novamente.');
          this.pricingSaving.set(false);
        },
      });
  }

  protected statusLabel(license: License): string {
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    if (license.status === 'ACTIVE' && license.expiresOn && license.expiresOn < today) {
      return 'Vencida';
    }
    return this.statusLabels[license.status];
  }

  protected load(page: number): void {
    if (this.loading()) return;
    this.requestedPage.set(page);
    this.loading.set(true);
    this.error.set(null);
    const params = new HttpParams().set('page', page).set('size', this.pageSize);
    this.http.get<LicensePage>(this.url, { params }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Não foi possível carregar as licenças. Tente novamente.');
        this.loading.set(false);
      },
    });
  }

  protected loadRequests(page: number): void {
    if (this.requestsLoading()) return;
    this.requestedRequestsPage.set(page);
    this.requestsLoading.set(true);
    this.requestsError.set(null);
    const params = new HttpParams().set('page', page).set('size', this.pageSize);
    this.http.get<AccessRequestPage>(`${this.url.replace('/licenses', '/access-requests')}`, { params })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.requests.set(result);
          this.requestsLoading.set(false);
        },
        error: () => {
          this.requestsError.set('Não foi possível carregar as solicitações.');
          this.requestsLoading.set(false);
        },
      });
  }

  protected saveLicense(license: License, type: string, status: string, expiresOn: string, reason: string): void {
    if (this.savingLicense() || !reason.trim()) return;
    this.savingLicense.set(license.id);
    this.error.set(null);
    this.http.put<License>(`${this.url}/${license.id}`, {
      type,
      status,
      expiresOn: expiresOn || null,
      reason: reason.trim(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.savingLicense.set(null);
        this.editingLicense.set(null);
        this.load(this.result()?.page ?? 0);
      },
      error: (e) => {
        this.savingLicense.set(null);
        this.error.set(e.status === 422
          ? 'Verifique o escopo do tipo de licença e a data de término.'
          : e.status === 400
            ? 'Informe o motivo e uma data válida para licenças ativas.'
            : 'Não foi possível atualizar a licença.');
      },
    });
  }
}
