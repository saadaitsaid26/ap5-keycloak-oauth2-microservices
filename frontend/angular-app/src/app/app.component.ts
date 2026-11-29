import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm">
      <div class="container">
        <a class="navbar-brand" routerLink="/">
          <i class="bi bi-shield-lock-fill me-2 text-info"></i>Security Lab AP5
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navMenu">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">
            <li class="nav-item">
              <a class="nav-link" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}">Accueil</a>
            </li>
            <li class="nav-item" *ngIf="auth.hasRole('USER')">
              <a class="nav-link" routerLink="/my-accounts" routerLinkActive="active">Mes Comptes</a>
            </li>
            <li class="nav-item" *ngIf="auth.hasRole('USER')">
              <a class="nav-link" routerLink="/customers" routerLinkActive="active">Clients</a>
            </li>
            <li class="nav-item" *ngIf="auth.hasRole('MANAGER')">
              <a class="nav-link" routerLink="/manager" routerLinkActive="active">Manager</a>
            </li>
            <li class="nav-item" *ngIf="auth.hasRole('ADMIN')">
              <a class="nav-link" routerLink="/accounts" routerLinkActive="active">Admin Comptes</a>
            </li>
          </ul>
          <div class="d-flex align-items-center gap-2">
            <ng-container *ngIf="auth.profile$ | async as user; else guestBlock">
              <a routerLink="/profile" class="btn btn-outline-light btn-sm">
                <i class="bi bi-person-circle me-1"></i>{{ user.username }}
              </a>
              <button class="btn btn-outline-danger btn-sm" (click)="auth.logout()">
                <i class="bi bi-box-arrow-right me-1"></i>Déconnexion
              </button>
            </ng-container>
            <ng-template #guestBlock>
              <button class="btn btn-info btn-sm fw-semibold" (click)="auth.login()">
                <i class="bi bi-box-arrow-in-right me-1"></i>Se connecter (Keycloak PKCE)
              </button>
            </ng-template>
          </div>
        </div>
      </div>
    </nav>

    <main class="container py-4">
      <router-outlet></router-outlet>
    </main>
  `
})
export class AppComponent implements OnInit {
  constructor(public auth: AuthService) {}

  ngOnInit(): void {
    this.auth.handleAuthCallback();
  }
}
