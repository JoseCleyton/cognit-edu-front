import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export type CalendarKind = 'NATIONAL_HOLIDAY' | 'OPTIONAL_HOLIDAY' | 'LOCAL_HOLIDAY' | 'RECESS';

export interface CalendarDay {
  date: string;
  kind: CalendarKind;
  description: string;
}

@Injectable({ providedIn: 'root' })
export class CalendarService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/schools`;

  list(schoolId: string, year: number): Observable<CalendarDay[]> {
    return this.http.get<CalendarDay[]>(`${this.url}/${schoolId}/calendar`, { params: { year } });
  }

  save(schoolId: string, date: string, kind: CalendarKind, description: string): Observable<CalendarDay> {
    return this.http.put<CalendarDay>(`${this.url}/${schoolId}/calendar/${date}`, { kind, description });
  }

  remove(schoolId: string, date: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${schoolId}/calendar/${date}`);
  }
}
