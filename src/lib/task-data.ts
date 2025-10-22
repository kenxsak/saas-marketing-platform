
"use client";

import type { Task } from '@/types/task';
import { db } from './firebase';
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, where, orderBy, serverTimestamp, getDoc } from 'firebase/firestore';

// --- Task Functions (Firestore) ---

export async function getStoredTasks(companyId?: string): Promise<Task[]> {
  if (!db || !companyId) return [];
  try {
    const tasksCol = collection(db, 'tasks');
    // Query only by companyId to avoid needing a composite index.
    // Sorting will be done in the application code.
    const q = query(tasksCol, where('companyId', '==', companyId));
    const taskSnapshot = await getDocs(q);
    if (taskSnapshot.empty) {
        return [];
    }
    const tasks = taskSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
    // Sort the tasks by due date in ascending order after fetching them.
    return tasks.sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return [];
  }
}

export async function addStoredTask(taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt' >): Promise<Task> {
  if (!db) throw new Error("Firestore is not initialized.");
  
  let leadName: string | undefined = undefined;
  if (taskData.leadId) {
      const leadSnap = await getDoc(doc(db, 'leads', taskData.leadId));
      if(leadSnap.exists()) {
          leadName = leadSnap.data().name;
      }
  }

  const taskPayload = {
    ...taskData,
    leadName,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'tasks'), taskPayload);
  const docSnap = await getDoc(docRef);
  return { id: docSnap.id, ...docSnap.data() } as Task;
}

export async function updateStoredTask(updatedData: Partial<Task> & {id: string}): Promise<void> {
  if (!db) return;
  const { id, ...dataToUpdate } = updatedData;
  const taskRef = doc(db, 'tasks', id);
  
  let leadName: string | undefined = updatedData.leadName;
  if (updatedData.leadId && updatedData.leadId !== '_NONE_') {
      const leadSnap = await getDoc(doc(db, 'leads', updatedData.leadId));
      if(leadSnap.exists()) {
          leadName = leadSnap.data().name;
      }
  } else if (updatedData.leadId === '_NONE_') {
      leadName = undefined;
  }

  await updateDoc(taskRef, {
      ...dataToUpdate,
      leadName,
      updatedAt: serverTimestamp(),
  });
}

export async function deleteTask(taskId: string): Promise<void> {
  if (!db) return;
  await deleteDoc(doc(db, 'tasks', taskId));
}
