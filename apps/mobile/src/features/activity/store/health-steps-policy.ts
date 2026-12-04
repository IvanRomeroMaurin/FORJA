import type { StepSource } from '@forja/domain';

/**
 * Qué hacer cuando Health Connect informa pasos de hoy y ya hay un registro local.
 * Health Connect gana si el registro actual ya venía de ahí o si trae más pasos; no pisamos
 * una carga manual más alta, porque el usuario pudo haber sumado pasos que el reloj no vio.
 */
export function shouldAdoptHealthSteps(
  local: { steps: number; source: StepSource } | null,
  healthSteps: number,
): boolean {
  if (local === null) {
    return healthSteps > 0;
  }
  if (healthSteps === local.steps) {
    return false;
  }
  return local.source === 'HEALTH_CONNECT' || healthSteps > local.steps;
}
