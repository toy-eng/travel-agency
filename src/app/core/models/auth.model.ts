import type { User } from './user';

export interface CreateAccountModel {
  firstName: string;
  lastName: string;
  countryIso2: string;
  phoneNumber: string;
  email: string;
  password: string;
  confirmPassword: string;
  countryCode: string;
  acceptedTerms: boolean;
}

export interface PasswordRequirement {
  label: string;
  met: boolean;
}

export interface CreateAccountPayload {
  firstName: string;
  lastName: string;
  phoneCountryIso: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface CreateAccountResponse {
  message: string;
  user?: User;
}

export interface CreateAccountErrorResponse {
  error: {
    message: string;
  };
  headers: unknown;
  message: string;
  name: 'HttpErrorResponse';
  ok: false;
  redirected: boolean;
  responseType: string;
  status: number;
  statusText: string;
  type: string | undefined;
  url: string | null;
}
