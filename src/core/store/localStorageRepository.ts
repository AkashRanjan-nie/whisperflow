import { Workflow } from "../../types/plan";
import { Contact, UserSettings } from "../../types/common";
import {
  IWorkflowRepository,
  ISettingsRepository,
  IContactsRepository,
  ISaraRepository,
} from "./types";

export const STORAGE_VERSION = "v1";

export const STORAGE_KEYS = {
  WORKFLOWS: `sara_${STORAGE_VERSION}_workflows`,
  SETTINGS: `sara_${STORAGE_VERSION}_settings`,
  CONTACTS: `sara_${STORAGE_VERSION}_contacts_overrides`,
} as const;

export const DEFAULT_USER_SETTINGS: UserSettings = {
  language: "en-IN",
  voiceSpeed: 0.9,
  voicePitch: 1.0,
  highContrast: false,
  largeText: true,
  hapticFeedback: true,
  requireApprovalForActions: true,
};

/**
 * Safely parse JSON strings with a fallback to guard against data corruption.
 */
export function safeJsonParse<T>(value: string | null, fallback: T): T {
  if (value === null || value === undefined || value.trim() === "") {
    return fallback;
  }
  try {
    const parsed = JSON.parse(value);
    return parsed ?? fallback;
  } catch (err) {
    console.warn("[LocalStorageRepository] JSON parse error, using fallback:", err);
    return fallback;
  }
}

/**
 * In-memory fallback storage when localStorage is unavailable (e.g., SSR or node environment).
 */
class MemoryStorage {
  private store: Map<string, string> = new Map();

  public getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  public setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  public removeItem(key: string): void {
    this.store.delete(key);
  }

  public clear(): void {
    this.store.clear();
  }
}

function getStorageBackend(): Storage | MemoryStorage {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      // Test storage availability (can fail in private browsing)
      const testKey = "__sara_test__";
      window.localStorage.setItem(testKey, "1");
      window.localStorage.removeItem(testKey);
      return window.localStorage;
    } catch {
      // Fallback if localStorage quota exceeded or denied
    }
  }
  return new MemoryStorage();
}

export class LocalStorageWorkflowRepository implements IWorkflowRepository {
  private storage: Storage | MemoryStorage;

  constructor(storage?: Storage | MemoryStorage) {
    this.storage = storage ?? getStorageBackend();
  }

  public async getAll(): Promise<Workflow[]> {
    const raw = this.storage.getItem(STORAGE_KEYS.WORKFLOWS);
    const workflows = safeJsonParse<Workflow[]>(raw, []);
    return Array.isArray(workflows) ? workflows : [];
  }

  public async getById(id: string): Promise<Workflow | null> {
    const all = await this.getAll();
    return all.find((w) => w.id === id) ?? null;
  }

  public async save(workflow: Workflow): Promise<void> {
    const all = await this.getAll();
    const index = all.findIndex((w) => w.id === workflow.id);
    if (index >= 0) {
      all[index] = { ...workflow, updatedAt: Date.now() };
    } else {
      all.push({ ...workflow, updatedAt: Date.now() });
    }
    this.storage.setItem(STORAGE_KEYS.WORKFLOWS, JSON.stringify(all));
  }

  public async delete(id: string): Promise<void> {
    const all = await this.getAll();
    const filtered = all.filter((w) => w.id !== id);
    this.storage.setItem(STORAGE_KEYS.WORKFLOWS, JSON.stringify(filtered));
  }

  public async clear(): Promise<void> {
    this.storage.removeItem(STORAGE_KEYS.WORKFLOWS);
  }
}

export class LocalStorageSettingsRepository implements ISettingsRepository {
  private storage: Storage | MemoryStorage;

  constructor(storage?: Storage | MemoryStorage) {
    this.storage = storage ?? getStorageBackend();
  }

  public async getSettings(): Promise<UserSettings> {
    const raw = this.storage.getItem(STORAGE_KEYS.SETTINGS);
    const saved = safeJsonParse<Partial<UserSettings>>(raw, {});
    return { ...DEFAULT_USER_SETTINGS, ...saved };
  }

  public async updateSettings(
    partial: Partial<UserSettings>
  ): Promise<UserSettings> {
    const current = await this.getSettings();
    const updated = { ...current, ...partial };
    this.storage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    return updated;
  }

  public async resetSettings(): Promise<UserSettings> {
    this.storage.setItem(
      STORAGE_KEYS.SETTINGS,
      JSON.stringify(DEFAULT_USER_SETTINGS)
    );
    return { ...DEFAULT_USER_SETTINGS };
  }
}

export class LocalStorageContactsRepository implements IContactsRepository {
  private storage: Storage | MemoryStorage;

  constructor(storage?: Storage | MemoryStorage) {
    this.storage = storage ?? getStorageBackend();
  }

  public async getContactsOverrides(): Promise<Contact[]> {
    const raw = this.storage.getItem(STORAGE_KEYS.CONTACTS);
    const contacts = safeJsonParse<Contact[]>(raw, []);
    return Array.isArray(contacts) ? contacts : [];
  }

  public async getContactOverrideById(id: string): Promise<Contact | null> {
    const all = await this.getContactsOverrides();
    return all.find((c) => c.id === id) ?? null;
  }

  public async saveContactOverride(contact: Contact): Promise<void> {
    const all = await this.getContactsOverrides();
    const index = all.findIndex((c) => c.id === contact.id);
    if (index >= 0) {
      all[index] = contact;
    } else {
      all.push(contact);
    }
    this.storage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(all));
  }

  public async deleteContactOverride(id: string): Promise<void> {
    const all = await this.getContactsOverrides();
    const filtered = all.filter((c) => c.id !== id);
    this.storage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(filtered));
  }

  public async clearContactOverrides(): Promise<void> {
    this.storage.removeItem(STORAGE_KEYS.CONTACTS);
  }
}

export class LocalStorageSaraRepository implements ISaraRepository {
  public workflows: IWorkflowRepository;
  public settings: ISettingsRepository;
  public contacts: IContactsRepository;

  constructor(storage?: Storage | MemoryStorage) {
    const backend = storage ?? getStorageBackend();
    this.workflows = new LocalStorageWorkflowRepository(backend);
    this.settings = new LocalStorageSettingsRepository(backend);
    this.contacts = new LocalStorageContactsRepository(backend);
  }

  /**
   * Clears workflows and custom contact overrides for a clean demo state.
   * Keeps settings intact so user preferences (contrast, font) persist.
   */
  public async clearDemoData(): Promise<void> {
    await this.workflows.clear();
    await this.contacts.clearContactOverrides();
  }
}

export function createSaraRepository(
  customStorage?: Storage | MemoryStorage
): ISaraRepository {
  return new LocalStorageSaraRepository(customStorage);
}

export const saraRepository: ISaraRepository = new LocalStorageSaraRepository();
