import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';

import { roleGuard } from '../../core/role.guard';
import { SessionService } from '../../core/session.service';
import { DashboardShellComponent } from './dashboard-shell.component';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    component: DashboardShellComponent,
    children: [
      {
        // Sends each profile to its own dashboard.
        path: '',
        pathMatch: 'full',
        canActivate: [() => {
          const home = inject(SessionService).home();
          return inject(Router).parseUrl(home ?? '/login');
        }],
        children: [],
      },
      {
        path: 'gestor',
        canActivate: [roleGuard('GESTOR_REDE')],
        loadComponent: () =>
          import('./gestor/gestor-dashboard.component').then((m) => m.GestorDashboardComponent),
      },
      {
        path: 'schools',
        canActivate: [roleGuard('GESTOR_REDE')],
        loadComponent: () => import('./school/school-list/school-list.component').then((m) => m.SchoolListComponent),
      },
      {
        path: 'schools/new',
        canActivate: [roleGuard('GESTOR_REDE')],
        loadComponent: () => import('./school/school-new/school-new.component').then((m) => m.SchoolNewComponent),
      },
      {
        path: 'schools/:id/edit',
        canActivate: [roleGuard('GESTOR_REDE')],
        loadComponent: () => import('./school/school-new/school-new.component').then((m) => m.SchoolNewComponent),
      },
      {
        path: 'principal',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () =>
          import('./principal/principal-dashboard.component').then((m) => m.PrincipalDashboardComponent),
      },
      {
        path: 'principals',
        canActivate: [roleGuard('GESTOR_REDE')],
        loadComponent: () => import('./principal/principal-list/principal-list.component').then((m) => m.PrincipalListComponent),
      },
      {
        path: 'principals/new',
        canActivate: [roleGuard('GESTOR_REDE')],
        loadComponent: () => import('./principal/principal-new/principal-new.component').then((m) => m.PrincipalNewComponent),
      },
      {
        path: 'principals/:id/edit',
        canActivate: [roleGuard('GESTOR_REDE')],
        loadComponent: () => import('./principal/principal-new/principal-new.component').then((m) => m.PrincipalNewComponent),
      },
      {
        path: 'teachers',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./teacher/teacher-list/teacher-list.component').then((m) => m.TeacherListComponent),
      },
      {
        path: 'teachers/new',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./teacher/teacher-new/teacher-new.component').then((m) => m.TeacherNewComponent),
      },
      {
        path: 'teachers/:id/edit',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./teacher/teacher-new/teacher-new.component').then((m) => m.TeacherNewComponent),
      },
      {
        path: 'subjects',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./subject/subject-list/subject-list.component').then((m) => m.SubjectListComponent),
      },
      {
        path: 'subjects/new',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./subject/subject-new/subject-new.component').then((m) => m.SubjectNewComponent),
      },
      {
        path: 'subjects/:id/edit',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./subject/subject-new/subject-new.component').then((m) => m.SubjectNewComponent),
      },
      {
        path: 'classes',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./class/class-list/class-list.component').then((m) => m.ClassListComponent),
      },
      {
        path: 'classes/new',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./class/class-new/class-new.component').then((m) => m.ClassNewComponent),
      },
      {
        path: 'classes/:id/edit',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./class/class-new/class-new.component').then((m) => m.ClassNewComponent),
      },
      {
        path: 'teacher',
        canActivate: [roleGuard('TEACHER')],
        loadComponent: () =>
          import('./teacher/teacher-dashboard.component').then((m) => m.TeacherDashboardComponent),
      },
      {
        path: 'attendance',
        canActivate: [roleGuard('TEACHER')],
        loadComponent: () => import('./attendance/attendance.component').then((m) => m.AttendanceComponent),
      },
      {
        path: 'exams',
        canActivate: [roleGuard('TEACHER')],
        loadComponent: () => import('./exams/exam-list.component').then((m) => m.ExamListComponent),
      },
      {
        path: 'exams/new',
        canActivate: [roleGuard('TEACHER')],
        loadComponent: () => import('./exams/exam-new.component').then((m) => m.ExamNewComponent),
      },
      {
        path: 'exams/:id',
        canActivate: [roleGuard('TEACHER')],
        loadComponent: () => import('./exams/exam-detail.component').then((m) => m.ExamDetailComponent),
      },
      {
        path: 'risk',
        canActivate: [roleGuard('TEACHER')],
        loadComponent: () => import('./risk/risk-monitor.component').then((m) => m.RiskMonitorComponent),
      },
      {
        path: 'academic-year',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () =>
          import('./academic-year/academic-year.component').then((m) => m.AcademicYearComponent),
      },
      {
        path: 'calendar',
        canActivate: [roleGuard('PRINCIPAL')],
        loadComponent: () => import('./calendar/calendar.component').then((m) => m.CalendarComponent),
      },
      {
        path: 'admin/content',
        canActivate: [roleGuard('MASTER_ADMIN')],
        loadComponent: () =>
          import('./admin/learning-content-admin.component').then((m) => m.LearningContentAdminComponent),
      },
      {
        path: 'admin/licenses',
        canActivate: [roleGuard('MASTER_ADMIN')],
        loadComponent: () =>
          import('./admin/licenses-admin.component').then((m) => m.LicensesAdminComponent),
      },
      {
        path: 'student',
        canActivate: [roleGuard('STUDENT')],
        loadComponent: () =>
          import('./student/student-dashboard.component').then((m) => m.StudentDashboardComponent),
      },
    ],
  },
];
