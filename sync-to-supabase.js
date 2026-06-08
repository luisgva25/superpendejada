import mysql from 'mysql2/promise';
import { createClient } from '@supabase/supabase-js';

async function syncTables() {
  // Conectar a MySQL
  const mysqlConn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'northwind'
  });

  // Conectar a Supabase
  const supabase = createClient(
    'https://fydjjgpdbnrkizildrqy.supabase.co',
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ5ZGpqZ3BkYm5ya2l6aWxkcnF5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzA5MTMyNSwiZXhwIjoyMDg4NjY3MzI1fQ.p-EKDVUja-vBBYdx5wpND9PPN2TeZ2JpzCmjNUuLwJg'
  );

  const tables = [
    'categories',
    'customercustomerdemo',
    'customerdemographics',
    'customers',
    'employees',
    'employeeterritories',
    'orderdetails',
    'orders',
    'products',
    'region',
    'shippers',
    'suppliers',
    'territories'
  ];

  for (const table of tables) {
    try {
      console.log(`Copiando tabla ${table}...`);

      // Obtener datos de MySQL
      const [rows] = await mysqlConn.execute(`SELECT * FROM ${table}`);

      if (rows.length > 0) {
        // Limpiar tabla en Supabase primero
        await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');

        // Insertar en Supabase
        const { error } = await supabase.from(table).insert(rows);
        if (error) {
          console.log(`Error en ${table}:`, error.message);
        } else {
          console.log(`✅ ${table}: ${rows.length} registros copiados`);
        }
      } else {
        console.log(`⚠️ ${table}: tabla vacía`);
      }
    } catch (err) {
      console.log(`Error procesando ${table}:`, err.message);
    }
  }

  await mysqlConn.end();
  console.log('Sincronización completada');
}

syncTables().catch(console.error);