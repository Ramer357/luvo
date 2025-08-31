// src/utils/contactsHelper.ts
import * as Contacts from 'expo-contacts';
import { supabase } from '@/lib/supabase';

export interface AppContact {
  id: string;
  name: string;
  phoneNumber?: string;
  email?: string;
  profileId?: string;
  username?: string;
  avatarUrl?: string;
  isOnApp: boolean;
}

export class ContactsHelper {
  static async requestPermission(): Promise<boolean> {
    const { status } = await Contacts.requestPermissionsAsync();
    return status === 'granted';
  }

  static async getDeviceContacts(): Promise<Contacts.Contact[]> {
    try {
      const { data } = await Contacts.getContactsAsync({
        fields: [
          Contacts.Fields.Name,
          Contacts.Fields.PhoneNumbers,
          Contacts.Fields.Emails,
        ],
      });
      return data;
    } catch (error) {
      console.error('Error getting contacts:', error);
      return [];
    }
  }

  static normalizePhoneNumber(phoneNumber: string): string {
    // Remove all non-digit characters except +
    let cleaned = phoneNumber.replace(/[^\d+]/g, '');
    
    // Remove + from the middle if it exists (keep only the first one)
    if (cleaned.startsWith('+')) {
      cleaned = '+' + cleaned.substring(1).replace(/\+/g, '');
    }
    
    // Remove all non-digit characters except the leading +
    const digitsOnly = cleaned.replace(/[^\d]/g, '');
    
    // If it's a US number without country code (10 digits), add +1
    if (digitsOnly.length === 10) {
      return `+1${digitsOnly}`;
    }
    
    // If it has country code but no +, add it
    if (digitsOnly.length > 10 && !cleaned.startsWith('+')) {
      return `+${digitsOnly}`;
    }
    
    // If it already starts with +, just return the normalized version
    if (cleaned.startsWith('+')) {
      return '+' + digitsOnly;
    }
    
    return `+${digitsOnly}`;
  }

  static async findContactsOnApp(deviceContacts: Contacts.Contact[]): Promise<AppContact[]> {
    try {
      // Extract and normalize all phone numbers and emails from contacts
      const phoneNumbers: string[] = [];
      const emails: string[] = [];
      
      deviceContacts.forEach(contact => {
        if (contact.phoneNumbers) {
          contact.phoneNumbers.forEach(phone => {
            if (phone.number) {
              try {
                const normalized = this.normalizePhoneNumber(phone.number);
                if (normalized.length > 5) { // Basic validation
                  phoneNumbers.push(normalized);
                }
              } catch (error) {
                console.log('Error normalizing phone:', phone.number, error);
              }
            }
          });
        }
        
        if (contact.emails) {
          contact.emails.forEach(email => {
            if (email.email && email.email.includes('@')) {
              emails.push(email.email.toLowerCase().trim());
            }
          });
        }
      });

      // Remove duplicates
      const uniquePhones = [...new Set(phoneNumbers)];
      const uniqueEmails = [...new Set(emails)];

      // Split the query to avoid URL length limits
      const batchSize = 50;
      let allAppUsers: any[] = [];

      // Query in batches for phone numbers
      for (let i = 0; i < uniquePhones.length; i += batchSize) {
        const batch = uniquePhones.slice(i, i + batchSize);
        try {
          const { data: phoneUsers, error: phoneError } = await supabase
            .from('profiles')
            .select('id, username, display_name, avatar_url, phone_number, email')
            .in('phone_number', batch);

          if (phoneError) {
            console.error('Error querying phone numbers:', phoneError);
          } else if (phoneUsers) {
            allAppUsers.push(...phoneUsers);
          }
        } catch (error) {
          console.error('Error in phone batch query:', error);
        }
      }

      // Query in batches for emails
      for (let i = 0; i < uniqueEmails.length; i += batchSize) {
        const batch = uniqueEmails.slice(i, i + batchSize);
        try {
          const { data: emailUsers, error: emailError } = await supabase
            .from('profiles')
            .select('id, username, display_name, avatar_url, phone_number, email')
            .in('email', batch);

          if (emailError) {
            console.error('Error querying emails:', emailError);
          } else if (emailUsers) {
            allAppUsers.push(...emailUsers);
          }
        } catch (error) {
          console.error('Error in email batch query:', error);
        }
      }

      // Remove duplicates from app users
      const uniqueAppUsers = allAppUsers.filter((user, index, self) => 
        index === self.findIndex(u => u.id === user.id)
      );

      console.log('Found app users:', uniqueAppUsers.length);

      // Match contacts with app users
      const matchedContacts: AppContact[] = [];

      deviceContacts.forEach(contact => {
        const contactPhones = contact.phoneNumbers?.map(p => {
          try {
            return this.normalizePhoneNumber(p.number || '');
          } catch {
            return '';
          }
        }).filter(phone => phone.length > 5) || [];
        
        const contactEmails = contact.emails?.map(e => 
          e.email?.toLowerCase().trim() || ''
        ).filter(email => email.includes('@')) || [];

        // Check if this contact matches any app user
        const matchedUser = uniqueAppUsers.find(user => {
          const userPhone = user.phone_number ? this.normalizePhoneNumber(user.phone_number) : null;
          const userEmail = user.email?.toLowerCase().trim();
          
          return (userPhone && contactPhones.includes(userPhone)) ||
                 (userEmail && contactEmails.includes(userEmail));
        });

        if (matchedUser) {
          // Check if already added (avoid duplicates)
          const alreadyAdded = matchedContacts.some(mc => mc.profileId === matchedUser.id);
          
          if (!alreadyAdded) {
            matchedContacts.push({
              id: contact.id || Math.random().toString(),
              name: contact.name || matchedUser.display_name || 'Unknown',
              phoneNumber: contactPhones[0],
              email: contactEmails[0],
              profileId: matchedUser.id,
              username: matchedUser.username,
              avatarUrl: matchedUser.avatar_url,
              isOnApp: true,
            });
          }
        }
      });

      console.log('Matched contacts:', matchedContacts.length);
      return matchedContacts;
      
    } catch (error) {
      console.error('Error finding contacts on app:', error);
      return [];
    }
  }
}