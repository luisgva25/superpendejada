import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const credentialsPath = path.join(__dirname, 'firebase-credentials.json');

let db = null;

export async function initializeFirebase() {
  try {
    if (!fs.existsSync(credentialsPath)) {
      console.error('❌ firebase-credentials.json no encontrado en', credentialsPath);
      console.error('Coloca tu archivo de credenciales de Firebase en: server/config/firebase-credentials.json');
      return null;
    }

    const serviceAccount = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
    
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });

    db = admin.firestore();
    console.log('✅ Firebase Firestore conectado correctamente');
    return db;
  } catch (error) {
    console.error('❌ Error al conectar Firebase:', error.message);
    return null;
  }
}

export function getFirestore() {
  return db;
}
