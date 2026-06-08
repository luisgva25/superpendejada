import express from 'express';
import { getMongo } from '../config/mongodb.js';

export function makeMongoRouter(collectionName, fields, primaryKey = ['id']) {
  const router = express.Router();

  // Obtener colección en cada request para asegurar que MongoDB está conectado
  const getCollection = () => {
    const db = getMongo();
    if (!db) {
      throw new Error('MongoDB no está inicializado. Verifica que está corriendo en ' + (process.env.MONGO_URI || 'mongodb://localhost:27017'));
    }
    return db.collection(collectionName);
  };

  router.get('/', async (req, res) => {
    try {
      const collection = getCollection();
      const docs = await collection.find({}).toArray();
      res.json(docs.map((doc) => ({ ...doc, id: doc._id ? String(doc._id) : undefined })));
    } catch (err) {
      console.error('MongoDB GET error', collectionName, err);
      res.status(500).json({ error: err.message });
    }
  });

  router.get('/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const collection = getCollection();
      const query = {};
      if (primaryKey.length === 1 && primaryKey[0] === '_id') {
        let objectId;
        try {
          const { ObjectId } = await import('mongodb');
          objectId = new ObjectId(id);
        } catch (e) {
          return res.status(400).json({ error: 'ID inválido para ObjectId' });
        }
        query['_id'] = objectId;
      } else if (primaryKey.length === 1) {
        query[primaryKey[0]] = isNaN(Number(id)) ? id : Number(id);
      } else {
        return res.status(400).json({ error: 'Use los datos en body para claves compuestas' });
      }

      const doc = await collection.findOne(query);
      if (!doc) return res.status(404).json({ error: 'Not found' });
      res.json({ ...doc, id: doc._id ? String(doc._id) : undefined });
    } catch (err) {
      console.error('MongoDB GET/:id error', collectionName, err);
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/', async (req, res) => {
    try {
      const collection = getCollection();
      const data = {};
      fields.forEach((f) => {
        if (req.body.hasOwnProperty(f)) {
          data[f] = req.body[f];
        }
      });
      const result = await collection.insertOne(data);
      res.status(201).json({ ...data, id: String(result.insertedId) });
    } catch (err) {
      console.error('MongoDB POST error', collectionName, err);
      res.status(500).json({ error: err.message });
    }
  });

  router.put('/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const collection = getCollection();
      const filter = {};
      if (primaryKey.length === 1 && primaryKey[0] === '_id') {
        const { ObjectId } = await import('mongodb');
        filter['_id'] = new ObjectId(id);
      } else if (primaryKey.length === 1) {
        filter[primaryKey[0]] = isNaN(Number(id)) ? id : Number(id);
      } else {
        return res.status(400).json({ error: 'Use body con clave compuesta para PUT' });
      }

      const updateDoc = {};
      fields.forEach((f) => {
        if (req.body.hasOwnProperty(f)) {
          updateDoc[f] = req.body[f];
        }
      });

      const result = await collection.updateOne(filter, { $set: updateDoc });
      if (result.matchedCount === 0) return res.status(404).json({ error: 'Not found' });

      const updated = await collection.findOne(filter);
      res.json({ ...updated, id: updated._id ? String(updated._id) : undefined });
    } catch (err) {
      console.error('MongoDB PUT error', collectionName, err);
      res.status(500).json({ error: err.message });
    }
  });

  router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const collection = getCollection();
      const filter = {};
      if (primaryKey.length === 1 && primaryKey[0] === '_id') {
        const { ObjectId } = await import('mongodb');
        filter['_id'] = new ObjectId(id);
      } else if (primaryKey.length === 1) {
        filter[primaryKey[0]] = isNaN(Number(id)) ? id : Number(id);
      } else {
        return res.status(400).json({ error: 'Use body con clave compuesta para DELETE' });
      }

      const result = await collection.deleteOne(filter);
      if (result.deletedCount === 0) return res.status(404).json({ error: 'Not found' });
      res.sendStatus(204);
    } catch (err) {
      console.error('MongoDB DELETE/:id error', collectionName, err);
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
