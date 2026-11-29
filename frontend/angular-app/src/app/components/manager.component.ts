import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-manager',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card shadow-sm">
      <div class="card-header fw-semibold">Tableau de bord Manager (Rôle MANAGER requis)</div>
      <div class="card-body">
        <div *ngIf="error" class="alert alert-danger">{{ error }}</div>
        <div class="row g-3" *ngIf="customerStats || accountStats">
          <div class="col-md-6" *ngIf="customerStats">
            <div class="p-3 bg-light rounded border">
              <h5>Clients</h5>
              <p class="display-6 mb-0">{{ customerStats.totalCustomers }}</p>
            </div>
          </div>
          <div class="col-md-6" *ngIf="accountStats">
            <div class="p-3 bg-light rounded border">
              <h5>Comptes ({{ accountStats.totalAccounts }})</h5>
              <p class="display-6 mb-0">{{ accountStats.totalBalance | number:'1.2-2' }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ManagerComponent implements OnInit {
  customerStats: any;
  accountStats: any;
  error = '';

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getCustomerStats().subscribe({
      next: (d) => (this.customerStats = d),
      error: (e) => (this.error = `Customer stats: HTTP ${e.status}`)
    });
    this.api.getAccountStats().subscribe({
      next: (d) => (this.accountStats = d),
      error: (e) => (this.error = `Account stats: HTTP ${e.status}`)
    });
  }
}
