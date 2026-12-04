import { TurboModuleRegistry } from 'react-native';
import type * as HealthConnect from 'react-native-health-connect';
import type { StepReader } from './health-steps';

/**
 * Lector de pasos sobre Health Connect (Android). El módulo nativo solo existe en un Development
 * Build o APK; en Expo Go el `require` falla y el lector se declara no disponible, así la app
 * sigue arrancando y los pasos quedan en carga manual.
 */
type HealthConnectModule = typeof HealthConnect;

const SDK_AVAILABLE = 3;

let cachedModule: HealthConnectModule | null | undefined;

function loadModule(): HealthConnectModule | null {
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  // Preguntar al registro nativo ANTES de cargar el paquete: en Expo Go, cargarlo dispara un
  // invariant que React Native reporta como error aunque lo atrapemos.
  if (TurboModuleRegistry.get('HealthConnect') == null) {
    cachedModule = null;
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedModule = require('react-native-health-connect') as HealthConnectModule;
  } catch {
    cachedModule = null;
  }
  return cachedModule;
}

async function initialized(module: HealthConnectModule): Promise<boolean> {
  try {
    return (await module.getSdkStatus()) === SDK_AVAILABLE && (await module.initialize());
  } catch {
    return false;
  }
}

async function hasStepsPermission(module: HealthConnectModule): Promise<boolean> {
  try {
    const granted = await module.getGrantedPermissions();
    return granted.some(
      (permission) =>
        'recordType' in permission &&
        permission.recordType === 'Steps' &&
        permission.accessType === 'read',
    );
  } catch {
    return false;
  }
}

export const healthConnectStepReader: StepReader = {
  source: 'HEALTH_CONNECT',

  async getStatus() {
    const module = loadModule();
    if (!module || !(await initialized(module))) {
      return 'UNAVAILABLE';
    }
    return (await hasStepsPermission(module)) ? 'READY' : 'NEEDS_PERMISSION';
  },

  async requestAccess() {
    const module = loadModule();
    if (!module || !(await initialized(module))) {
      return false;
    }
    try {
      await module.requestPermission([{ accessType: 'read', recordType: 'Steps' }]);
    } catch {
      return false;
    }
    return hasStepsPermission(module);
  },

  async readStepsForDate(date) {
    const module = loadModule();
    if (!module || !(await initialized(module)) || !(await hasStepsPermission(module))) {
      return null;
    }
    const [year, month, day] = date.split('-').map(Number) as [number, number, number];
    const start = new Date(year, month - 1, day, 0, 0, 0, 0);
    const end = new Date(year, month - 1, day + 1, 0, 0, 0, 0);
    try {
      const result = await module.aggregateRecord({
        recordType: 'Steps',
        timeRangeFilter: {
          operator: 'between',
          startTime: start.toISOString(),
          endTime: end.toISOString(),
        },
      });
      return Math.round(result.COUNT_TOTAL);
    } catch {
      return null;
    }
  },
};
