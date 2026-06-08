import { initializeFirebase, getFirestore } from './config/firebase.js';
import fs from 'fs';
import path from 'path';

async function importDataToFirestore() {
  console.log('🚀 Iniciando importación de datos a Firestore...\n');

  // Inicializar Firebase
  await initializeFirebase();
  const db = getFirestore();

  if (!db) {
    console.error('❌ No se pudo conectar a Firestore');
    process.exit(1);
  }

  try {
    // Especifica aquí la ruta a tu archivo JSON
    // Ejemplo: C:\\Users\\FollaAbuelas 5000\\Downloads\\datos.json
    const jsonPath = process.argv[2];

    if (!jsonPath) {
      console.log('Uso: node server/import-firebase.js <ruta-del-archivo.json>');
      console.log('\nEjemplo:');
      console.log('  node server/import-firebase.js "C:\\\\Users\\\\FollaAbuelas 5000\\\\Downloads\\\\datos.json"');
      console.log('\nO si quieres importar múltiples tablas, debes tener archivos separados:');
      console.log('  - auditoria.json');
      console.log('  - logs.json');
      console.log('  - pedidos.json');
      console.log('  - ventas.json');
      console.log('  - clientes.json');
      console.log('  - reportes.json');
      console.log('  - usuarios.json');
      process.exit(1);
    }

    if (!fs.existsSync(jsonPath)) {
      console.error(`❌ Archivo no encontrado: ${jsonPath}`);
      process.exit(1);
    }

    // Leer el JSON
    const fileContent = fs.readFileSync(jsonPath, 'utf8');
    let data = JSON.parse(fileContent);

    // Si es un objeto con colecciones, importar cada una
    if (typeof data === 'object' && !Array.isArray(data)) {
      for (const [collectionName, documents] of Object.entries(data)) {
        if (Array.isArray(documents)) {
          await importCollection(db, collectionName, documents);
        }
      }
    }
    // Si es directamente un array, preguntar el nombre de la colección
    else if (Array.isArray(data)) {
      const collectionName = path.parse(jsonPath).name;
      await importCollection(db, collectionName, data);
    }

    console.log('\n✅ ¡Importación completada exitosamente!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error durante la importación:', error.message);
    process.exit(1);
  }
}

async function importCollection(db, collectionName, documents) {
  console.log(`📦 Importando colección: ${collectionName}`);
  console.log(`   Documentos a importar: ${documents.length}`);

  let imported = 0;
  let errors = 0;

  for (const doc of documents) {
    try {
      // Si el documento tiene un campo 'id', usarlo como ID del documento
      const docId = doc.id ? String(doc.id) : undefined;
      delete doc.id; // No guardar el campo 'id' en el documento

      if (docId) {
        await db.collection(collectionName).doc(docId).set(doc);
      } else {
        await db.collection(collectionName).add(doc);
      }
      imported++;
    } catch (err) {
      console.error(`   ❌ Error importando documento:`, err.message);
      errors++;
    }
  }

  console.log(`   ✅ Importados: ${imported}, ❌ Errores: ${errors}\n`);
}

importDataToFirestore();
