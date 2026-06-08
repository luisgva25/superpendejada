import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pool from './db.js';
import makeRouter from './routes/crudFactory.js';
import { makeFirestoreRouter } from './routes/firestoreCrudFactory.js';
import { makeSupabaseRouter } from './routes/supabaseCrudFactory.js';
import { makeMongoRouter } from './routes/mongoCrudFactory.js';
import { initializeFirebase } from './config/firebase.js';
import { initializeSupabase } from './config/supabase.js';
import { initializeMongo } from './config/mongodb.js';

const app = express();
app.use(cors());
app.use(express.json());

// Configuración por tabla (case-insensitive - matches Northwind fields)
const TABLES = [
  { name: 'categories', fields: ['categoryid', 'categoryname', 'description', 'picture'], primaryKey: ['categoryid'] },
  { name: 'customercustomerdemo', fields: ['customerid', 'customertypeid'], primaryKey: ['customerid', 'customertypeid'] },
  { name: 'customerdemographics', fields: ['customertypeid', 'customerdesc'], primaryKey: ['customertypeid'] },
  { name: 'customers', fields: ['customerid', 'companyname', 'contactname', 'contacttitle', 'address', 'city', 'region', 'phone'], primaryKey: ['customerid'] },
  { name: 'employees', fields: ['employeeid', 'lastname', 'firstname', 'title', 'birthdate', 'reportsto'], primaryKey: ['employeeid'] },
  { name: 'employeeterritories', fields: ['employeeid', 'territoryid'], primaryKey: ['employeeid', 'territoryid'] },
  { name: 'orderdetails', fields: ['orderid', 'productid', 'unitprice', 'quantity', 'discount'], primaryKey: ['orderid', 'productid'] },
  { name: 'orders', fields: ['orderid', 'customerid', 'employeeid', 'orderdate', 'shippeddate'], primaryKey: ['orderid'] },
  { name: 'products', fields: ['productid', 'productname', 'quantityperunit', 'unitprice', 'unitsinstock'], primaryKey: ['productid'] },
  { name: 'region', fields: ['regionid', 'regiondescription'], primaryKey: ['regionid'] },
  { name: 'shippers', fields: ['shipperid', 'companyname', 'phone'], primaryKey: ['shipperid'] },
  { name: 'suppliers', fields: ['supplierid', 'companyname', 'contactname', 'contacttitle', 'city', 'phone'], primaryKey: ['supplierid'] },
  { name: 'territories', fields: ['territoryid', 'territorydescription', 'regionid'], primaryKey: ['territoryid'] },
];

// Función principal asíncrona
async function initializeServer() {
  console.log('📊 Inicializando bases de datos...\n');

  // 1. INICIALIZAR MYSQL (rutas originales)
  console.log('📊 MySQL:');
  TABLES.forEach(table => {
    app.use(`/api/${table.name}`, makeRouter(table.name, table.fields, table.primaryKey));
    console.log(`   ✅ /api/${table.name}`);
  });

  // 2. INICIALIZAR FIRESTORE (rutas separadas)
  console.log('\n🔥 Firestore:');
  await initializeFirebase();
  TABLES.forEach(table => {
    app.use(`/api-firestore/${table.name}`, makeFirestoreRouter(table.name, table.fields));
    console.log(`   ✅ /api-firestore/${table.name}`);
  });

  // 3. INICIALIZAR SUPABASE (rutas separadas)
  console.log('\n🐘 Supabase:');
  await initializeSupabase();
  TABLES.forEach(table => {
    app.use(`/api-supabase/${table.name}`, makeSupabaseRouter(table.name, table.fields, table.primaryKey));
    console.log(`   ✅ /api-supabase/${table.name}`);
  });

  // 4. INICIALIZAR MONGODB (rutas separadas)
  console.log('\n🍃 MongoDB:');
  await initializeMongo();
  TABLES.forEach(table => {
    app.use(`/api-mongo/${table.name}`, makeMongoRouter(table.name, table.fields, table.primaryKey));
    console.log(`   ✅ /api-mongo/${table.name}`);
  });

  // Debug: ruta para verificar que la conexión DB está activa y las tablas existen
  app.get('/api/debug/tables', async (req, res) => {
    try {
      const [rows] = await pool.query('SHOW TABLES');
      return res.json(rows);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  });

  // Debug: ruta para ver estructura de una tabla
  app.get('/api/debug/columns/:table', async (req, res) => {
    try {
      const table = req.params.table;
      if (!table.match(/^[a-zA-Z0-9_]+$/)) {
        return res.status(400).json({ error: 'Invalid table name' });
      }
      const [cols] = await pool.query(`SHOW COLUMNS FROM \`${table}\``);
      return res.json(cols);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  });

  const port = process.env.PORT || 3001;
  app.listen(port, () => {
    console.log(`\n🚀 Servidor escuchando en puerto ${port}`);
    console.log(`✅ MySQL, Firestore y Supabase activos simultáneamente`);
  });
}

// Ejecutar la función
initializeServer().catch(err => {
  console.error('❌ Error al inicializar servidor:', err);
  process.exit(1);
});
