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

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  user?: User;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface VerifyResetCodePayload {
  email: string;
  code: string;
}

export interface VerifyResetCodeResponse {
  message: string;
  data: {
    resetToken: string;
  };
}

export interface ResetPasswordPayload {
  resetToken: string;
  newPassword: string;
  email: string;
}

export interface ResetPasswordResponse {
  message: string;
}
