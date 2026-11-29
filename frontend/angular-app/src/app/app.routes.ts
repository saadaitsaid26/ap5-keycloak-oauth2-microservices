import { Routes } from '@angular/router';
import { HomeComponent } from './components/home.component';
import { CustomersComponent } from './components/customers.component';
import { AccountsComponent } from './components/accounts.component';
import { MyAccountsComponent } from './components/my-accounts.component';
import { ManagerComponent } from './components/manager.component';
import { ProfileComponent } from './components/profile.component';
import { authGuard, roleGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'customers', component: CustomersComponent, canActivate: [authGuard, roleGuard(['USER'])] },
  { path: 'my-accounts', component: MyAccountsComponent, canActivate: [authGuard, roleGuard(['USER'])] },
  { path: 'accounts', component: AccountsComponent, canActivate: [authGuard, roleGuard(['ADMIN'])] },
  { path: 'manager', component: ManagerComponent, canActivate: [authGuard, roleGuard(['MANAGER'])] },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
