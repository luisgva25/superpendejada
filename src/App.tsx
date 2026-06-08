import { useEffect, useState, useRef, type FormEvent } from 'react';
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Container,
  Paper,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Box,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  AppBar,
  Toolbar,
} from '@mui/material';
import { Edit, Delete, Add, GetApp } from '@mui/icons-material';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import './App.css';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

// configuration for each table in the database (case-insensitive - matches Northwind fields)
const TABLES = [
  { name: 'categories', label: 'Categorías', fields: ['categoryid', 'categoryname', 'description', 'picture'], primaryKey: ['categoryid'] },
  { name: 'customercustomerdemo', label: 'Cliente-Demográficos', fields: ['customerid', 'customertypeid'], primaryKey: ['customerid', 'customertypeid'] },
  { name: 'customerdemographics', label: 'Demográficos de Clientes', fields: ['customertypeid', 'customerdesc'], primaryKey: ['customertypeid'] },
  { name: 'customers', label: 'Clientes', fields: ['customerid', 'companyname', 'contactname', 'contacttitle', 'address', 'city', 'region', 'phone'], primaryKey: ['customerid'] },
  { name: 'employees', label: 'Empleados', fields: ['employeeid', 'lastname', 'firstname', 'title', 'birthdate', 'reportsto'], primaryKey: ['employeeid'] },
  { name: 'employeeterritories', label: 'Empleado-Territorios', fields: ['employeeid', 'territoryid'], primaryKey: ['employeeid', 'territoryid'] },
  { name: 'orderdetails', label: 'Detalles de Pedidos', fields: ['orderid', 'productid', 'unitprice', 'quantity', 'discount'], primaryKey: ['orderid', 'productid'] },
  { name: 'orders', label: 'Pedidos', fields: ['orderid', 'customerid', 'employeeid', 'orderdate', 'shippeddate'], primaryKey: ['orderid'] },
  { name: 'products', label: 'Productos', fields: ['productid', 'productname', 'quantityperunit', 'unitprice', 'unitsinstock'], primaryKey: ['productid'] },
  { name: 'region', label: 'Regiones', fields: ['regionid', 'regiondescription'], primaryKey: ['regionid'] },
  { name: 'shippers', label: 'Transportistas', fields: ['shipperid', 'companyname', 'phone'], primaryKey: ['shipperid'] },
  { name: 'suppliers', label: 'Proveedores', fields: ['supplierid', 'companyname', 'contactname', 'contacttitle', 'city', 'phone'], primaryKey: ['supplierid'] },
  { name: 'territories', label: 'Territorios', fields: ['territoryid', 'territorydescription', 'regionid'], primaryKey: ['territoryid'] },
];

type Row = Record<string, any> & { id?: number };

function normalizeRow(row: Record<string, any>, fields: string[]) {
  const normalized: Record<string, any> = { ...row };
  const keys = Object.keys(row);

  const findKey = (target: string) =>
    keys.find((k) => k.toLowerCase() === target.toLowerCase());

  // Normalize id (id, ID, CategoryID, etc.)
  if (!('id' in normalized)) {
    const maybeIdKey = keys.find((k) => k.toLowerCase() === 'id' || k.toLowerCase().endsWith('id'));
    if (maybeIdKey) normalized.id = row[maybeIdKey];
  }

  // Normalize fields by mapping case-insensitive names
  fields.forEach((f) => {
    const key = findKey(f);
    if (key) normalized[f] = row[key];
  });

  return normalized as Row;
}

function getRowKey(row: Row, table: { primaryKey: string[] }) {
  if (table.primaryKey.length === 1) {
    const key = table.primaryKey[0];
    const value = row[key] ?? row.id;
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return String(value);
    }
  }

  return table.primaryKey.map((key) => String(row[key] ?? '')).join('|') || JSON.stringify(row);
}

