import { env } from '../config/env.js';
import {
  auth0UserInfoSchema,
  type Auth0UserInfo
} from '../validators/auth0-userinfo.validator.js';

interface Auth0UserInfoOptions {
  accessToken: string;
  expectedSubject: string;
}

export const getAuth0UserInfo = async ({
  accessToken,
  expectedSubject
}: Auth0UserInfoOptions): Promise<Auth0UserInfo> => {
  const response = await fetch(
    `https://${env.AUTH0_DOMAIN}/userinfo`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(5000)
    }
  );

  if (!response.ok) {
    throw new Error(
      `Auth0 UserInfo request failed with status ${response.status}`
    );
  }

  const responseBody: unknown = await response.json();

  const validationResult =
    auth0UserInfoSchema.safeParse(responseBody);

  if (!validationResult.success) {
    throw new Error('Invalid Auth0 UserInfo response');
  }

  const userInfo = validationResult.data;

  if (userInfo.sub !== expectedSubject) {
    throw new Error('Auth0 identity subject mismatch');
  }

  return userInfo;
};