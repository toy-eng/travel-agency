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

export interface UserNotificationPreferences {
  bookingUpdates: boolean;
  priceAlerts: boolean;
  deals: boolean;
  productNews: boolean;
}

export interface UserTravelPreferences {
  showTaxesUpfront: boolean;
  autoCheckIn: boolean;
  currency: string;
  language: string;
  seatPreference: string;
}

export interface UserAppearancePreferences {
  theme: string;
  density: string;
}

export interface UserPrivacyPreferences {
  twoFactorEnabled: boolean;
  saveSearchHistory: boolean;
  personalisedRecommendations: boolean;
}

export interface UserPreferences {
  notifications: UserNotificationPreferences;
  travel: UserTravelPreferences;
  appearance: UserAppearancePreferences;
  privacy: UserPrivacyPreferences;
  updatedAt: string;
}

export interface UserSession {
  id: string;
  device: string;
  ipAddress: string;
  location: string;
  current: boolean;
  lastActiveAt: string;
  createdAt: string;
}
