/**
 * Una operación de varios pasos que se confirma o se deshace entera.
 * Los use cases dependen de este contrato, no de Drizzle: los repositorios
 * invocados adentro escriben todos en la misma transacción vía AsyncLocalStorage,
 * y los eventos de dominio emitidos adentro salen recién al confirmar.
 */
export const UNIT_OF_WORK = Symbol('IUnitOfWork');

export interface IUnitOfWork {
  execute<T>(work: () => Promise<T>): Promise<T>;
}
