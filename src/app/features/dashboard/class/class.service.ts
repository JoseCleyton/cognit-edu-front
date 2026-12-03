import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface SchoolClass {
  id: string;
  name: string;
  academicYear: number;
  schoolId: string;
  schoolName: string;
}

export type SchoolClassPayload = Omit<SchoolClass, 'id' | 'schoolName'>;

@Injectable({ providedIn: 'root' })
export class SchoolClassService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/classes`;

  list(schoolId?: string): Observable<SchoolClass[]> {
    return this.http.get<SchoolClass[]>(this.url, { params: schoolId ? { schoolId } : {} });
  }

  get(id: string): Observable<SchoolClass> {
    return this.http.get<SchoolClass>(`${this.url}/${id}`);
  }

  create(payload: SchoolClassPayload): Observable<SchoolClass> {
    return this.http.post<SchoolClass>(this.url, payload);
  }

  update(id: string, payload: SchoolClassPayload): Observable<SchoolClass> {
    return this.http.put<SchoolClass>(`${this.url}/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
