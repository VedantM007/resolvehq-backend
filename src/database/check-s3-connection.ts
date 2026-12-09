import {
  PutObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand
} from '@aws-sdk/client-s3';

import { s3Client } from '../config/s3.js';
import { env } from '../config/env.js';

const testObjectKey = 'profile-pictures/sdk-connectivity-test.txt';

const checkS3Connection = async (): Promise<void> => {
  try {
    console.log('Checking AWS S3 connectivity...');

    await s3Client.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET_NAME,
        Key: testObjectKey,
        Body: 'ResolveHQ AWS SDK connectivity test',
        ContentType: 'text/plain'
      })
    );

    console.log('S3 upload successful.');

    const headResult = await s3Client.send(
      new HeadObjectCommand({
        Bucket: env.S3_BUCKET_NAME,
        Key: testObjectKey
      })
    );

    console.log('S3 object verification successful.');
    console.log('Content type:', headResult.ContentType);
    console.log('Content length:', headResult.ContentLength);

    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: env.S3_BUCKET_NAME,
        Key: testObjectKey
      })
    );

    console.log('S3 test object deleted successfully.');
    console.log('AWS S3 connectivity test completed.');
  } catch (error) {
    console.error('AWS S3 connectivity test failed:', error);
    process.exitCode = 1;
  } finally {
    s3Client.destroy();
  }
};

void checkS3Connection();