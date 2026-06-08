import fs from 'fs';
import path from 'path';

/**
 * Convierte el formato JSON de PHPMyAdmin a formato Firestore
 * Uso: node server/convert-phpmyadmin-json.js "C:\ruta\a\prueba.json"
 */

async function convertPHPMyAdminToFirestore() {
  const inputPath = process.argv[2];

  if (!inputPath) {
    console.log('❌ Uso: node server/convert-phpmyadmin-json.js "ruta/a/archivo.json"');
    console.log('\nEjemplo:');
    console.log('  node server/convert-phpmyadmin-json.js "C:\\Users\\FollaAbuelas 5000\\Desktop\\pendejada\\superpendejada\\src\\prueba.json"');
    process.exit(1);
  }

  if (!fs.existsSync(inputPath)) {
    console.error(`❌ Archivo no encontrado: ${inputPath}`);
    process.exit(1);
  }

  try {
    console.log('📖 Leyendo archivo JSON de PHPMyAdmin...');
    const content = fs.readFileSync(inputPath, 'utf8');
    const lines = content.split('\n').filter(line => line.trim());

    // Procesar cada línea del JSON de PHPMyAdmin
    const result = {};

    for (const line of lines) {
      try {
        const obj = JSON.parse(line);

        // Si es una tabla, extraer los datos
        if (obj.type === 'table') {
          const tableName = obj.name;
          const tableData = obj.data || [];

          console.log(`\n✅ Tabla encontrada: ${tableName}`);
          console.log(`   📊 Registros: ${tableData.length}`);

          // Convertir cada registro
          const convertedData = tableData.map(record => {
            const converted = {};
            for (const [key, value] of Object.entries(record)) {
              // Convertir tipos de datos
              if (key === 'id') {
                converted.id = parseInt(value);
              } else if (!isNaN(value) && value !== '') {
                // Si es número, convertir
                converted[key] = isNaN(parseFloat(value)) ? value : parseFloat(value);
              } else {
                converted[key] = value;
              }
            }
            return converted;
          });

          result[tableName] = convertedData;
        }
      } catch (e) {
        // Ignorar líneas que no sean JSON válido
      }
    }

    // Guardar el archivo convertido
    const outputPath = path.join(path.dirname(inputPath), 'firestore-data.json');
    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));

    console.log(`\n✅ Conversión completada`);
    console.log(`📄 Archivo guardado en: ${outputPath}`);
    console.log(`\n📋 Resumen de tablas convertidas:`);
    for (const [table, data] of Object.entries(result)) {
      console.log(`   • ${table}: ${data.length} registros`);
    }

    console.log('\n🚀 Próximo paso: importar a Firestore');
    console.log(`   node server/import-firebase.js "${outputPath}"`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error durante la conversión:', error.message);
    process.exit(1);
  }
}

convertPHPMyAdminToFirestore();
