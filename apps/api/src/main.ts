import './config/load-env';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './common/filters/domain-exception.filter';
import { loadApiEnv } from './config/env.schema';

async function bootstrap(): Promise<void> {
  const env = loadApiEnv();
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');
  app.useGlobalFilters(new DomainExceptionFilter());
  app.enableShutdownHooks();

  await app.listen(env.API_PORT);
  console.log(`Forja API escuchando en http://localhost:${env.API_PORT}/api/v1`);
}

bootstrap().catch((error: unknown) => {
  console.error('Error iniciando Forja API:', error);
  process.exit(1);
});
