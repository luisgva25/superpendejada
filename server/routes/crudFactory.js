import express from 'express';
import pool from '../db.js';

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
 * Generate an Express router implementing a basic CRUD for a given table.
 *
 * @param {string} table - the exact table name in the database
 * @param {string[]} fields - the non-id fields to include in insert/update
 * @param {string[]} primaryKey - the primary key fields for the table
 * @returns {import('express').Router}
 */
function makeRouter(table, fields, primaryKey = ['id']) {
  const router = express.Router();

  // list all
  router.get('/', async (req, res) => {
    try {
      const sql = 'SELECT * FROM `' + table + '`';
      const [rows] = await pool.query(sql);
      res.json(rows);
    } catch (err) {
      console.error('CRUD GET error', table, err);
      res.status(500).json({ error: err.message });
    }
  });

  // get by id
  router.get('/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const sql = 'SELECT * FROM `' + table + '` WHERE id = ?';
      const [rows] = await pool.query(sql, [id]);
      if (rows.length === 0) return res.status(404).json({ error: 'Not found' });
      res.json(rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // insert
  router.post('/', async (req, res) => {
    const values = fields.map((f) => req.body[f]);
    const pascalFields = fields.map((f) => toPascalCase(f));
    const placeholders = pascalFields.map(() => '?').join(',');
    const sql = 'INSERT INTO `' + table + '` (' + pascalFields.map(f => '`' + f + '`').join(',') + ') VALUES (' + placeholders + ')';
    console.log('INSERT SQL:', sql);
    console.log('INSERT VALUES:', values);
    console.log('INSERT BODY:', req.body);
    try {
      const [result] = await pool.query(sql, values);
      res.status(201).json({ id: result.insertId, ...req.body });
    } catch (err) {
      console.error('CRUD POST error', table, err.message);
      res.status(500).json({ error: err.message });
    }
  });

  // update
  router.put('/', async (req, res) => {
    const updates = fields.map((f) => req.body[f]);
    const pascalFields = fields.map((f) => toPascalCase(f));
    const assignments = pascalFields.map((f) => '`' + f + '` = ?').join(',');

    // Build WHERE clause using primary key fields
    const pascalPrimaryKey = primaryKey.map((pk) => toPascalCase(pk));
    const whereConditions = pascalPrimaryKey.map((pk) => '`' + pk + '` = ?').join(' AND ');
    const whereValues = primaryKey.map((pk) => req.body[pk]);

    const sql = 'UPDATE `' + table + '` SET ' + assignments + ' WHERE ' + whereConditions;
    try {
      const [result] = await pool.query(sql, [...updates, ...whereValues]);
      if (result.affectedRows === 0)
        return res.status(404).json({ error: 'Not found' });
      res.json({ ...req.body });
    } catch (err) {
      console.error('CRUD PUT error', table, err);
      res.status(500).json({ error: err.message });
    }
  });

  // delete by id (single primary key)
  router.delete('/:id', async (req, res) => {
    if (primaryKey.length !== 1) {
      return res.status(400).json({ error: 'Use DELETE with body for composite keys.' });
    }

    const keyValues = { [primaryKey[0]]: req.params.id };
    return deleteByKeys(keyValues, res);
  });

  // delete by body (single or composite key)
  router.delete('/', async (req, res) => {
    const keyValues = {};
    primaryKey.forEach((pk) => {
      if (req.body && req.body[pk] !== undefined) {
        keyValues[pk] = req.body[pk];
      }
    });
    return deleteByKeys(keyValues, res);
  });

  async function deleteByKeys(keyValues, res) {
    const missing = primaryKey.filter((pk) => keyValues[pk] === undefined);
    if (missing.length > 0) {
      return res.status(400).json({ error: 'Missing primary key value(s): ' + missing.join(', ') });
    }

    // Build WHERE clause using primary key fields
    const pascalPrimaryKey = primaryKey.map((pk) => toPascalCase(pk));
    const whereConditions = pascalPrimaryKey.map((pk) => '`' + pk + '` = ?').join(' AND ');
    const whereValues = primaryKey.map((pk) => keyValues[pk]);

    const sql = 'DELETE FROM `' + table + '` WHERE ' + whereConditions;
    console.log('DELETE REQUEST', table, 'keyValues', keyValues, 'query', sql, 'values', whereValues);
    console.log('DELETE SQL:', sql);
    console.log('DELETE VALUES:', whereValues);
    try {
      const [result] = await pool.query(sql, whereValues);
      if (result.affectedRows === 0)
        return res.status(404).json({ error: 'Not found' });
      return res.sendStatus(204);
    } catch (err) {
      console.error('CRUD DELETE error', table, err);
      if (err && err.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ error: 'No se puede eliminar porque existen registros relacionados. Elimine primero los registros hijos en las tablas dependientes.' });
      }
      return res.status(500).json({ error: err.message });
    }
  }

  return router;
}

export default makeRouter;
