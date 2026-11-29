import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../services/api.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card shadow-sm">
      <div class="card-header d-flex justify-content-between align-items-center">
        <span class="fw-semibold">Clients (Rôle USER requis pour lecture, ADMIN pour ajout)</span>
      </div>
      <div class="card-body">
        <div *ngIf="error" class="alert alert-danger">{{ error }}</div>

        <form *ngIf="auth.hasRole('ADMIN')" class="row g-2 mb-3" (ngSubmit)="addCustomer()">
          <div class="col-md-3"><input class="form-control form-control-sm" placeholder="Prénom" [(ngModel)]="newCust.firstName" name="firstName" required></div>
          <div class="col-md-3"><input class="form-control form-control-sm" placeholder="Nom" [(ngModel)]="newCust.lastName" name="lastName" required></div>
          <div class="col-md-4"><input class="form-control form-control-sm" placeholder="Email" [(ngModel)]="newCust.email" name="email" required></div>
          <div class="col-md-2"><button class="btn btn-success btn-sm w-100" type="submit">Ajouter (ADMIN)</button></div>
        </form>

        <table class="table table-striped table-sm">
          <thead><tr><th>ID</th><th>Prénom</th><th>Nom</th><th>Email</th></tr></thead>
          <tbody>
            <tr *ngFor="let c of customers">
              <td>{{ c.id }}</td><td>{{ c.firstName }}</td><td>{{ c.lastName }}</td><td>{{ c.email }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class CustomersComponent implements OnInit {
  customers: any[] = [];
  error = '';
  newCust = { firstName: '', lastName: '', email: '' };

  constructor(private api: ApiService, public auth: AuthService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.getCustomers().subscribe({
      next: (data) => (this.customers = data),
      error: (err) => (this.error = `Erreur HTTP ${err.status} : ${err.statusText}`)
    });
  }

  addCustomer(): void {
    this.error = '';
    this.api.createCustomer(this.newCust).subscribe({
      next: () => {
        this.newCust = { firstName: '', lastName: '', email: '' };
        this.load();
      },
      error: (err) => (this.error = `Erreur HTTP ${err.status} (ADMIN requis)`)
    });
  }
}
