import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface Subject {
  id: string;
  name: string;
  schoolId: string;
  schoolName: string;
}

export type SubjectPayload = Omit<Subject, 'id' | 'schoolName'>;

@Injectable({ providedIn: 'root' })
export class SubjectService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/subjects`;

  list(schoolId?: string): Observable<Subject[]> {
    return this.http.get<Subject[]>(this.url, { params: schoolId ? { schoolId } : {} });
  }

  get(id: string): Observable<Subject> {
    return this.http.get<Subject>(`${this.url}/${id}`);
  }

  create(payload: SubjectPayload): Observable<Subject> {
    return this.http.post<Subject>(this.url, payload);
  }

  update(id: string, payload: SubjectPayload): Observable<Subject> {
    return this.http.put<Subject>(`${this.url}/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
