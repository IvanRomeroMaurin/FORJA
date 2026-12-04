import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import dotenv from 'dotenv';

// Carga el .env de la raíz del monorepo cuando los scripts corren desde apps/api.
const rootEnvPath = resolve(__dirname, '../../../../.env');
if (existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}
dotenv.config();
