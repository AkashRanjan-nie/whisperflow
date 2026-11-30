"use client";

import React from "react";
import { Modal } from "../ui/Modal";
import { Contact } from "../../types/common";

export interface ContactSelectionModalProps {
  isOpen: boolean;
  searchQuery: string;
  contacts: Contact[];
  onSelectContact: (contact: Contact) => void;
  onCancel: () => void;
}

export const ContactSelectionModal: React.FC<ContactSelectionModalProps> = ({
  isOpen,
  searchQuery,
  contacts,
  onSelectContact,
  onCancel,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="Which Contact Did You Mean?"
    >
      <div className="space-y-4">
        <p className="text-base text-slate-700">
          We found {contacts.length} people matching <strong className="text-brand-navy">"{searchQuery}"</strong>. Please select the correct person:
        </p>

        <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
          {contacts.map((contact) => (
            <button
              key={contact.id}
              type="button"
              onClick={() => onSelectContact(contact)}
              className="w-full text-left p-4 rounded-2xl border-2 border-slate-200 hover:border-brand-violet hover:bg-brand-violet-bg/40 focus:outline-none focus:ring-2 focus:ring-brand-violet transition-all flex flex-col space-y-1 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-brand-navy">
                  {contact.name}
                </span>
                {contact.relationship && (
                  <span className="text-xs font-semibold px-2.5 py-1 bg-violet-100 text-brand-violet-dark rounded-full">
                    {contact.relationship}
                  </span>
                )}
              </div>

              <div className="text-sm text-slate-600 flex flex-wrap gap-x-4 gap-y-0.5">
                {contact.phoneNumber && <span>📞 {contact.phoneNumber}</span>}
                {contact.email && <span>✉️ {contact.email}</span>}
                {(contact as any).city && <span>📍 {(contact as any).city}</span>}
              </div>
            </button>
          ))}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-3 text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            Cancel / Try Another Name
          </button>
        </div>
      </div>
    </Modal>
  );
};
