import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-my-accounts',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card shadow-sm mb-3">
      <div class="card-header fw-semibold">Mes Comptes Bancaires (Rôle USER)</div>
      <div class="card-body">
        <div *ngIf="error" class="alert alert-danger">{{ error }}</div>
        <table class="table table-hover table-sm">
          <thead><tr><th>ID</th><th>Solde</th><th>Devise</th><th>Type</th><th>Statut</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let acc of accounts">
              <td>{{ acc.id }}</td>
              <td>{{ acc.balance | number:'1.2-2' }}</td>
              <td>{{ acc.currency }}</td>
              <td>{{ acc.type }}</td>
              <td><span class="badge bg-info text-dark">{{ acc.status }}</span></td>
              <td><button class="btn btn-outline-primary btn-sm" (click)="viewDetails(acc.id)">Détails (Feign)</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card shadow-sm" *ngIf="details">
      <div class="card-header fw-semibold">Détails Compte {{ details.accountId }} (Enrichi via OpenFeign)</div>
      <div class="card-body">
        <p class="mb-1"><strong>Client :</strong> {{ details.customerFirstName }} {{ details.customerLastName }} ({{ details.customerEmail }})</p>
        <p class="mb-2"><strong>Solde :</strong> {{ details.balance | number:'1.2-2' }} {{ details.currency }}</p>
        <h6>Transactions</h6>
        <ul class="list-group list-group-flush">
          <li class="list-group-item d-flex justify-content-between" *ngFor="let tx of details.transactions">
            <span>{{ tx.type }} — {{ tx.description }}</span>
            <strong>{{ tx.amount | number:'1.2-2' }}</strong>
          </li>
        </ul>
      </div>
    </div>
  `
})
export class MyAccountsComponent implements OnInit {
  accounts: any[] = [];
  details: any = null;
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getMyAccounts().subscribe({
      next: (data) => (this.accounts = data),
      error: (err) => (this.error = `Erreur HTTP ${err.status}`)
    });
  }

  viewDetails(id: string): void {
    this.api.getAccountDetails(id).subscribe({
      next: (data) => (this.details = data),
      error: (err) => (this.error = `Erreur HTTP ${err.status}`)
    });
  }
}
