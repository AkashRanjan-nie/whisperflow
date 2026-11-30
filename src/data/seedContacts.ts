import { Contact } from "../types/common";

export interface SeedContact extends Contact {
  city: string;
  notes?: string;
}

export const SEED_CONTACTS: SeedContact[] = [
  {
    id: "contact_ravi_son",
    name: "Ravi Sharma",
    relationship: "Son (Beta)",
    city: "New Delhi",
    phoneNumber: "+91 98765 43210",
    email: "ravi.sharma.delhi@example.com",
    isQuickDial: true,
    notes: "Eldest son, lives in Saket, New Delhi",
  },
  {
    id: "contact_ravi_accountant",
    name: "Ravi Sharma",
    relationship: "Accountant (CA)",
    city: "Mumbai",
    phoneNumber: "+91 98111 22233",
    email: "ravi.ca.mumbai@example.com",
    isQuickDial: false,
    notes: "Chartered accountant for pension and tax returns",
  },
  {
    id: "contact_surbhi",
    name: "Surbhi",
    relationship: "Daughter-in-law (Bahu)",
    city: "Bengaluru",
    phoneNumber: "+91 98222 33344",
    email: "surbhi@example.com",
    isQuickDial: true,
    notes: "Married to Ravi, works in Whitefield, Bengaluru",
  },
  {
    id: "contact_dr_arvind",
    name: "Dr. Arvind Sharma",
    relationship: "Family Doctor",
    city: "New Delhi",
    phoneNumber: "+91 98333 44455",
    email: "dr.arvind.sharma@example.com",
    isQuickDial: true,
    notes: "Cardiologist, available for emergency consultations",
  },
  {
    id: "contact_priya",
    name: "Priya Patel",
    relationship: "Neighbor",
    city: "New Delhi",
    phoneNumber: "+91 98444 55566",
    isQuickDial: false,
    notes: "Next-door neighbor in Flat 402, keyholder",
  },
  {
    id: "contact_ramesh_gowda",
    name: "Ramesh Gowda",
    relationship: "Grandson (Mommagga)",
    city: "Bengaluru",
    phoneNumber: "+91 98555 66677",
    email: "ramesh.gowda@example.com",
    isQuickDial: true,
    notes: "Engineering student in Bengaluru",
  },
  {
    id: "contact_suresh_chemist",
    name: "Suresh Kumar",
    relationship: "Chemist (Apollo Pharmacy)",
    city: "Bengaluru",
    phoneNumber: "+91 98666 77788",
    isQuickDial: false,
    notes: "Delivers monthly blood pressure medications",
  },
];

/**
 * Search contacts with multi-match duplicate detection.
 */
export function searchSeedContacts(query: string): SeedContact[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  return SEED_CONTACTS.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.relationship.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.phoneNumber.includes(q)
  );
}
