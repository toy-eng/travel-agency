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
  pendingEmail: boolean;
  phone: string;
  avatarUrl: string;
  dateOfBirth: string;
  address: UserAddress;
  emailVerified: boolean;
  createdAt: string;
}
