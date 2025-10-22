
"use client";

import type { WhatsAppList, WhatsAppContact } from '@/types/whatsapp';
import { db } from './firebase';
import { collection, doc, getDocs, setDoc, addDoc, writeBatch, query, where, deleteDoc, updateDoc, serverTimestamp, getDoc, orderBy } from 'firebase/firestore';


// --- Firestore Collection References ---
const listsCol = (companyId: string) => collection(db!, 'companies', companyId, 'whatsappLists');
const contactsCol = (companyId: string) => collection(db!, 'companies', companyId, 'whatsappContacts');


// --- WhatsApp List Functions (Firestore) ---
export async function getWhatsAppLists(companyId: string): Promise<WhatsAppList[]> {
    if (!db || !companyId) return [];
    const listsSnapshot = await getDocs(query(listsCol(companyId), orderBy('createdAt', 'desc')));
    
    // To get the contact count, we need to fetch all contacts and count them per list.
    const contactsSnapshot = await getDocs(contactsCol(companyId));
    const contacts = contactsSnapshot.docs.map(doc => doc.data() as WhatsAppContact);

    return listsSnapshot.docs.map(doc => {
        const listData = { ...doc.data(), id: doc.id } as WhatsAppList;
        return {
            ...listData,
            contactCount: contacts.filter(c => c.listId === listData.id).length
        };
    });
}

export async function addWhatsAppList(newListName: string, companyId: string): Promise<WhatsAppList | null> {
    if (!newListName.trim() || !companyId || !db) return null;
    const newListData: Omit<WhatsAppList, 'id'|'contactCount'> = {
        name: newListName.trim(),
        createdAt: serverTimestamp(),
        companyId: companyId,
    };
    const docRef = await addDoc(listsCol(companyId), newListData);
    return { ...newListData, id: docRef.id, createdAt: new Date().toISOString(), contactCount: 0 };
}


export async function deleteWhatsAppList(listId: string, companyId: string): Promise<void> {
    if (!db || !companyId) return;
    
    // Start a batch to delete the list and all its contacts
    const batch = writeBatch(db!);
    
    // Delete the list document
    const listRef = doc(db, 'companies', companyId, 'whatsappLists', listId);
    batch.delete(listRef);

    // Query for all contacts in that list
    const contactsQuery = query(contactsCol(companyId), where("listId", "==", listId));
    const contactsSnapshot = await getDocs(contactsQuery);
    
    // Delete each contact in the list
    contactsSnapshot.forEach(doc => {
        batch.delete(doc.ref);
    });

    await batch.commit();
}


// --- WhatsApp Contact Functions (Firestore) ---
export async function getWhatsAppContacts(listId: string, companyId: string): Promise<WhatsAppContact[]> {
  if (!db || !companyId || !listId) return [];
  const q = query(contactsCol(companyId), where("listId", "==", listId));
  const snapshot = await getDocs(q);
  if (snapshot.empty) return [];
  const contacts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WhatsAppContact));
  // Sort manually after fetching to avoid composite index requirement
  return contacts.sort((a, b) => a.name.localeCompare(b.name));
}


export async function addWhatsAppContact(listId: string, companyId: string, name: string, phoneNumber: string): Promise<WhatsAppContact | null> {
  if (!listId || !companyId || !name.trim() || !phoneNumber.trim() || !db) return null;
  
  const cleanedPhoneNumber = phoneNumber.replace(/\s+/g, ''); // Remove spaces
  
  const newContactData: Omit<WhatsAppContact, 'id'> = {
    listId,
    name: name.trim(),
    phoneNumber: cleanedPhoneNumber,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(contactsCol(companyId), newContactData);
  return { id: docRef.id, ...newContactData, createdAt: new Date().toISOString() };
}


export async function deleteWhatsAppContact(contactId: string, companyId: string): Promise<void> {
  if (!db || !companyId) return;
  const contactRef = doc(db, 'companies', companyId, 'whatsappContacts', contactId);
  await deleteDoc(contactRef);
}
