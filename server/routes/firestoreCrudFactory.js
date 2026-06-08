import { getFirestore } from '../config/firebase.js';
import express from 'express';

/**
 * Genera un router Express para CRUD en Firestore
 * @param {string} collection - nombre de la colección
 * @param {string[]} fields - campos que se pueden modificar (excluyendo id)
 * @returns {import('express').Router}
 */
export function makeFirestoreRouter(collection, fields) {
  const router = express.Router();
  const db = getFirestore();

  if (!db) {
    console.error('❌ Firestore no está inicializado');
    return router;
  }

  // GET - Listar todos los documentos
  router.get('/', async (req, res) => {
    try {
      const snapshot = await db.collection(collection).get();
      const data = [];
      
      snapshot.forEach((doc) => {
        data.push({
          id: doc.id,
          ...doc.data(),
        });
      });

      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // GET - Obtener documento por ID
  router.get('/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const doc = await db.collection(collection).doc(id).get();

      if (!doc.exists) {
        return res.status(404).json({ error: 'Not found' });
      }

      res.json({
        id: doc.id,
        ...doc.data(),
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // POST - Crear nuevo documento
  router.post('/', async (req, res) => {
    try {
      const data = {};
      fields.forEach((f) => {
        if (req.body.hasOwnProperty(f)) {
          data[f] = req.body[f];
        }
      });

      const docRef = await db.collection(collection).add(data);

      res.status(201).json({
        id: docRef.id,
        ...data,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // PUT - Actualizar documento
  router.put('/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const data = {};
      fields.forEach((f) => {
        if (req.body.hasOwnProperty(f)) {
          data[f] = req.body[f];
        }
      });

      const docRef = db.collection(collection).doc(id);
      const docSnapshot = await docRef.get();

      if (!docSnapshot.exists) {
        return res.status(404).json({ error: 'Not found' });
      }

      await docRef.update(data);

      res.json({
        id,
        ...docSnapshot.data(),
        ...data,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE - Eliminar documento
  router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const docRef = db.collection(collection).doc(id);
      const docSnapshot = await docRef.get();

      if (!docSnapshot.exists) {
        return res.status(404).json({ error: 'Not found' });
      }

      await docRef.delete();
      res.status(204).send();
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
