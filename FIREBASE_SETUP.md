# 🚀 Guía: Conectar Firebase Firestore + MySQL

Este proyecto ahora soporta **dos bases de datos**: MySQL y Firebase Firestore. Puedes cambiar entre ellas fácilmente usando la variable de entorno `DATABASE_TYPE`.

---

## 📋 Requisitos Previos

1. **Credenciales de Firebase**: Archivo JSON con los datos de tu proyecto Firebase
2. **Archivo JSON con tus datos**: Tu archivo de datos en MySQL
3. **Node.js** instalado (que ya tienes)

---

## ⚙️ Paso 1: Configurar Firebase

### 1.1 Obtener las credenciales de Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu proyecto (o crea uno nuevo)
3. Ve a **Configuración del Proyecto** (esquina superior derecha)
4. Selecciona la pestaña **Cuentas de Servicio**
5. Haz clic en **"Generar nueva clave privada"**
6. Se descargará un archivo JSON (ej: `proyecto-firebase-xxxxx.json`)

### 1.2 Colocar el archivo de credenciales

1. Copia el archivo JSON descargado
2. Colócalo en: `server/config/firebase-credentials.json`

**IMPORTANTE**: No compartas este archivo. Ya está en `.gitignore` para protegerte.

---

## 📦 Paso 2: Importar tus datos a Firestore

### 2.1 Preparar tu archivo JSON

Tu archivo JSON debe tener una de estas estructuras:

**Opción A: Un solo array**
```json
[
  { "id": 1, "usuario_id": 1, "cambio": "modificó", "fecha": "2024-01-01" },
  { "id": 2, "usuario_id": 2, "cambio": "creó", "fecha": "2024-01-02" }
]
```

**Opción B: Múltiples colecciones (recomendado)**
```json
{
  "auditoria": [
    { "id": 1, "usuario_id": 1, "cambio": "modificó", "fecha": "2024-01-01" }
  ],
  "logs": [
    { "id": 1, "mensaje": "Usuario conectado", "fecha": "2024-01-01" }
  ],
  "pedidos": [
    { "id": 1, "producto_id": 1, "cantidad": 5, "fecha": "2024-01-01" }
  ]
}
```

### 2.2 Ejecutar la importación

**Para un array simple (especificar tabla):**
```bash
node server/import-firebase.js "C:\Users\FollaAbuelas 5000\Downloads\auditoria.json"
```

**Para múltiples tablas en un archivo:**
```bash
node server/import-firebase.js "C:\Users\FollaAbuelas 5000\Downloads\datos.json"
```

**Ejemplo:**
```bash
cd "c:\Users\FollaAbuelas 5000\Desktop\pendejada\superpendejada"
node server/import-firebase.js "C:\Users\FollaAbuelas 5000\Downloads\datos.json"
```

Verás algo como:
```
🚀 Iniciando importación de datos a Firestore...
✅ Firebase Firestore conectado correctamente
📦 Importando colección: auditoria
   Documentos a importar: 150
   ✅ Importados: 150, ❌ Errores: 0
📦 Importando colección: logs
   Documentos a importar: 200
   ✅ Importados: 200, ❌ Errores: 0
...
✅ ¡Importación completada exitosamente!
```

---

## 🔄 Paso 3: Cambiar entre bases de datos

### Opción A: Usar MySQL (por defecto)

**En `.env`:**
```
DATABASE_TYPE=mysql
```

Luego inicia el servidor:
```bash
npm run dev
```

### Opción B: Usar Firestore

**En `.env`:**
```
DATABASE_TYPE=firestore
```

Luego inicia el servidor:
```bash
npm run dev
```

Verás en la consola:
```
🔥 Inicializando Firestore...
✅ Firebase Firestore conectado correctamente
   ✅ Ruta /api/auditoria usando Firestore
   ✅ Ruta /api/logs usando Firestore
   ...
🚀 Servidor escuchando en puerto 3001
📦 Base de datos activa: FIRESTORE
```

---

## ✅ Verificar que funciona

1. **Abre el navegador** con tu aplicación (http://localhost:5173)
2. **Selecciona una tabla** en el desplegable
3. **Verifica que los datos se cargan** desde tu base de datos actual
4. **Prueba CRUD**: crear, editar, eliminar registros

---

## 🐛 Solucionar problemas

### "firebase-credentials.json no encontrado"
- ✅ Coloca tu archivo en `server/config/firebase-credentials.json`

### "Connection string error" (MySQLcon errores)
- ✅ Verifica que MySQL está corriendo
- ✅ Revisa los datos en `.env`: `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`

### "Error: PERMISSION_DENIED" (Firestore con errores)
- ✅ Revisa las reglas de seguridad en Firestore Console
- ✅ Asegúrate de que tu clave de servicio tiene permisos

### Los datos no se copian correctamente
- ✅ Revisa que tu JSON tenga el formato correcto
- ✅ Verifica que los campos coincidan con `TABLES` en `server/index.js`

---

## 📊 Comparar MySQL y Firestore

| Feature | MySQL | Firestore |
|---------|-------|-----------|
| **Costo** | Servidor + BD | Pago por uso (más barato si poco uso) |
| **Escala** | Necesita configuración | Escalable automáticamente |
| **Latencia** | Depende de servidor | Muy rápido (servidores Google) |
| **Sincronización** | Manual/aplicación | Tiempo real (firebase-db en frontend) |
| **Backup** | Manual | Automático |

---

## 🎯 Próximos pasos (opcional)

1. **Sincronizar ambas bases de datos**: Hacer que cambios en MySQL se repliquen a Firestore
2. **Usar Firestore desde el frontend**: Cambiar `fetch()` por `firebase-app` en React
3. **Agregar autenticación**: Firebase Auth + MySQL usuarios

¿Necesitas ayuda con alguno de estos pasos?
