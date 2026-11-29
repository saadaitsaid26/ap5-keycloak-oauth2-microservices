import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../services/auth.service';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-4 bg-white rounded-3 shadow-sm border">
      <h2 class="mb-2">Activité Pratique N°5 — OAuth 2.0, OIDC &amp; Keycloak 19</h2>
      <p class="text-muted">
        Architecture microservices Spring Boot 3 / Spring Cloud Gateway / Angular sécurisée par Keycloak 19 (Authorization Code Flow + PKCE S256).
      </p>

      <div class="row g-3 mt-2">
        <div class="col-md-6">
          <div class="card h-100">
            <div class="card-header fw-semibold">État de la session OIDC</div>
            <div class="card-body">
              <ng-container *ngIf="auth.profile$ | async as user; else notLogged">
                <p class="mb-1"><strong>Utilisateur :</strong> {{ user.username }} ({{ user.email }})</p>
                <p class="mb-2"><strong>Rôles :</strong>
                  <span *ngFor="let r of user.roles" class="badge bg-primary me-1 badge-role">{{ r }}</span>
                </p>
                <span class="badge bg-success">Authentifié via Keycloak PKCE</span>
              </ng-container>
              <ng-template #notLogged>
                <p class="text-muted mb-3">Aucun utilisateur connecté.</p>
                <button class="btn btn-primary btn-sm" (click)="auth.login()">Connexion Keycloak</button>
              </ng-template>
            </div>
          </div>
        </div>

        <div class="col-md-6">
          <div class="card h-100">
            <div class="card-header fw-semibold">Endpoint Public (Sans Token)</div>
            <div class="card-body">
              <button class="btn btn-outline-secondary btn-sm mb-2" (click)="checkPublic()">Tester /CUSTOMER-SERVICE/public/info</button>
              <pre *ngIf="publicInfo" class="bg-light p-2 rounded small mb-0">{{ publicInfo | json }}</pre>
              <div *ngIf="error" class="text-danger small">{{ error }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class HomeComponent implements OnInit {
  publicInfo: any;
  error = '';

  constructor(public auth: AuthService, private api: ApiService) {}

  ngOnInit(): void {
    this.checkPublic();
  }

  checkPublic(): void {
    this.error = '';
    this.api.getCustomerPublicInfo().subscribe({
      next: (res) => (this.publicInfo = res),
      error: () => (this.error = 'API Gateway / Customer Service non démarré sur :8888')
    });
  }
}
