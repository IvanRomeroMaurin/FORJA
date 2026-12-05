export type LocalEventTopic = 'steps-updated' | 'activity-updated';

type Listener = () => void;

const listenersByTopic = new Map<LocalEventTopic, Set<Listener>>();

/** Bus mínimo en memoria para que features aislados refresquen vistas locales sin acoplarse entre sí. */
export function emitLocalEvent(topic: LocalEventTopic): void {
  const listeners = listenersByTopic.get(topic);
  if (!listeners) {
    return;
  }
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeLocalEvent(topic: LocalEventTopic, listener: Listener): () => void {
  let listeners = listenersByTopic.get(topic);
  if (!listeners) {
    listeners = new Set();
    listenersByTopic.set(topic, listeners);
  }
  listeners.add(listener);
  return () => {
    listeners?.delete(listener);
  };
}
