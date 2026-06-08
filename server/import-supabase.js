import fs from 'fs';
import path from 'path';
import { getSupabase } from './config/supabase.js';

// Importar datos desde JSON de PHPMyAdmin a Supabase
async function importDataToSupabase() {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      console.error('❌ Error: No se pudo inicializar Supabase');
      process.exit(1);
    }

    // Leer archivo JSON
    const jsonPath = path.resolve('./src/prueba.json');
    if (!fs.existsSync(jsonPath)) {
      console.error(`❌ No se encontró archivo: ${jsonPath}`);
      process.exit(1);
    }

    const rawData = fs.readFileSync(jsonPath, 'utf-8');
    const allRecords = JSON.parse(rawData);

    // Procesar tablas del JSON
    console.log('📥 Iniciando importación a Supabase...\n');
    
    for (const record of allRecords) {
      if (record.type === 'table' && record.data && record.data.length > 0) {
        const tableName = record.name;
        const rows = record.data;

        console.log(`📝 Procesando tabla: ${tableName}...`);

        // Primero, limpiar la tabla
        await supabase.from(tableName).delete().neq('id', -1);
        console.log(`   ✓ Tabla limpiada`);

        // Insertar datos
        const { error, count } = await supabase
          .from(tableName)
          .insert(rows, { count: 'exact' });

        if (error) {
          console.error(`   ❌ Error al insertar: ${error.message}`);
        } else {
          console.log(`   ✅ ${count} registros insertados`);
        }
      }
    }

    console.log('\n✅ Importación completada exitosamente');
  } catch (error) {
    console.error('❌ Error durante la importación:', error.message);
    process.exit(1);
  }
}

// Ejecutar
importDataToSupabase();
