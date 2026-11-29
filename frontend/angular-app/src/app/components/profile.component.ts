import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card shadow-sm" *ngIf="auth.profile$ | async as user">
      <div class="card-header fw-semibold">Profil Utilisateur &amp; Session OIDC</div>
      <div class="card-body">
        <p><strong>Subject (sub) :</strong> <code>{{ user.sub }}</code></p>
        <p><strong>Username :</strong> {{ user.username }}</p>
        <p><strong>Nom complet :</strong> {{ user.givenName }} {{ user.familyName }}</p>
        <p><strong>Email :</strong> {{ user.email }}</p>
        <p><strong>Rôles détectés :</strong>
          <span *ngFor="let r of user.roles" class="badge bg-secondary me-1">{{ r }}</span>
        </p>
        <button class="btn btn-outline-primary btn-sm" (click)="refresh()">Tester Refresh Token</button>
        <span *ngIf="refreshed" class="ms-2 text-success small">Session renouvelée !</span>
      </div>
    </div>
  `
})
export class ProfileComponent {
  refreshed = false;

  constructor(public auth: AuthService) {}

  refresh(): void {
    this.refreshed = false;
    this.auth.refreshSession().subscribe({
      next: () => (this.refreshed = true),
      error: () => this.auth.logout()
    });
  }
}
