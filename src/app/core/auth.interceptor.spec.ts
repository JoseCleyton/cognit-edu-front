import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { SessionService } from './session.service';

describe('authInterceptor', () => {
  const apiUrl = environment.apiUrl.replace(/\/$/, '');
  let http: HttpClient;
  let requests: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: SessionService, useValue: { accessToken: () => 'test-token' } },
      ],
    });
    http = TestBed.inject(HttpClient);
    requests = TestBed.inject(HttpTestingController);
  });

  afterEach(() => requests.verify());

  it('sends the token to the configured API but not to login or another origin', () => {
    http.get(`${apiUrl}/schools`).subscribe();
    expect(requests.expectOne(`${apiUrl}/schools`).request.headers.get('Authorization'))
      .toBe('Bearer test-token');

    http.post(`${apiUrl}/auth/login`, {}).subscribe();
    expect(requests.expectOne(`${apiUrl}/auth/login`).request.headers.has('Authorization')).toBeFalse();

    http.get('https://example.com/api/schools').subscribe();
    expect(requests.expectOne('https://example.com/api/schools').request.headers.has('Authorization')).toBeFalse();
  });
});
