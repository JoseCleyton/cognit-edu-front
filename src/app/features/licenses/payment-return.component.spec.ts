import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { PaymentReturnComponent } from './payment-return.component';
import { environment } from '../../../environments/environment';

describe('PaymentReturnComponent', () => {
  const apiUrl = environment.apiUrl.replace(/\/$/, '');
  let http: HttpTestingController;
  let previousRequestId: string | null;
  let snackBar: jasmine.SpyObj<MatSnackBar>;
  const route = { snapshot: { queryParamMap: convertToParamMap({ payment_id: '123' }) } };

  beforeEach(() => {
    previousRequestId = sessionStorage.getItem('checkoutRequestId');
    sessionStorage.setItem('checkoutRequestId', 'request-1');
    sessionStorage.setItem('checkoutActivation:request-1', 'secret');
    route.snapshot.queryParamMap = convertToParamMap({ payment_id: '123' });
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    TestBed.configureTestingModule({
      imports: [PaymentReturnComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: route },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    if (previousRequestId === null) sessionStorage.removeItem('checkoutRequestId');
    else sessionStorage.setItem('checkoutRequestId', previousRequestId);
    sessionStorage.removeItem('checkoutActivation:request-1');
  });

  it('confirms the returned payment with the saved request and shows the verified result', () => {
    const fixture = TestBed.createComponent(PaymentReturnComponent);
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/access-requests/request-1/status`).flush({ paymentStatus: 'PENDING' });
    http.expectNone(`${apiUrl}/access-requests/request-1/verify-payment`);
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    const request = http.expectOne(`${apiUrl}/access-requests/request-1/verify-payment`);
    expect(request.request.method).toBe('POST');
    request.flush({ status: 'PAID', paymentStatus: 'RECEIVED' });
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/auth/activate/details`).flush({ login: 'pessoa_escola@cognit-edu' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pagamento recebido com sucesso');
    expect((fixture.nativeElement as HTMLElement).querySelector('input[formControlName="password"]')).not.toBeNull();
    expect(snackBar.open).toHaveBeenCalled();
  });

  it('verifies by request when the return has no payment id', () => {
    route.snapshot.queryParamMap = convertToParamMap({});
    const fixture = TestBed.createComponent(PaymentReturnComponent);
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/access-requests/request-1/status`).flush({ paymentStatus: 'PENDING' });
    http.expectNone(`${apiUrl}/access-requests/request-1/verify-payment`);
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    const request = http.expectOne(`${apiUrl}/access-requests/request-1/verify-payment`);
    expect(request.request.method).toBe('POST');
    request.flush({ status: 'PAID', paymentStatus: 'RECEIVED' });
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/auth/activate/details`).flush({ login: 'pessoa_escola@cognit-edu' });
    expect(snackBar.open).toHaveBeenCalled();
  });

  it('uses the returned external reference when the checkout changes origin', () => {
    sessionStorage.removeItem('checkoutRequestId');
    const requestId = '123e4567-e89b-12d3-a456-426614174000';
    route.snapshot.queryParamMap = convertToParamMap({ payment_id: '123', external_reference: requestId });
    const fixture = TestBed.createComponent(PaymentReturnComponent);
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/access-requests/${requestId}/status`).flush({ paymentStatus: 'PENDING' });
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    const request = http.expectOne(`${apiUrl}/access-requests/${requestId}/verify-payment`);
    expect(request.request.method).toBe('POST');
    request.flush({ status: 'PAYMENT_PENDING', paymentStatus: 'PENDING' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('ainda não confirmado');
  });

  it('allows retrying when payment verification fails', () => {
    const fixture = TestBed.createComponent(PaymentReturnComponent);
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/access-requests/request-1/status`).flush({ paymentStatus: 'PENDING' });
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    http.expectOne(`${apiUrl}/access-requests/request-1/verify-payment`)
      .flush({}, { status: 502, statusText: 'Bad Gateway' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Não foi possível confirmar');
    expect((fixture.nativeElement as HTMLElement).querySelector('button')!.disabled).toBeFalse();
  });

  it('shows the password form when the stored payment is already confirmed', () => {
    const fixture = TestBed.createComponent(PaymentReturnComponent);
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/access-requests/request-1/status`).flush({ paymentStatus: 'RECEIVED' });
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/auth/activate/details`).flush({ login: 'pessoa_escola@cognit-edu' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pagamento recebido com sucesso');
    expect((fixture.nativeElement as HTMLElement).querySelector('input[formControlName="password"]')).not.toBeNull();
  });
});
