import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  it('prefills the provisioned login after password creation', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(), provideNoopAnimations(),
        provideRouter([{ path: 'login', component: LoginComponent }]),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await TestBed.inject(Router).navigate(['/login'], { state: { activatedLogin: 'pessoa@cognit-edu' } });
    harness.detectChanges();
    const input = harness.routeNativeElement?.querySelector<HTMLInputElement>('input[formControlName="email"]');
    expect(input?.value).toBe('pessoa@cognit-edu');
  });
});
