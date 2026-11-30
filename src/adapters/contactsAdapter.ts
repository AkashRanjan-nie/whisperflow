import { EventBus, globalEventBus } from "../core/eventBus";
import { ISaraRepository, saraRepository } from "../core/store";
import { SEED_CONTACTS, SeedContact } from "../data/seedContacts";
import { Adapter, AdapterHealth, AdapterMode, AdapterResult } from "../types/adapter";
import { Contact } from "../types/common";
import { AppEventType } from "../types/event";
import { Task } from "../types/task";
import { failureInjection } from "./failureInjection";

export class ContactsAdapter implements Adapter {
  public readonly id = "contacts_adapter";
  public readonly mode: AdapterMode = "SIMULATED";
  public readonly capabilities = ["contacts", "search_contact", "select_contact"];
  private repository: ISaraRepository;
  private eventBus: EventBus;

  constructor(repository?: ISaraRepository, eventBus?: EventBus) {
    this.repository = repository ?? saraRepository;
    this.eventBus = eventBus ?? globalEventBus;
  }

  /**
   * Search contacts across seed data and persistent overrides.
   * Handles duplicate detection and returns all matches for disambiguation.
   */
  public async searchContacts(query: string): Promise<Contact[]> {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    // Search seed data
    const seedMatches = SEED_CONTACTS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.relationship.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.phoneNumber.includes(q)
    );

    // Search user overrides in repository
    const overrides = await this.repository.contacts.getContactsOverrides();
    const overrideMatches = overrides.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.relationship.toLowerCase().includes(q) ||
        c.phoneNumber.includes(q)
    );

    // Combine results (avoiding ID collisions)
    const combined: Contact[] = [...seedMatches];
    for (const ov of overrideMatches) {
      if (!combined.some((c) => c.id === ov.id)) {
        combined.push(ov);
      }
    }

    return combined;
  }

  public async getContactById(id: string): Promise<Contact | null> {
    const override = await this.repository.contacts.getContactOverrideById(id);
    if (override) return override;

    return SEED_CONTACTS.find((c) => c.id === id) ?? null;
  }

  public async getAllContacts(): Promise<Contact[]> {
    const overrides = await this.repository.contacts.getContactsOverrides();
    const all: Contact[] = [...SEED_CONTACTS];
    for (const ov of overrides) {
      if (!all.some((c) => c.id === ov.id)) {
        all.push(ov);
      }
    }
    return all;
  }

  public async execute(task: Task): Promise<AdapterResult> {
    failureInjection.checkFailure(this.id, task.actionType);

    const query =
      (task.params.query as string) ||
      (task.params.contactName as string) ||
      "";

    const matches = await this.searchContacts(query);

    // If a single match or specific contact was targeted, emit CONTACT_SELECTED
    if (matches.length === 1) {
      const selected = matches[0];
      this.eventBus.publish(AppEventType.CONTACT_SELECTED, {
        contactId: selected.id,
        contactName: selected.name,
        phoneNumber: selected.phoneNumber,
      });
    }

    return {
      success: true,
      simulated: true,
      data: {
        matches,
        count: matches.length,
        hasDuplicates: matches.length > 1,
        query,
      },
    };
  }

  public async healthCheck(): Promise<AdapterHealth> {
    return {
      healthy: true,
      message: `Contacts adapter active with ${SEED_CONTACTS.length} seed contacts.`,
      checkedAt: Date.now(),
    };
  }
}
