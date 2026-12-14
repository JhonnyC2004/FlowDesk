import { POMODORO_SECONDS, STORAGE_KEY, STORAGE_SCHEMA_VERSION } from './constants';

describe('domain constants', () => {
  it('matches the values decided in ADR-0001', () => {
    expect(STORAGE_KEY).toBe('flowdesk:v1');
    expect(STORAGE_SCHEMA_VERSION).toBe(1);
    expect(POMODORO_SECONDS).toBe(1500);
  });
});
