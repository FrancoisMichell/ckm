import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { writeFileSync } from 'fs';
import { resolve } from 'path';
import { AppModule } from '../src/app.module';

async function main(): Promise<void> {
  process.env['SWAGGER_ENABLED'] = 'true';

  const app = await NestFactory.create(AppModule, {
    bufferLogs: false,
    logger: false,
  });

  const docBuilder = new DocumentBuilder()
    .setTitle('CKM API')
    .setDescription(
      'CKM (BJJ academy management) backend. Multi-tenant per teacher; '
        + 'JWT Bearer auth with refresh-token rotation and family revocation '
        + 'on replay. All errors emit application/problem+json (RFC 7807).',
    )
    .setVersion('0.1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .build();

  const document = SwaggerModule.createDocument(app, docBuilder);
  const outputPath = resolve(__dirname, '..', 'openapi.json');
  writeFileSync(outputPath, JSON.stringify(document, null, 2));
  console.log(`OpenAPI JSON written to ${outputPath}`);

  await app.close();
  process.exit(0);
}

void main().catch((err: unknown) => {
  console.error('swagger-emit failed:', err);
  process.exit(1);
});
