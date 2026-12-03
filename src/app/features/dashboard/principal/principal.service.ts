import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface Principal {
  id: string;
  name: string;
  address: string | null;
  birthDate: string;
  schoolId: string;
  schoolName: string;
}

export type PrincipalPayload = Omit<Principal, 'id' | 'schoolName'>;

@Injectable({ providedIn: 'root' })
export class PrincipalService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/principals`;

  list(): Observable<Principal[]> {
    return this.http.get<Principal[]>(this.url);
  }

  get(id: string): Observable<Principal> {
    return this.http.get<Principal>(`${this.url}/${id}`);
  }

  create(payload: PrincipalPayload): Observable<Principal> {
    return this.http.post<Principal>(this.url, payload);
  }

  update(id: string, payload: PrincipalPayload): Observable<Principal> {
    return this.http.put<Principal>(`${this.url}/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
