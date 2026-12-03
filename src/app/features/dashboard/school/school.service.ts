import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface School {
  id: string;
  name: string;
  taxId: string | null;
  address: string | null;
  active: boolean;
}

export type SchoolPayload = Omit<School, 'id'>;

@Injectable({ providedIn: 'root' })
export class SchoolService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/schools`;

  list(): Observable<School[]> {
    return this.http.get<School[]>(this.url);
  }

  get(id: string): Observable<School> {
    return this.http.get<School>(`${this.url}/${id}`);
  }

  create(payload: SchoolPayload): Observable<School> {
    return this.http.post<School>(this.url, payload);
  }

  update(id: string, payload: SchoolPayload): Observable<School> {
    return this.http.put<School>(`${this.url}/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
