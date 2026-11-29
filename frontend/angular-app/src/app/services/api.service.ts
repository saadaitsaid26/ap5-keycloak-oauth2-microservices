import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly gateway = 'http://localhost:8888';

  constructor(private http: HttpClient) {}

  getCustomerPublicInfo(): Observable<any> {
    return this.http.get(`${this.gateway}/CUSTOMER-SERVICE/public/info`);
  }

  getCustomers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.gateway}/CUSTOMER-SERVICE/customers`);
  }

  createCustomer(customer: { firstName: string; lastName: string; email: string }): Observable<any> {
    return this.http.post(`${this.gateway}/CUSTOMER-SERVICE/customers`, customer);
  }

  getCustomerStats(): Observable<any> {
    return this.http.get(`${this.gateway}/CUSTOMER-SERVICE/customers/stats`);
  }

  getMyAccounts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.gateway}/ACCOUNT-SERVICE/myAccounts`);
  }

  getAllAccounts(): Observable<any[]> {
    return this.http.get<any[]>(`${this.gateway}/ACCOUNT-SERVICE/accounts`);
  }

  getAccountDetails(accountId: string): Observable<any> {
    return this.http.get<any>(`${this.gateway}/ACCOUNT-SERVICE/accountDetails/${accountId}`);
  }

  getAccountStats(): Observable<any> {
    return this.http.get(`${this.gateway}/ACCOUNT-SERVICE/accounts/stats`);
  }

  creditAccount(accountId: string, amount: number): Observable<any> {
    return this.http.put(`${this.gateway}/ACCOUNT-SERVICE/accounts/credit`, { accountId, amount });
  }
}
