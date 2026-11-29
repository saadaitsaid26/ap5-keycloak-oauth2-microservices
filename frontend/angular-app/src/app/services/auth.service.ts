import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';

export interface UserProfile {
  sub: string;
  username: string;
  email: string;
  givenName: string;
  familyName: string;
  roles: string[];
  exp: number;
  accessToken: string;
  refreshToken: string;
  idToken?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloakBaseUrl = 'http://localhost:8080/realms/security-lab/protocol/openid-connect';
  private readonly clientId = 'angular-client';
  private readonly redirectUri = 'http://localhost:4200';
  private readonly storageKey = 'ap5_oidc_session';
  private readonly verifierKey = 'ap5_pkce_verifier';

  private profileSubject = new BehaviorSubject<UserProfile | null>(null);
  public profile$ = this.profileSubject.asObservable();

  constructor(private http: HttpClient) {
    this.restoreSession();
  }

  get currentProfile(): UserProfile | null {
    return this.profileSubject.value;
  }

  get isAuthenticated(): boolean {
    return this.profileSubject.value !== null;
  }

  hasRole(role: string): boolean {
    return this.profileSubject.value?.roles.includes(role) ?? false;
  }

  async login(): Promise<void> {
    const verifier = this.generateRandomString(64);
    const challenge = await this.sha256Base64Url(verifier);
    sessionStorage.setItem(this.verifierKey, verifier);

    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: 'openid profile email',
      code_challenge: challenge,
      code_challenge_method: 'S256'
    });
    window.location.href = `${this.keycloakBaseUrl}/auth?${params.toString()}`;
  }

  handleAuthCallback(): boolean {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const verifier = sessionStorage.getItem(this.verifierKey);
    if (!code || !verifier) {
      return false;
    }

    const body = new HttpParams()
      .set('grant_type', 'authorization_code')
      .set('client_id', this.clientId)
      .set('code', code)
      .set('redirect_uri', this.redirectUri)
      .set('code_verifier', verifier);

    this.http.post<any>(`${this.keycloakBaseUrl}/token`, body, {
      headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' })
    }).subscribe({
      next: (tokens) => {
        sessionStorage.removeItem(this.verifierKey);
        this.saveTokens(tokens);
        window.history.replaceState({}, document.title, '/');
      },
      error: (err) => {
        console.error('OIDC code exchange failed:', err);
        sessionStorage.removeItem(this.verifierKey);
      }
    });
    return true;
  }

  refreshSession(): Observable<any> {
    const refreshToken = this.profileSubject.value?.refreshToken ?? '';
    const body = new HttpParams()
      .set('grant_type', 'refresh_token')
      .set('client_id', this.clientId)
      .set('refresh_token', refreshToken);

    return this.http.post<any>(`${this.keycloakBaseUrl}/token`, body, {
      headers: new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' })
    }).pipe(tap((tokens) => this.saveTokens(tokens)));
  }

  logout(): void {
    const idToken = this.profileSubject.value?.idToken;
    sessionStorage.removeItem(this.storageKey);
    this.profileSubject.next(null);

    const params = new URLSearchParams({
      post_logout_redirect_uri: this.redirectUri,
      client_id: this.clientId
    });
    if (idToken) {
      params.set('id_token_hint', idToken);
    }
    window.location.href = `${this.keycloakBaseUrl}/logout?${params.toString()}`;
  }

  private saveTokens(tokens: any): void {
    const payload = this.decodeJwtPayload(tokens.access_token);
    const realmRoles: string[] = payload?.realm_access?.roles ?? [];
    const clientRoles: string[] = Object.values(payload?.resource_access ?? {})
      .flatMap((c: any) => c?.roles ?? []);

    const profile: UserProfile = {
      sub: payload.sub,
      username: payload.preferred_username ?? payload.sub,
      email: payload.email ?? '',
      givenName: payload.given_name ?? '',
      familyName: payload.family_name ?? '',
      roles: Array.from(new Set([...realmRoles, ...clientRoles])),
      exp: payload.exp,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      idToken: tokens.id_token
    };
    sessionStorage.setItem(this.storageKey, JSON.stringify(profile));
    this.profileSubject.next(profile);
  }

  private restoreSession(): void {
    const raw = sessionStorage.getItem(this.storageKey);
    if (!raw) return;
    try {
      const parsed: UserProfile = JSON.parse(raw);
      this.profileSubject.next(parsed);
    } catch {
      sessionStorage.removeItem(this.storageKey);
    }
  }

  private decodeJwtPayload(token: string): any {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
    );
    return JSON.parse(json);
  }

  private generateRandomString(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
  }

  private async sha256Base64Url(plain: string): Promise<string> {
    const data = new TextEncoder().encode(plain);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return btoa(String.fromCharCode(...new Uint8Array(hash)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
}
