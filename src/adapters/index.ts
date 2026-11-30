import { AdapterRegistry, globalAdapterRegistry } from "../engine/registry";
import { CameraAdapter } from "./cameraAdapter";
import { ContactsAdapter } from "./contactsAdapter";
import { EmailAdapter } from "./emailAdapter";
import { failureInjection } from "./failureInjection";
import { PhoneAdapter } from "./phoneAdapter";
import { WhatsAppAdapter } from "./whatsappAdapter";

export * from "./contactsAdapter";
export * from "./phoneAdapter";
export * from "./whatsappAdapter";
export * from "./cameraAdapter";
export * from "./emailAdapter";
export * from "./failureInjection";

/**
 * Initializes and registers all five Layer 4 adapters into the AdapterRegistry.
 */
export function initializeDefaultAdapters(
  registry: AdapterRegistry = globalAdapterRegistry
): {
  contacts: ContactsAdapter;
  phone: PhoneAdapter;
  whatsapp: WhatsAppAdapter;
  camera: CameraAdapter;
  email: EmailAdapter;
  registry: AdapterRegistry;
} {
  const contacts = new ContactsAdapter();
  const phone = new PhoneAdapter();
  const whatsapp = new WhatsAppAdapter();
  const camera = new CameraAdapter();
  const email = new EmailAdapter();

  registry.register(contacts);
  registry.register(phone);
  registry.register(whatsapp);
  registry.register(camera);
  registry.register(email);

  return {
    contacts,
    phone,
    whatsapp,
    camera,
    email,
    registry,
  };
}
