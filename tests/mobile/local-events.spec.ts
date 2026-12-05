import { describe, expect, it, vi } from 'vitest';
import { emitLocalEvent, subscribeLocalEvent } from '@mobile/shared/lib/local-events';

describe('local-events bus', () => {
  it('notifies subscribers of matching topics and cleans up on unsubscribe', () => {
    const onSteps = vi.fn();
    const onActivity = vi.fn();

    const unsubSteps = subscribeLocalEvent('steps-updated', onSteps);
    const unsubActivity = subscribeLocalEvent('activity-updated', onActivity);

    emitLocalEvent('steps-updated');
    expect(onSteps).toHaveBeenCalledTimes(1);
    expect(onActivity).not.toHaveBeenCalled();

    unsubSteps();
    emitLocalEvent('steps-updated');
    expect(onSteps).toHaveBeenCalledTimes(1);

    emitLocalEvent('activity-updated');
    expect(onActivity).toHaveBeenCalledTimes(1);
    unsubActivity();
  });
});