function getApiPrefix(databaseType: 'mysql' | 'firestore' | 'supabase' | 'mongo') {
  if (databaseType === 'mysql') return '/api';
  if (databaseType === 'firestore') return '/api-firestore';
  if (databaseType === 'supabase') return '/api-supabase';
  if (databaseType === 'mongo') return '/api-mongo';
  return '/api';
}

function App() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const current = TABLES[currentIdx];

  const [databaseType, setDatabaseType] = useState<'mysql' | 'firestore' | 'supabase' | 'mongo'>('mysql');
  const [rows, setRows] = useState<Row[]>([]);
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [editingKey, setEditingKey] = useState<Record<string, any> | null>(null);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterId, setFilterId] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const tableRef = useRef<HTMLTableElement>(null);

  async function fetchRows(tableIndex: number, filterIdValue: string) {
    setRows([]);
    try {
      const table = TABLES[tableIndex];
      const apiPrefix = getApiPrefix(databaseType);
      const res = await fetch(`http://localhost:3001${apiPrefix}/${table.name}`);
      if (!res.ok) throw new Error('Fetch failed');
      let data: Row[] = await res.json();
      const fieldsToNormalize = current.fields;
      data = data.map((r) => normalizeRow(r, fieldsToNormalize));
      if (filterIdValue.trim()) {
        data = data.filter((r) => String(r.id) === filterIdValue.trim());
      }
      setRows(data);
    } catch (e: any) {
      setError(e.message);
    }
  }

  useEffect(() => {
    fetchRows(currentIdx, '');
    setFilterId('');
    resetForm();
  }, [currentIdx, databaseType]);

  const resetForm = () => {
    const blank: Record<string, any> = {};
    current.fields.forEach((f) => (blank[f] = ''));
    setFormValues(blank);
    setEditingKey(null);
    setEditingDocId(null);
    setError(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const apiPrefix = databaseType === 'mysql' ? '/api' : databaseType === 'firestore' ? '/api-firestore' : databaseType === 'supabase' ? '/api-supabase' : '/api-mongo';
      const method = editingKey ? 'PUT' : 'POST';

      // solo enviar campos definidos de la tabla
      const bodyData: Record<string, any> = {};
      current.fields.forEach((f) => {
        if (formValues[f] !== undefined) {
          bodyData[f] = formValues[f];
        }
      });

      // For updates, include primary key values
      if (editingKey) {
        Object.assign(bodyData, editingKey);
      }

      let url = `http://localhost:3001${apiPrefix}/${current.name}`;
      if (editingKey) {
        if (databaseType === 'firestore' || databaseType === 'mongo') {
          if (!editingDocId) throw new Error('Documento de edición no encontrado.');
          url = `http://localhost:3001${apiPrefix}/${current.name}/${encodeURIComponent(editingDocId)}`;
        } else {
          url = `http://localhost:3001${apiPrefix}/${current.name}`;
        }
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`${editingKey ? 'Update' : 'Create'} failed (${res.status}): ${text}`);
      }
      await fetchRows(currentIdx, filterId);
      resetForm();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleEdit = (row: Row) => {
    const vals: Record<string, any> = {};
    current.fields.forEach((f) => {
      vals[f] = row[f];
    });
    setFormValues(vals);

    // Store primary key values for update/delete operations
    const keyValues: Record<string, any> = {};
    current.primaryKey.forEach((pk) => {
      keyValues[pk] = row[pk];
    });
    setEditingKey(keyValues);
    setEditingDocId(row.id !== undefined && row.id !== null ? String(row.id) : null);
    setError(null);
    setShowForm(true);
  };

const handleDelete = async (row: Row) => {
    if (!window.confirm('¿Seguro?')) return;
    try {
      const apiPrefix = databaseType === 'mysql' ? '/api' : databaseType === 'firestore' ? '/api-firestore' : databaseType === 'supabase' ? '/api-supabase' : '/api-mongo';

      // Build primary key values for deletion
      const keyValues: Record<string, any> = {};
      current.primaryKey.forEach((pk) => {
        keyValues[pk] = row[pk];
      });

      // Choose delete URL by DB adapter
      let url = `http://localhost:3001${apiPrefix}/${current.name}`;
      const fetchOptions: RequestInit = {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      };

      if (databaseType === 'firestore') {
        if (!row.id) {
          throw new Error('No se encontró el ID de Firestore para eliminar.');
        }
        url += `/${encodeURIComponent(row.id)}`;
      } else if (databaseType === 'mongo') {
        if (current.primaryKey.length === 1 && current.primaryKey[0] === '_id') {
          url += `/${encodeURIComponent(keyValues[current.primaryKey[0]])}`;
        } else if (row.id) {
          url += `/${encodeURIComponent(row.id)}`;
        } else if (current.primaryKey.length === 1) {
          url += `/${encodeURIComponent(keyValues[current.primaryKey[0]])}`;
        } else {
          fetchOptions.body = JSON.stringify(keyValues);
        }
      } else if (current.primaryKey.length === 1) {
        url += `/${encodeURIComponent(keyValues[current.primaryKey[0]])}`;
      } else {
        fetchOptions.body = JSON.stringify(keyValues);
      }

      const res = await fetch(url, fetchOptions);

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Delete failed (${res.status}): ${text || res.statusText}`);
      }

      await fetchRows(currentIdx, filterId);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleGeneratePDF = async () => {
    try {
      if (!tableRef.current) return;

      // Capturar la tabla como imagen
      const canvas = await html2canvas(tableRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });

      const imgData = canvas.toDataURL('image/png');
      const imgWidth = 210; // ancho A4 en mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      // Crear un nuevo PDF
      const pdf = new jsPDF('p', 'mm', 'a4');
      let yOffset = 15;

      // Agregar título
      pdf.setFontSize(16);
      pdf.text(`Reporte: ${current.label}`, 15, yOffset);

      // Agregar fecha
      pdf.setFontSize(10);
      pdf.setTextColor(100);
      const now = new Date().toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      pdf.text(`Fecha: ${now}`, 15, yOffset + 8);
      pdf.setTextColor(0);

      yOffset += 20;

      // Agregar la tabla como imagen
      const pageHeight = pdf.internal.pageSize.getHeight();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const maxImgWidth = pageWidth - 30;
      const scaledImgHeight = (imgHeight * maxImgWidth) / imgWidth;

      if (yOffset + scaledImgHeight > pageHeight - 10) {
        pdf.addPage();
        yOffset = 15;
      }

      pdf.addImage(imgData, 'PNG', 15, yOffset, maxImgWidth, scaledImgHeight);

      // Descargar el PDF
      pdf.save(`${current.name}_${new Date().getTime()}.pdf`);
      setError(null);
    } catch (e: any) {
      setError(`Error al generar PDF: ${e.message}`);
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Gestión de Base de Datos CRUD
          </Typography>
        </Toolbar>
      </AppBar>
      <Box sx={{ minHeight: '100vh', background: '#f5f7fa', py: 3, px: 2, width: '100vw' }}>
        <Container maxWidth={false} disableGutters sx={{ width: '100%', px: { xs: 2, sm: 3, md: 4 }, mx: 'auto' }}>
          <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
            <Paper elevation={3} sx={{ p: 3, width: '100%', maxWidth: 1500, minHeight: 'calc(100vh - 130px)' }}>
              <Typography variant="h4" gutterBottom>
                {current.label}
              </Typography>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
              <FormControl sx={{ minWidth: 140, flex: '1 1 220px' }}>
                <InputLabel>Base de Datos</InputLabel>
                <Select
                  value={databaseType}
                  label="Base de Datos"
                  onChange={(e) => setDatabaseType(e.target.value as 'mysql' | 'firestore' | 'supabase' | 'mongo')}
                >
                  <MenuItem value="mysql">MySQL</MenuItem>
                  <MenuItem value="firestore">Firestore</MenuItem>
                  <MenuItem value="supabase">Supabase</MenuItem>
                  <MenuItem value="mongo">MongoDB</MenuItem>
                </Select>
              </FormControl>
              <FormControl sx={{ minWidth: 140, flex: '1 1 220px' }}>
                <InputLabel>Tabla</InputLabel>
                <Select
                  value={currentIdx}
                  label="Tabla"
                  onChange={(e) => setCurrentIdx(Number(e.target.value))}
                >
                  {TABLES.map((t, i) => (
                    <MenuItem key={t.name} value={i}>
                      {t.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Filtrar por ID"
                variant="outlined"
                value={filterId}
                onChange={(e) => {
                  setFilterId(e.target.value);
                  fetchRows(currentIdx, e.target.value);
                }}
                placeholder="Vacío = mostrar todos"
                sx={{ flex: '2 1 280px' }}
              />
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => {
                  resetForm();
                  setShowForm(true);
                }}
                sx={{ height: 56, flex: '0 0 auto' }}
              >
                Agregar
              </Button>
              <Button
                variant="contained"
                color="success"
                startIcon={<GetApp />}
                onClick={handleGeneratePDF}
                sx={{ height: 56, flex: '0 0 auto' }}
              >
                Generar PDF
              </Button>
            </Box>

            <Dialog open={showForm} onClose={resetForm} maxWidth="md" fullWidth>
              <DialogTitle>
                {editingKey === null ? 'Crear Nuevo Registro' : 'Editar Registro'}
              </DialogTitle>
              <form onSubmit={handleSubmit}>
                <DialogContent>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {current.fields.map((f) => (
                      <TextField
                        key={f}
                        label={f.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                        type={f.toLowerCase().includes('fecha') || f.toLowerCase().includes('date') ? 'date' : 'text'}
                        value={String(formValues[f] ?? '')}
                        onChange={(e) => setFormValues({ ...formValues, [f]: e.target.value })}
                        required
                        fullWidth
                      />
                    ))}
                  </Box>
                </DialogContent>
                <DialogActions>
                  <Button onClick={resetForm}>Cancelar</Button>
                  <Button type="submit" variant="contained">
                    {editingKey === null ? 'Crear' : 'Actualizar'}
                  </Button>
                </DialogActions>
              </form>
            </Dialog>

            <TableContainer component={Paper} sx={{ maxHeight: '70vh', overflow: 'auto' }}>
              <Table stickyHeader ref={tableRef}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ backgroundColor: '#007BFF', color: '#fff', fontWeight: 700 }}>ID</TableCell>
                    {current.fields.map((f) => (
                      <TableCell
                        key={f}
                        sx={{ backgroundColor: '#007BFF', color: '#fff', fontWeight: 700 }}
                      >
                        {f.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                      </TableCell>
                    ))}
                    <TableCell sx={{ backgroundColor: '#007BFF', color: '#fff', fontWeight: 700 }}>Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((r, index) => {
                    const itemKey = getRowKey(r, current) || String(index);
                    const displayId = r.id ?? r[current.primaryKey[0]] ?? index;
                    return (
                      <TableRow
                        key={itemKey}
                        sx={{
                          '&:hover': {
                            backgroundColor: '#6258eb',
                            '& .MuiTableCell-root': { color: '#ffffff' },
                          },
                        }}
                      >
                        <TableCell>{displayId}</TableCell>
                        {current.fields.map((f) => (
                          <TableCell key={f}>{String(r[f] ?? '')}</TableCell>
                        ))}
                        <TableCell>
                          <IconButton onClick={() => handleEdit(r)} color="primary" size="small">
                            <Edit />
                          </IconButton>
                          <IconButton onClick={() => handleDelete(r)} color="error" size="small">
                            <Delete />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
          </Box>
        </Container>
      </Box>
    </ThemeProvider>
  );
}

export default App;
