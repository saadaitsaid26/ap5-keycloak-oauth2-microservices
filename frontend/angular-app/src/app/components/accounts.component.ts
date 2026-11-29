import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-accounts',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card shadow-sm">
      <div class="card-header fw-semibold">Administration des Comptes (Rôle ADMIN requis)</div>
      <div class="card-body">
        <div *ngIf="error" class="alert alert-danger">{{ error }}</div>
        <table class="table table-striped table-sm">
          <thead><tr><th>ID</th><th>Owner</th><th>Solde</th><th>Devise</th><th>Statut</th><th>Action</th></tr></thead>
          <tbody>
            <tr *ngFor="let acc of accounts">
              <td>{{ acc.id }}</td>
              <td>{{ acc.userId }}</td>
              <td>{{ acc.balance | number:'1.2-2' }}</td>
              <td>{{ acc.currency }}</td>
              <td>{{ acc.status }}</td>
              <td><button class="btn btn-sm btn-outline-success" (click)="credit(acc.id)">+1000</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class AccountsComponent implements OnInit {
  accounts: any[] = [];
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.getAllAccounts().subscribe({
      next: (data) => (this.accounts = data),
      error: (err) => (this.error = `Erreur HTTP ${err.status}`)
    });
  }

  credit(id: string): void {
    this.api.creditAccount(id, 1000).subscribe({
      next: () => this.load(),
      error: (err) => (this.error = `Erreur HTTP ${err.status}`)
    });
  }
}
