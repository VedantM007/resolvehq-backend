export interface CustomerRegistrationInput {
  firstName: string;
  lastName: string;
  termsAccepted: boolean;
  termsVersion: string;
}

export interface CustomerRegistrationResult {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  profilePictureKey: string | null;
  isActive: boolean;
  onboardingCompletedAt: string | null;
  createdAt: string;
  isNewUser: boolean;
}

export interface RegisterCustomerParams {
  registration: CustomerRegistrationInput;
  auth0Issuer: string;
  auth0Subject: string;
  email: string;
}