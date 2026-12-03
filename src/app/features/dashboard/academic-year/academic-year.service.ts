import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface AcademicYear {
  id: string;
  schoolId: string;
  year: number;
  startDate: string;
  endDate: string;
  minAverage: number;
  active: boolean;
}

export interface StartAcademicYear {
  year: number;
  startDate: string;
  endDate: string;
  minAverage: number;
}

@Injectable({ providedIn: 'root' })
export class AcademicYearService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl.replace(/\/$/, '');

  private url(schoolId: string): string {
    return `${this.base}/schools/${schoolId}/academic-years`;
  }

  list(schoolId: string): Observable<AcademicYear[]> {
    return this.http.get<AcademicYear[]>(this.url(schoolId));
  }

  start(schoolId: string, payload: StartAcademicYear): Observable<AcademicYear> {
    return this.http.post<AcademicYear>(this.url(schoolId), payload);
  }

  updateMinAverage(schoolId: string, id: string, minAverage: number): Observable<AcademicYear> {
    return this.http.put<AcademicYear>(`${this.url(schoolId)}/${id}/min-average`, { minAverage });
  }

  close(schoolId: string, id: string): Observable<AcademicYear> {
    return this.http.post<AcademicYear>(`${this.url(schoolId)}/${id}/close`, {});
  }
}
