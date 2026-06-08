import { getSupabase } from '../config/supabase.js';
import express from 'express';

/**
 * Convert field name from lowercase to PascalCase (Northwind style)
 * @param {string} field - lowercase field name
 * @returns {string} PascalCase field name
 */
function toPascalCase(field) {
  if (field === 'customerid') return 'CustomerID';
  if (field === 'customertypeid') return 'CustomerTypeID';
  if (field === 'categoryid') return 'CategoryID';
  if (field === 'categoryname') return 'CategoryName';
  if (field === 'companyname') return 'CompanyName';
  if (field === 'contactname') return 'ContactName';
  if (field === 'contacttitle') return 'ContactTitle';
  if (field === 'customerdesc') return 'CustomerDesc';
  if (field === 'employeeid') return 'EmployeeID';
  if (field === 'lastname') return 'LastName';
  if (field === 'firstname') return 'FirstName';
  if (field === 'birthdate') return 'BirthDate';
  if (field === 'reportsto') return 'ReportsTo';
  if (field === 'territoryid') return 'TerritoryID';
  if (field === 'orderid') return 'OrderID';
  if (field === 'productid') return 'ProductID';
  if (field === 'unitprice') return 'UnitPrice';
  if (field === 'quantity') return 'Quantity';
  if (field === 'discount') return 'Discount';
  if (field === 'shippeddate') return 'ShippedDate';
  if (field === 'orderdate') return 'OrderDate';
  if (field === 'productname') return 'ProductName';
  if (field === 'quantityperunit') return 'QuantityPerUnit';
  if (field === 'unitsinstock') return 'UnitsInStock';
  if (field === 'regionid') return 'RegionID';
  if (field === 'regiondescription') return 'RegionDescription';
  if (field === 'territorydescription') return 'TerritoryDescription';
  if (field === 'shipperid') return 'ShipperID';
  if (field === 'supplierid') return 'SupplierID';
  if (field === 'phone') return 'Phone';
  if (field === 'fax') return 'Fax';
  if (field === 'address') return 'Address';
  if (field === 'city') return 'City';
  if (field === 'region') return 'Region';
  if (field === 'postalcode') return 'PostalCode';
  if (field === 'country') return 'Country';
  if (field === 'title') return 'Title';
  if (field === 'description') return 'Description';
  if (field === 'picture') return 'Picture';
  // Default: capitalize first letter
  return field.charAt(0).toUpperCase() + field.slice(1);
}

/**
 * Genera un router Express para CRUD en Supabase
 * @param {string} table - nombre de la tabla
 * @param {string[]} fields - campos que se pueden modificar (excluyendo id)
 * @param {string[]} primaryKey - campos de clave primaria
 * @returns {import('express').Router}
 */
export function makeSupabaseRouter(table, fields, primaryKey = ['id']) {
  const router = express.Router();
  const supabase = getSupabase();

  if (!supabase) {
    console.error('❌ Supabase no está inicializado');
    return router;
  }

  // GET - Listar todos los registros
  router.get('/', async (req, res) => {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*');

      if (error) throw error;
      res.json(data || []);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // GET - Obtener registro por ID
  router.get('/:id', async (req, res) => {
    const { id } = req.params;
    try {
      // Para claves primarias simples, usar el primer campo de la clave primaria
      const primaryField = toPascalCase(primaryKey[0]);

      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq(primaryField, id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ error: 'Not found' });
        }
        throw error;
      }
      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // POST - Crear nuevo registro
  router.post('/', async (req, res) => {
    try {
      const data = {};
      fields.forEach((f) => {
        if (req.body.hasOwnProperty(f)) {
          data[toPascalCase(f)] = req.body[f];
        }
      });

      const { data: newData, error } = await supabase
        .from(table)
        .insert([data])
        .select();

      if (error) throw error;

      res.status(201).json(newData[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  // PUT - Actualizar registro
  router.put('/', async (req, res) => {
    try {
      const data = {};
      fields.forEach((f) => {
        if (req.body.hasOwnProperty(f)) {
          data[toPascalCase(f)] = req.body[f];
        }
      });

      // Build the query with primary key conditions
      let query = supabase.from(table).update(data);

      // Add WHERE conditions for all primary key fields
      primaryKey.forEach((pk) => {
        const pascalPk = toPascalCase(pk);
        query = query.eq(pascalPk, req.body[pk]);
      });

      const { data: updatedData, error } = await query.select();

      if (error) throw error;

      if (!updatedData || updatedData.length === 0) {
        return res.status(404).json({ error: 'Not found' });
      }

      res.json(updatedData[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: err.message });
    }
  });

  async function deleteByKeys(req, res) {
    try {
      const keyValues = {};

      if (primaryKey.length === 1 && req.params.id !== undefined) {
        keyValues[primaryKey[0]] = req.params.id;
      } else {
        primaryKey.forEach((pk) => {
          if (req.body && req.body[pk] !== undefined) {
            keyValues[pk] = req.body[pk];
          }
        });
      }

      const missing = primaryKey.filter((pk) => keyValues[pk] === undefined);
      if (missing.length > 0) {
        return res.status(400).json({ error: 'Missing primary key value(s): ' + missing.join(', ') });
      }

      // Build the query with primary key conditions
      let query = supabase.from(table).delete();

      primaryKey.forEach((pk) => {
        const pascalPk = toPascalCase(pk);
        query = query.eq(pascalPk, keyValues[pk]);
      });

      const { error } = await query;

      if (error) throw error;

      return res.status(204).send();
    } catch (err) {
      console.error(err);
      return res.status(500).json({ error: err.message });
    }
  }

  // DELETE - Eliminar registro por clave en URL (un solo PK) o en body (compuesto)
  router.delete('/:id', deleteByKeys);
  router.delete('/', deleteByKeys);

  return router;
}
