import { Injectable, type OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { type IUnitOfWork } from '../common/contracts/unit-of-work.contract';
import { DatabaseService } from './database.service';
import { transaccionEnCurso } from './transaccion-en-curso';

/**
 * Implementa `IUnitOfWork` con una transacción interactiva de Drizzle.
 * Los eventos emitidos durante `execute()` se retienen y se despachan recién al
 * confirmar la transacción: si ocurre un rollback, ningún listener recibe eventos
 * de cambios que nunca persistieron.
 */
@Injectable()
export class DrizzleUnitOfWork implements IUnitOfWork, OnModuleInit {
  constructor(
    private readonly database: DatabaseService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  onModuleInit(): void {
    holdEventsUntilCommit(this.eventEmitter);
  }

  async execute<T>(work: () => Promise<T>): Promise<T> {
    if (transaccionEnCurso.getStore()) {
      return work();
    }

    const onCommit: (() => void)[] = [];
    const result = await this.database.root.transaction((tx) =>
      transaccionEnCurso.run({ tx, onCommit }, work),
    );
    for (const action of onCommit) {
      action();
    }
    return result;
  }
}

function holdEventsUntilCommit(eventEmitter: EventEmitter2): void {
  const originalEmit = eventEmitter.emit.bind(eventEmitter);
  const originalEmitAsync = eventEmitter.emitAsync.bind(eventEmitter);

  eventEmitter.emit = ((...args: Parameters<EventEmitter2['emit']>) => {
    const current = transaccionEnCurso.getStore();
    if (!current) {
      return originalEmit(...args);
    }
    current.onCommit.push(() => originalEmit(...args));
    return true;
  }) as EventEmitter2['emit'];

  eventEmitter.emitAsync = ((...args: Parameters<EventEmitter2['emitAsync']>) => {
    const current = transaccionEnCurso.getStore();
    if (!current) {
      return originalEmitAsync(...args);
    }
    current.onCommit.push(() => {
      void originalEmitAsync(...args);
    });
    return Promise.resolve([]);
  }) as EventEmitter2['emitAsync'];
}
