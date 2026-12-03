import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { LicenseRequestComponent } from './license-request.component';
import { environment } from '../../../environments/environment';

describe('LicenseRequestComponent payment verification', () => {
  const apiUrl = environment.apiUrl.replace(/\/$/, '');
  let http: HttpTestingController;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  beforeEach(() => {
    snackBar = jasmine.createSpyObj<MatSnackBar>('MatSnackBar', ['open']);
    TestBed.configureTestingModule({
      imports: [LicenseRequestComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(),
        { provide: MatSnackBar, useValue: snackBar },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({ solicitacao: 'request-1' })) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function showPending() {
    const fixture = TestBed.createComponent(LicenseRequestComponent);
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/license-pricing`).flush({ monthlyPrice: 50, annualPrice: 500 });
    http.expectOne(`${apiUrl}/access-requests/request-1/status`).flush({
      status: 'PAYMENT_PENDING', paymentStatus: 'PENDING',
    });
    fixture.detectChanges();
    return fixture;
  }

  it('only verifies on click and shows a success toast for a confirmed payment', () => {
    const fixture = showPending();
    http.expectNone(`${apiUrl}/access-requests/request-1/verify-payment`);
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    fixture.detectChanges();
    const request = http.expectOne(`${apiUrl}/access-requests/request-1/verify-payment`);
    expect(request.request.method).toBe('POST');
    expect((fixture.nativeElement as HTMLElement).querySelector('button')!.disabled).toBeTrue();
    request.flush({ status: 'PAID', paymentStatus: 'RECEIVED' });
    fixture.detectChanges();
    expect(snackBar.open).toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pagamento confirmado');
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a[href*="ativar-conta"]');
    expect(link?.getAttribute('href')).toContain('solicitacao=request-1');
  });

  it('keeps the verification action available when payment is still pending or verification fails', () => {
    const fixture = showPending();
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    http.expectOne(`${apiUrl}/access-requests/request-1/verify-payment`)
      .flush({ status: 'PAYMENT_PENDING', paymentStatus: 'PENDING' });
    fixture.detectChanges();
    expect(snackBar.open).not.toHaveBeenCalled();
    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();
    http.expectOne(`${apiUrl}/access-requests/request-1/verify-payment`)
      .flush({}, { status: 502, statusText: 'Bad Gateway' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Não foi possível verificar');
    expect((fixture.nativeElement as HTMLElement).querySelector('button')!.disabled).toBeFalse();
  });
});
