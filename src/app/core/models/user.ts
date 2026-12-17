export interface UserAddress {
  street: string;
  neighbourhood: string | null;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatarUrl: string;
  dateOfBirth: string;
  address: UserAddress;
  emailVerified: boolean;
  createdAt: string;
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string;
  address?: UserAddress;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirmation: string;
}
