import { POMODORO_SECONDS, STORAGE_KEY, STORAGE_SCHEMA_VERSION } from '../utils/constants';
import type { FlowDeskData } from './storage';
import { hasValidStructure, StorageService } from './storage';

const sampleData: FlowDeskData = {
  projects: [
    {
      id: 'p1',
      name: 'Project Alpha',
      description: 'Demo project',
      technologies: ['Angular', 'TypeScript'],
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ],
  tasks: [
    {
      id: 't1',
      title: 'First task',
      description: '',
      priority: 'high',
      status: 'pending',
      projectId: 'p1',
    },
  ],
  sessions: [
    {
      id: 's1',
      taskId: 't1',
      projectId: 'p1',
      startedAt: '2026-01-01T00:00:00.000Z',
      endedAt: '2026-01-01T00:25:00.000Z',
      durationSeconds: POMODORO_SECONDS,
      plannedSeconds: POMODORO_SECONDS,
    },
  ],
};

interface FakeStorage {
  readonly store: Map<string, string>;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

function createFakeStorage(): FakeStorage {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('StorageService', () => {
  let fake: FakeStorage;
  const service = new StorageService();

  beforeEach(() => {
    fake = createFakeStorage();
    vi.stubGlobal('localStorage', fake);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('round-trips valid data through the versioned envelope', () => {
    expect(service.save(sampleData)).toEqual({ status: 'ok' });

    const raw = fake.store.get(STORAGE_KEY);
    expect(raw).toBeDefined();
    const envelope = JSON.parse(raw ?? '{}') as Record<string, unknown>;
    expect(envelope['version']).toBe(STORAGE_SCHEMA_VERSION);

    const result = service.load();
    expect(result.status).toBe('ok');
    if (result.status === 'ok') {
      expect(result.data).toEqual(sampleData);
    }
  });

  it('reports empty when the key does not exist', () => {
    expect(service.load()).toEqual({ status: 'empty' });
  });

  it('reports corrupt for invalid JSON without touching the stored value', () => {
    fake.store.set(STORAGE_KEY, '{not-json');
    expect(service.save(sampleData)).toEqual({ status: 'ok' });
    fake.store.set(STORAGE_KEY, '{not-json');

    expect(service.load()).toEqual({ status: 'corrupt' });
    expect(fake.store.get(STORAGE_KEY)).toBe('{not-json');
  });

  it('reports incompatible-version for a different schema version without touching it', () => {
    const raw = JSON.stringify({ version: 99, projects: [], tasks: [], sessions: [] });
    fake.store.set(STORAGE_KEY, raw);

    expect(service.load()).toEqual({ status: 'incompatible-version', foundVersion: 99 });
    expect(fake.store.get(STORAGE_KEY)).toBe(raw);
  });

  it('reports corrupt when collections have an invalid structure', () => {
    const wrongCollections = JSON.stringify({
      version: STORAGE_SCHEMA_VERSION,
      projects: 'nope',
      tasks: [],
      sessions: [],
    });
    fake.store.set(STORAGE_KEY, wrongCollections);
    expect(service.load()).toEqual({ status: 'corrupt' });

    const wrongTaskStatus = JSON.stringify({
      version: STORAGE_SCHEMA_VERSION,
      projects: [],
      tasks: [
        {
          id: 't1',
          title: 'Task',
          description: '',
          priority: 'high',
          status: 'doing',
          projectId: 'p1',
        },
      ],
      sessions: [],
    });
    fake.store.set(STORAGE_KEY, wrongTaskStatus);
    expect(service.load()).toEqual({ status: 'corrupt' });
    expect(fake.store.get(STORAGE_KEY)).toBe(wrongTaskStatus);
  });

  it('reports corrupt for invalid nested project fields without touching the stored value', () => {
    const raw = JSON.stringify({
      version: STORAGE_SCHEMA_VERSION,
      projects: [
        {
          id: 'p1',
          name: 'Project',
          description: '',
          technologies: [42],
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      tasks: [],
      sessions: [],
    });
    fake.store.set(STORAGE_KEY, raw);

    expect(service.load()).toEqual({ status: 'corrupt' });
    expect(fake.store.get(STORAGE_KEY)).toBe(raw);
  });

  it('reports unavailable when reading throws', () => {
    vi.spyOn(fake, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    expect(service.load()).toEqual({ status: 'unavailable' });
  });

  it('reports quota-exceeded when writing throws a quota DOMException', () => {
    vi.spyOn(fake, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    expect(service.save(sampleData)).toEqual({ status: 'quota-exceeded' });
  });

  it('reports unavailable when writing throws a non-quota error', () => {
    vi.spyOn(fake, 'setItem').mockImplementation(() => {
      throw new Error('Unexpected failure');
    });
    expect(service.save(sampleData)).toEqual({ status: 'unavailable' });
  });

  it('exposes the structural validation reused by the store (hasValidStructure)', () => {
    expect(hasValidStructure(sampleData)).toBe(true);
    expect(
      hasValidStructure({
        ...sampleData,
        tasks: [{ ...sampleData.tasks[0], status: 'doing' }],
      }),
    ).toBe(false);
    expect(
      hasValidStructure({
        ...sampleData,
        projects: [{ ...sampleData.projects[0], technologies: [42] }],
      }),
    ).toBe(false);
    expect(hasValidStructure({ projects: [] })).toBe(false);
    expect(hasValidStructure(null)).toBe(false);
  });

  it('reports unavailable when LocalStorage is not accessible at all', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(service.load()).toEqual({ status: 'unavailable' });
    expect(service.save(sampleData)).toEqual({ status: 'unavailable' });
  });
});
