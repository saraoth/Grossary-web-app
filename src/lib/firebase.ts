import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, terminate, clearIndexedDbPersistence } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId || '(default)');
export const auth = getAuth(app);
export const storage = getStorage(app);

// Increase the timeout to handle slower connections or flaky uploads
// Setting to 30 minutes to be extremely resilient on weak connections
storage.maxUploadRetryTime = 1800000; 
storage.maxOperationRetryTime = 1800000;

// Connectivity Debugging
if (typeof window !== 'undefined') {
  console.log("Firebase Config Keys:", Object.keys(firebaseConfig));
  console.log("Firebase Project ID:", firebaseConfig.projectId);
  console.log("Firestore Database ID Used:", (firebaseConfig as any).firestoreDatabaseId || '(default)');
  
  // Clear any stale persistence that might cause assertion errors
  // after switching Firebase projects
  clearIndexedDbPersistence(db).catch(err => console.error("Persistence clear failed:", err));
}

// Initialize analytics conditionally
export const analytics = typeof window !== 'undefined' 
  ? isSupported().then(yes => yes ? getAnalytics(app) : null)
  : Promise.resolve(null);

