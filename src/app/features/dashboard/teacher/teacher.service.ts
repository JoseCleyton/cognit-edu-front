import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface Teacher {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  schoolId: string;
  schoolName: string;
  schoolClassId: string | null;
  schoolClassName: string | null;
  subjectId: string | null;
  subjectName: string | null;
}

export type TeacherPayload = Pick<Teacher, 'name' | 'address' | 'phone' | 'email' | 'schoolId' | 'schoolClassId' | 'subjectId'>;

@Injectable({ providedIn: 'root' })
export class TeacherService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/teachers`;

  list(): Observable<Teacher[]> {
    return this.http.get<Teacher[]>(this.url);
  }

  get(id: string): Observable<Teacher> {
    return this.http.get<Teacher>(`${this.url}/${id}`);
  }

  create(payload: TeacherPayload): Observable<Teacher> {
    return this.http.post<Teacher>(this.url, payload);
  }

  update(id: string, payload: TeacherPayload): Observable<Teacher> {
    return this.http.put<Teacher>(`${this.url}/${id}`, payload);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
