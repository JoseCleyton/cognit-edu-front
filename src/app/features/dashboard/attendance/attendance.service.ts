import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';

export interface Assignment {
  classId: string;
  className: string;
  academicYear: number;
  subjectId: string;
  subjectName: string;
  schoolId: string;
  schoolName: string;
}

export interface MyClasses {
  today: string;
  maxLessons: number;
  assignments: Assignment[];
}

export interface StudentAttendance {
  studentId: string;
  name: string;
  registrationNumber: string;
  present: boolean;
}

export interface AttendanceSheet {
  classId: string;
  subjectId: string;
  date: string;
  lessonNumber: number;
  recorded: boolean;
  schoolDay: boolean;
  nonSchoolReason: string | null;
  students: StudentAttendance[];
}

@Injectable({ providedIn: 'root' })
export class AttendanceService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl.replace(/\/$/, '')}/attendance`;

  myClasses(): Observable<MyClasses> {
    return this.http.get<MyClasses>(`${this.url}/my-classes`);
  }

  sheet(classId: string, subjectId: string, date: string, lesson: number): Observable<AttendanceSheet> {
    const params = new HttpParams()
      .set('classId', classId)
      .set('subjectId', subjectId)
      .set('date', date)
      .set('lesson', lesson);
    return this.http.get<AttendanceSheet>(this.url, { params });
  }

  save(
    classId: string,
    subjectId: string,
    date: string,
    lessonNumber: number,
    presentStudentIds: string[],
  ): Observable<AttendanceSheet> {
    return this.http.put<AttendanceSheet>(this.url, { classId, subjectId, date, lessonNumber, presentStudentIds });
  }
}
