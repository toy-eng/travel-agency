import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { API_BASE_URL } from '../../../tokens/api-base-url.token';
import { Observable } from 'rxjs';
import { CreateAccountPayload, CreateAccountResponse, LoginPayload, LoginResponse } from '../../models/auth.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_BASE_URL)

  createAccount(payload: CreateAccountPayload):Observable<CreateAccountResponse> {
    return this.http.post<CreateAccountResponse>(`${this.apiUrl}/auth/create-account`, payload)
  }

  login(payload: LoginPayload)
  :Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, payload)
  }
}
