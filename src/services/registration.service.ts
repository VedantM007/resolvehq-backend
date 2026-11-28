import type { PoolClient } from 'pg';
import { env } from '../config/env.js';
import { pool } from '../config/database.js';

import type {
  RegisterCustomerParams,
  CustomerRegistrationResult
} from '../types/registration.types.js';

export class RegistrationServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string
  ) {
    super(message);
    this.name = 'RegistrationServiceError';
  }
}

interface CustomerDatabaseRow {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  profilePictureKey: string | null;
  isActive: boolean;
  onboardingCompletedAt: string | null;
  createdAt: string;
}

const findUserByIdentity = async (
  client: PoolClient,
  issuer: string,
  subject: string
): Promise<CustomerDatabaseRow | null> => {
  const result = await client.query<CustomerDatabaseRow>(
    `
      SELECT
        u.id,
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.email,
        r.name AS role,
        u.profile_picture_key AS "profilePictureKey",
        u.is_active AS "isActive",
        u.onboarding_completed_at::TEXT AS "onboardingCompletedAt",
        u.created_at::TEXT AS "createdAt"
      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      WHERE
        u.auth0_issuer = $1
        AND u.auth0_subject = $2
      LIMIT 1
    `,
    [issuer, subject]
  );

  return result.rows[0] ?? null;
};

const ensureCustomerAccount = (
  user: CustomerDatabaseRow
): void => {
  if (!user.isActive) {
    throw new RegistrationServiceError(
      'Your ResolveHQ account is inactive',
      403,
      'ACCOUNT_INACTIVE'
    );
  }

  if (user.role !== 'CUSTOMER') {
    throw new RegistrationServiceError(
      'This account cannot be registered through customer registration',
      403,
      'INVALID_REGISTRATION_ROLE'
    );
  }
};

const ensureMatchingEmail = (
  existingEmail: string,
  requestedEmail: string
): void => {
  if (existingEmail !== requestedEmail) {
    throw new RegistrationServiceError(
      'This Auth0 identity is already associated with a different email address',
      409,
      'IDENTITY_EMAIL_MISMATCH'
    );
  }
};

const findUserByEmail = async (
  client: PoolClient,
  email: string
): Promise<boolean> => {
  const result = await client.query(
    `
      SELECT id
      FROM users
      WHERE email = $1
      LIMIT 1
    `,
    [email]
  );

  return result.rowCount !== null && result.rowCount > 0;
};

const getCustomerRoleId = async (
  client: PoolClient
): Promise<number> => {
  const result = await client.query<{ id: number }>(
    `
      SELECT id
      FROM roles
      WHERE name = $1
      LIMIT 1
    `,
    ['CUSTOMER']
  );

  const role = result.rows[0];

  if (!role) {
    throw new Error('CUSTOMER role not found in database');
  }

  return role.id;
};

const recordTermsAcceptance = async (
  client: PoolClient,
  userId: string,
  termsVersion: string
): Promise<void> => {
  await client.query(
    `
      INSERT INTO user_terms_acceptances (
        user_id,
        terms_version
      )
      VALUES ($1, $2)
      ON CONFLICT (user_id, terms_version) DO NOTHING
    `,
    [userId, termsVersion]
  );
};

const mapCustomerResult = (
  user: CustomerDatabaseRow,
  isNewUser: boolean
): CustomerRegistrationResult => ({
  ...user,
  isNewUser
});

export const registerCustomer = async ({
  registration,
  auth0Issuer,
  auth0Subject,
  email
}: RegisterCustomerParams): Promise<CustomerRegistrationResult> => {
  const normalizedEmail = email.trim().toLowerCase();

  if (!registration.termsAccepted) {
  throw new RegistrationServiceError(
    'You must accept the terms and conditions',
    400,
    'TERMS_NOT_ACCEPTED'
  );
}

if (registration.termsVersion !== env.TERMS_VERSION) {
  throw new RegistrationServiceError(
    'The terms and conditions have been updated. Please review and accept the latest version.',
    400,
    'TERMS_VERSION_MISMATCH'
  );
}

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Check whether the Auth0 identity already exists.
    const existingUser = await findUserByIdentity(
      client,
      auth0Issuer,
      auth0Subject
    );

    if (existingUser) {
      ensureCustomerAccount(existingUser);

      ensureMatchingEmail(
        existingUser.email,
        normalizedEmail
      );

      // Record a newly accepted terms version if applicable.
      await recordTermsAcceptance(
        client,
        existingUser.id,
        env.TERMS_VERSION
      );

      await client.query('COMMIT');

      return mapCustomerResult(existingUser, false);
    }

    // 2. Check whether another account owns this email.
    const emailAlreadyExists = await findUserByEmail(
      client,
      normalizedEmail
    );

    if (emailAlreadyExists) {
      throw new RegistrationServiceError(
        'An account with this email address already exists',
        409,
        'EMAIL_ALREADY_REGISTERED'
      );
    }

    // 3. Retrieve the CUSTOMER role from the database.
    const customerRoleId = await getCustomerRoleId(client);

    // 4. Create the customer account.
    // ON CONFLICT handles concurrent registration attempts.
    const insertResult = await client.query(
      `
        INSERT INTO users (
          auth0_issuer,
          auth0_subject,
          first_name,
          last_name,
          email,
          role_id
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT DO NOTHING
        RETURNING id
      `,
      [
        auth0Issuer,
        auth0Subject,
        registration.firstName,
        registration.lastName,
        normalizedEmail,
        customerRoleId
      ]
    );

    // 5. Handle a concurrent registration or unique constraint conflict.
    if (insertResult.rowCount === 0) {
      const concurrentUser = await findUserByIdentity(
        client,
        auth0Issuer,
        auth0Subject
      );

      if (concurrentUser) {
        ensureCustomerAccount(concurrentUser);

        ensureMatchingEmail(
          concurrentUser.email,
          normalizedEmail
        );

        await recordTermsAcceptance(
          client,
          concurrentUser.id,
          env.TERMS_VERSION
        );

        await client.query('COMMIT');

        return mapCustomerResult(concurrentUser, false);
      }

      throw new RegistrationServiceError(
        'An account with this email address already exists',
        409,
        'EMAIL_ALREADY_REGISTERED'
      );
    }

    const userId: string = insertResult.rows[0].id;

    // 6. Record terms acceptance.
    await recordTermsAcceptance(
      client,
      userId,
      env.TERMS_VERSION
    );

    // 7. Retrieve the newly created customer.
    const newUser = await findUserByIdentity(
      client,
      auth0Issuer,
      auth0Subject
    );

    if (!newUser) {
      throw new Error(
        'Unable to retrieve the newly created customer'
      );
    }

    // 8. Commit the transaction.
    await client.query('COMMIT');

    return mapCustomerResult(newUser, true);

  } catch (error) {
    // Roll back without masking the original error.
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error(
        'Registration transaction rollback failed:',
        rollbackError
      );
    }

    throw error;

  } finally {
    // Always release the database connection.
    client.release();
  }
};