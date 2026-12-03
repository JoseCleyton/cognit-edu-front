import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { ActivateAccountComponent } from './activate-account.component';
import { environment } from '../../../environments/environment';

describe('ActivateAccountComponent', () => {
  const apiUrl = environment.apiUrl.replace(/\/$/, '');
  let http: HttpTestingController;
  const route = { queryParamMap: of(convertToParamMap({ solicitacao: 'request-1' })) };

  beforeEach(() => {
    sessionStorage.setItem('checkoutActivation:request-1', 'browser-secret');
    route.queryParamMap = of(convertToParamMap({ solicitacao: 'request-1' }));
    TestBed.configureTestingModule({
      imports: [ActivateAccountComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]), provideNoopAnimations(),
        { provide: ActivatedRoute, useValue: route },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.removeItem('checkoutActivation:request-1');
  });

  it('creates a password only after payment confirmation and redirects with the login', () => {
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    const fixture = TestBed.createComponent(ActivateAccountComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).toBeNull();
    http.expectOne(`${apiUrl}/access-requests/request-1/status`).flush({ paymentStatus: 'RECEIVED' });
    fixture.detectChanges();
    const details = http.expectOne(`${apiUrl}/auth/activate/details`);
    expect(details.request.body).toEqual({ token: 'browser-secret' });
    details.flush({ login: 'pessoa_escola@cognit-edu' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('pessoa_escola@cognit-edu');
    const inputs = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input');
    inputs[0].value = 'a-secure-password';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = 'a-secure-password';
    inputs[1].dispatchEvent(new Event('input'));
    (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));
    const request = http.expectOne(`${apiUrl}/auth/activate/browser`);
    expect(request.request.body).toEqual({ token: 'browser-secret', password: 'a-secure-password' });
    request.flush({ login: 'pessoa@cognit-edu' });
    expect(sessionStorage.getItem('checkoutActivation:request-1')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], {
      replaceUrl: true, state: { activatedLogin: 'pessoa@cognit-edu' },
    });
  });

  it('does not expose the form for a pending payment', () => {
    const fixture = TestBed.createComponent(ActivateAccountComponent);
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/access-requests/request-1/status`).flush({ paymentStatus: 'PENDING' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('ainda não foi confirmado');
  });

  it('requires the browser secret instead of trusting the request id', () => {
    sessionStorage.removeItem('checkoutActivation:request-1');
    const fixture = TestBed.createComponent(ActivateAccountComponent);
    fixture.detectChanges();
    http.expectNone(`${apiUrl}/access-requests/request-1/status`);
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('link enviado por e-mail');
  });

  it('does not show a username or password form for an expired token', () => {
    const fixture = TestBed.createComponent(ActivateAccountComponent);
    fixture.detectChanges();
    http.expectOne(`${apiUrl}/access-requests/request-1/status`).flush({ paymentStatus: 'RECEIVED' });
    http.expectOne(`${apiUrl}/auth/activate/details`).flush({}, { status: 410, statusText: 'Gone' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('form')).toBeNull();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('expirou ou já foi usado');
  });

  it('shows the username when activation comes from an email link', () => {
    route.queryParamMap = of(convertToParamMap({ token: 'email-secret' }));
    const fixture = TestBed.createComponent(ActivateAccountComponent);
    fixture.detectChanges();
    const details = http.expectOne(`${apiUrl}/auth/activate/details`);
    expect(details.request.body).toEqual({ token: 'email-secret' });
    details.flush({ login: 'pessoa_escola@cognit-edu' });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('pessoa_escola@cognit-edu');
  });
});
