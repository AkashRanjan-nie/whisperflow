import { Workflow } from "../../types/plan";
import { Contact, UserSettings } from "../../types/common";

export interface IWorkflowRepository {
  getAll(): Promise<Workflow[]>;
  getById(id: string): Promise<Workflow | null>;
  save(workflow: Workflow): Promise<void>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
}

export interface ISettingsRepository {
  getSettings(): Promise<UserSettings>;
  updateSettings(partial: Partial<UserSettings>): Promise<UserSettings>;
  resetSettings(): Promise<UserSettings>;
}

export interface IContactsRepository {
  getContactsOverrides(): Promise<Contact[]>;
  getContactOverrideById(id: string): Promise<Contact | null>;
  saveContactOverride(contact: Contact): Promise<void>;
  deleteContactOverride(id: string): Promise<void>;
  clearContactOverrides(): Promise<void>;
}

export interface ISaraRepository {
  workflows: IWorkflowRepository;
  settings: ISettingsRepository;
  contacts: IContactsRepository;
  /**
   * Resets all simulated state, clearing workflows and contact overrides
   * back to fresh demo defaults.
   */
  clearDemoData(): Promise<void>;
}
