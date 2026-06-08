import dotenv from 'dotenv';
import { MongoClient } from 'mongodb';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '..', '.env');

dotenv.config({ path: envPath });

const uri = process.env.MONGO_URI || 'mongodb://localhost:27017';
const dbName = process.env.MONGO_DB_NAME || 'northwind';

console.log('\n🔍 DIAGNÓSTICO DE CONEXIÓN A MONGODB\n');
console.log('📋 Configuración:');
console.log(`   URI: ${uri}`);
console.log(`   Base de datos: ${dbName}`);

async function testConnection() {
  const client = new MongoClient(uri);

  try {
    console.log('\n⏳ Conectando a MongoDB...');
    await client.connect();
    console.log('✅ Conexión exitosa a MongoDB');

    const db = client.db(dbName);
    console.log(`✅ Base de datos "${dbName}" accesible`);

    // Listar colecciones
    const collections = await db.listCollections().toArray();
    console.log(`\n📦 Colecciones encontradas (${collections.length}):`);
    
    if (collections.length === 0) {
      console.log('   ⚠️  No hay colecciones. Necesitas importar datos.');
    } else {
      for (const col of collections) {
        const count = await db.collection(col.name).countDocuments();
        console.log(`   • ${col.name} (${count} documentos)`);
      }
    }

    // Probar inserción y eliminación
    console.log('\n🧪 Prueba de CRUD:');
    const testCollection = db.collection('test_connection');
    
    // INSERT
    console.log('   Insertando documento de prueba...');
    const inserted = await testCollection.insertOne({ 
      test: true, 
      timestamp: new Date(),
      message: 'Documento de prueba de conexión'
    });
    console.log(`   ✅ Insertado con ID: ${inserted.insertedId}`);

    // READ
    console.log('   Buscando documento...');
    const doc = await testCollection.findOne({ _id: inserted.insertedId });
    if (doc) {
      console.log(`   ✅ Documento encontrado: ${JSON.stringify(doc)}`);
    } else {
      console.log('   ❌ Documento no encontrado');
    }

    // UPDATE
    console.log('   Actualizando documento...');
    const updated = await testCollection.updateOne(
      { _id: inserted.insertedId },
      { $set: { modified: true, updatedAt: new Date() } }
    );
    console.log(`   ✅ Actualizado: ${updated.modifiedCount} documentos`);

    // READ updated
    const updatedDoc = await testCollection.findOne({ _id: inserted.insertedId });
    console.log(`   ✅ Documento actualizado: ${JSON.stringify(updatedDoc)}`);

    // DELETE
    console.log('   Eliminando documento...');
    const deleted = await testCollection.deleteOne({ _id: inserted.insertedId });
    console.log(`   ✅ Eliminado: ${deleted.deletedCount} documentos`);

    // Limpiar colección de prueba si está vacía
    const count = await testCollection.countDocuments();
    if (count === 0) {
      await db.collection('test_connection').drop().catch(() => {});
    }

    console.log('\n✅ ¡TODAS LAS PRUEBAS PASARON! MongoDB está funcionando correctamente.\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.log('\n📌 Soluciones posibles:');
    
    if (error.message.includes('ECONNREFUSED') || error.message.includes('localhost')) {
      console.log('   1. Verifica que MongoDB está corriendo en tu máquina');
      console.log('   2. En Windows, abre MongoDB Compass o inicia el servicio de MongoDB');
      console.log('   3. Si usas MongoDB Atlas (nube), cambia MONGO_URI en .env a tu connection string');
      console.log('      Ejemplo: mongodb+srv://usuario:contraseña@cluster.mongodb.net/?retryWrites=true');
    } else if (error.message.includes('authentication failed')) {
      console.log('   1. Verifica las credenciales en MONGO_URI');
      console.log('   2. Comprueba que el usuario existe en MongoDB');
      console.log('   3. Verifica que la contraseña es correcta');
    } else if (error.message.includes('Unknown option')) {
      console.log('   1. El URI de MongoDB tiene un formato incorrecto');
      console.log('   2. Ejemplo correcto: mongodb://localhost:27017');
      console.log('   3. O: mongodb+srv://usuario:contraseña@cluster.mongodb.net/');
    }
    console.log('\n');
    process.exit(1);
  } finally {
    await client.close();
  }
}

testConnection();
