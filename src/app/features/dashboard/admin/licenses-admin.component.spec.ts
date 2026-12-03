import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { LicensesAdminComponent } from './licenses-admin.component';
import { environment } from '../../../../environments/environment';

describe('LicensesAdminComponent', () => {
  const apiUrl = environment.apiUrl.replace(/\/$/, '');
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LicensesAdminComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('shows provisional licenses and retries the requested page after an error', () => {
    const fixture = TestBed.createComponent(LicensesAdminComponent);
    fixture.detectChanges();
    const initial = http.expectOne((request) => request.url === `${apiUrl}/admin/licenses` && request.params.get('page') === '0');
    http.expectOne(`${apiUrl}/admin/licenses/pricing`).flush({
      monthlyPrice: 50, annualPrice: 500, updatedAt: '2026-01-01T12:00:00Z',
    });
    const requestList = http.expectOne((request) => request.url === `${apiUrl}/admin/access-requests`
      && request.params.get('page') === '0');
    requestList.flush({ items: [], page: 0, size: 25, hasNext: false });
    expect(initial.request.params.get('size')).toBe('25');
    initial.flush({
      items: [{
        id: 'license-1', type: null, status: 'PROVISIONAL', networkName: 'Rede teste',
        networkId: 'network-1', tenantId: null, tenantName: null, createdAt: '2026-01-01T12:00:00Z',
        expiresOn: null, manuallyGranted: false,
      }],
      page: 0, size: 25, hasNext: true,
    });
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Não classificada');
    expect(element.textContent).toContain('Provisória');
    expect(element.textContent).toContain('Rede teste');

    const next = Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Próxima') && !button.disabled);
    expect(next).toBeDefined();
    next!.click();
    http.expectOne((request) => request.params.get('page') === '1').flush('Erro', {
      status: 500, statusText: 'Server Error',
    });
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Não foi possível carregar');
    const retry = Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Tentar novamente') && !button.disabled);
    expect(retry).toBeDefined();
    retry!.click();
    http.expectOne((request) => request.params.get('page') === '1').flush({
      items: [], page: 1, size: 25, hasNext: false,
    });
    fixture.detectChanges();
    expect(element.textContent).toContain('Nenhuma licença cadastrada.');
    expect(element.textContent).toContain('Página 2');
  });
});
