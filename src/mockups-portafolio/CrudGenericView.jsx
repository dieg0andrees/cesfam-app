import { useState } from 'react';

/**
 * CrudGenericView - Plantilla de Mantenedor CRUD Estandarizada
 * Diseñada para catálogos clínicos (Fármacos, Especialidades, Insumos, Boxes).
 */
export default function CrudGenericView({
  entityTitle = 'Gestión de Fármacos y Especialidades',
  entitySubtitle = 'Catálogo maestro de medicamentos e insumos clínicos del CESFAM'
}) {
  // Datos iniciales estáticos
  const initialItems = [
    {
      id: 'MED-001',
      nombre: 'Ácido Fólico 1 mg',
      categoria: 'Suplementos Gestacionales',
      presentacion: 'Comprimidos recubiertos',
      via: 'Oral',
      codigoMinsal: 'MIN-77012',
      estado: 'Activo'
    },
    {
      id: 'MED-002',
      nombre: 'Sulfato Ferroso 200 mg',
      categoria: 'Suplementos Gestacionales',
      presentacion: 'Grageas',
      via: 'Oral',
      codigoMinsal: 'MIN-77015',
      estado: 'Activo'
    },
    {
      id: 'MED-003',
      nombre: 'Paracetamol 500 mg',
      categoria: 'Analgésicos / Antipiréticos',
      presentacion: 'Comprimidos',
      via: 'Oral',
      codigoMinsal: 'MIN-10204',
      estado: 'Activo'
    },
    {
      id: 'MED-004',
      nombre: 'Vacuna DTPa (Tos ferina)',
      categoria: 'Inmunizaciones Gestante',
      presentacion: 'Frasco ampolla 0.5 mL',
      via: 'Intramuscular',
      codigoMinsal: 'MIN-99430',
      estado: 'Activo'
    },
    {
      id: 'MED-005',
      nombre: 'Metformina 850 mg',
      categoria: 'Metabólico / Diabetes Gestacional',
      presentacion: 'Comprimidos',
      via: 'Oral',
      codigoMinsal: 'MIN-22901',
      estado: 'Activo'
    },
    {
      id: 'MED-006',
      nombre: 'Levotiroxina 50 mcg',
      categoria: 'Endocrinología / Tiroides',
      presentacion: 'Comprimidos ranurados',
      via: 'Oral',
      codigoMinsal: 'MIN-33821',
      estado: 'Activo'
    },
    {
      id: 'MED-007',
      nombre: 'Calcio 500 mg + Vitamina D3',
      categoria: 'Suplementos Gestacionales',
      presentacion: 'Comprimidos masticables',
      via: 'Oral',
      codigoMinsal: 'MIN-77044',
      estado: 'Activo'
    },
    {
      id: 'MED-008',
      nombre: 'Amoxicilina 500 mg (Lote descontinuado)',
      categoria: 'Antibióticos',
      presentacion: 'Cápsulas',
      via: 'Oral',
      codigoMinsal: 'MIN-08912',
      estado: 'Inactivo'
    }
  ];

  const [items, setItems] = useState(initialItems);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [alertMessage, setAlertMessage] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
  const [currentItem, setCurrentItem] = useState({
    id: '',
    nombre: '',
    categoria: 'Suplementos Gestacionales',
    presentacion: '',
    via: 'Oral',
    codigoMinsal: '',
    estado: 'Activo'
  });

  const triggerAlert = (msg) => {
    setAlertMessage(msg);
    setTimeout(() => setAlertMessage((c) => (c === msg ? '' : c)), 4500);
  };

  // Filtrado estático en tiempo real
  const filteredItems = items.filter((item) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesQuery =
      item.nombre.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query) ||
      item.codigoMinsal.toLowerCase().includes(query) ||
      item.categoria.toLowerCase().includes(query);

    const matchesCategory =
      filterCategory === 'all' || item.categoria === filterCategory;

    const matchesStatus =
      filterStatus === 'all' || item.estado === filterStatus;

    return matchesQuery && matchesCategory && matchesStatus;
  });

  // Categorías únicas para el filtro
  const categories = Array.from(new Set(items.map((i) => i.categoria)));

  // Abrir Modal de Creación
  const handleOpenCreate = () => {
    setModalMode('create');
    setCurrentItem({
      id: `MED-00${items.length + 1}`,
      nombre: '',
      categoria: 'Suplementos Gestacionales',
      presentacion: '',
      via: 'Oral',
      codigoMinsal: `MIN-${Math.floor(10000 + Math.random() * 90000)}`,
      estado: 'Activo'
    });
    setIsModalOpen(true);
  };

  // Abrir Modal de Edición
  const handleOpenEdit = (item) => {
    setModalMode('edit');
    setCurrentItem({ ...item });
    setIsModalOpen(true);
  };

  // Guardar Cambios (Crear o Editar)
  const handleSaveItem = (e) => {
    e.preventDefault();
    if (!currentItem.nombre.trim()) {
      alert('Por favor, ingrese el nombre del fármaco o elemento.');
      return;
    }

    if (modalMode === 'create') {
      setItems([currentItem, ...items]);
      triggerAlert(`✅ "${currentItem.nombre}" ha sido agregado exitosamente al catálogo.`);
    } else {
      setItems(items.map((i) => (i.id === currentItem.id ? currentItem : i)));
      triggerAlert(`✅ "${currentItem.nombre}" actualizado correctamente.`);
    }
    setIsModalOpen(false);
  };

  // Eliminar o Cambiar Estado
  const handleDeleteItem = (item) => {
    if (window.confirm(`¿Está seguro de eliminar "${item.nombre}" del catálogo clínico?`)) {
      setItems(items.filter((i) => i.id !== item.id));
      triggerAlert(`🗑️ "${item.nombre}" ha sido eliminado del catálogo.`);
    }
  };

  // Alternar Estado Activo / Inactivo
  const handleToggleStatus = (item) => {
    const newStatus = item.estado === 'Activo' ? 'Inactivo' : 'Activo';
    setItems(
      items.map((i) => (i.id === item.id ? { ...i, estado: newStatus } : i))
    );
    triggerAlert(
      `Estado de "${item.nombre}" cambiado a: ${newStatus.toUpperCase()}`
    );
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterCategory('all');
    setFilterStatus('all');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header del Mantenedor */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <h1 className="page-title">{entityTitle}</h1>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--primary-dark)',
                backgroundColor: 'var(--primary-light)',
                padding: '0.2rem 0.6rem',
                borderRadius: 'var(--radius-full)',
                border: '1px solid rgba(14, 165, 233, 0.25)'
              }}
            >
              MANTENEDOR CRUD
            </span>
          </div>
          <span className="page-subtitle">{entitySubtitle}</span>
        </div>

        {/* Botón Agregar Nuevo */}
        <button
          onClick={handleOpenCreate}
          className="btn-search btn-search-primary"
          style={{
            padding: '0.75rem 1.25rem',
            boxShadow: '0 4px 12px rgba(14, 165, 233, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontWeight: 700
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Agregar Nuevo Fármaco</span>
        </button>
      </div>

      {/* Alerta de feedback interactivo */}
      {alertMessage && (
        <div className="alert-banner" style={{ margin: 0, animation: 'modalFadeIn 0.2s ease-out' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span>{alertMessage}</span>
          </div>
          <button className="btn-alert-close" onClick={() => setAlertMessage('')}>×</button>
        </div>
      )}

      {/* Barra de Filtros y Búsqueda */}
      <div className="search-card" style={{ margin: 0 }}>
        <div className="search-grid" style={{ gridTemplateColumns: '2fr 1.2fr 1fr auto' }}>
          {/* Campo de Búsqueda */}
          <div className="form-group">
            <label className="form-label" htmlFor="crud-search">
              Buscar por Nombre, Código o Categoría
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="crud-search"
                type="text"
                className="form-input"
                placeholder="Ej: Ácido Fólico, Vacuna, MIN-77012..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
              />
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--text-muted)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
          </div>

          {/* Filtro Categoría */}
          <div className="form-group">
            <label className="form-label" htmlFor="crud-category">
              Categoría Clínica
            </label>
            <select
              id="crud-category"
              className="form-input"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              <option value="all">Todas las categorías ({items.length})</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro Estado */}
          <div className="form-group">
            <label className="form-label" htmlFor="crud-status">
              Estado
            </label>
            <select
              id="crud-status"
              className="form-input"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              <option value="all">Todos los estados</option>
              <option value="Activo">Solo Activos</option>
              <option value="Inactivo">Solo Inactivos</option>
            </select>
          </div>

          {/* Botón Limpiar */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handleClearFilters}
              className="btn-search btn-search-clear"
              style={{ height: '42px', marginTop: 'auto' }}
              title="Restablecer filtros"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>Limpiar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabla de Datos */}
      <div className="table-card">
        <div
          style={{
            padding: '1rem 1.5rem',
            backgroundColor: '#f8fafc',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-main)' }}>
              Registros en Catálogo
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                backgroundColor: '#e2e8f0',
                padding: '0.15rem 0.5rem',
                borderRadius: 'var(--radius-full)'
              }}
            >
              {filteredItems.length} de {items.length}
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Línea oficial MINSAL / Formulario Nacional
          </span>
        </div>

        <div className="table-responsive">
          <table className="clinical-table">
            <thead>
              <tr>
                <th style={{ width: '110px' }}>Código</th>
                <th>Nombre del Fármaco / Insumo</th>
                <th>Categoría</th>
                <th>Presentación & Vía</th>
                <th style={{ textAlign: 'center', width: '130px' }}>Estado</th>
                <th style={{ textAlign: 'center', width: '220px' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fontSize: '0.825rem',
                          color: 'var(--primary-dark)',
                          backgroundColor: 'var(--primary-light)',
                          padding: '0.2rem 0.45rem',
                          borderRadius: '4px'
                        }}
                      >
                        {item.id}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>
                          {item.nombre}
                        </strong>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Código MINSAL: {item.codigoMinsal}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          fontSize: '0.8rem',
                          color: '#475569',
                          backgroundColor: '#f1f5f9',
                          padding: '0.25rem 0.6rem',
                          borderRadius: 'var(--radius-sm)',
                          border: '1px solid var(--border)',
                          fontWeight: 500
                        }}
                      >
                        {item.categoria}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem' }}>
                        <span>{item.presentacion}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                          Vía: {item.via}
                        </span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        className={`badge ${
                          item.estado === 'Activo' ? 'badge-success' : 'badge-danger'
                        }`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleToggleStatus(item)}
                        title="Click para cambiar estado"
                      >
                        {item.estado}
                      </span>
                    </td>
                    <td>
                      <div className="action-group" style={{ justifyContent: 'center' }}>
                        {/* Editar */}
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="btn-action btn-action-secondary"
                          title="Editar información del fármaco"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                          <span>Editar</span>
                        </button>

                        {/* Cambiar Estado / Eliminar */}
                        <button
                          onClick={() => handleDeleteItem(item)}
                          className="btn-action btn-action-danger"
                          title="Eliminar del catálogo"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" style={{ padding: '3.5rem 1rem' }}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                      </div>
                      <h3 className="empty-state-title">No se encontraron elementos</h3>
                      <p className="empty-state-desc">
                        No hay fármacos o especialidades que coincidan con el criterio de búsqueda "{searchQuery}".
                      </p>
                      <button
                        onClick={handleClearFilters}
                        className="btn-action btn-action-primary"
                        style={{ marginTop: '1rem' }}
                      >
                        Restablecer filtros
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación Simulada */}
        <div
          style={{
            padding: '1rem 1.5rem',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#ffffff'
          }}
        >
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Mostrando <strong>{filteredItems.length}</strong> de <strong>{items.length}</strong> fármacos registrados
          </span>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button className="btn-action btn-action-secondary" disabled style={{ padding: '0.3rem 0.6rem' }}>
              « Anterior
            </button>
            <button className="btn-action btn-action-primary" style={{ padding: '0.3rem 0.75rem', minWidth: '32px' }}>
              1
            </button>
            <button className="btn-action btn-action-secondary" style={{ padding: '0.3rem 0.75rem', minWidth: '32px' }}>
              2
            </button>
            <button className="btn-action btn-action-secondary" style={{ padding: '0.3rem 0.6rem' }}>
              Siguiente »
            </button>
          </div>
        </div>
      </div>

      {/* Modal Interactivo: Crear / Editar Fármaco */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div
            className="modal-container"
            style={{ width: '600px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div
                  style={{
                    width: '2rem',
                    height: '2rem',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--primary-light)',
                    color: 'var(--primary-dark)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700
                  }}
                >
                  {modalMode === 'create' ? '+' : '✏️'}
                </div>
                <h3 className="modal-title">
                  {modalMode === 'create' ? 'Agregar Nuevo Fármaco al Catálogo' : 'Editar Fármaco Clínico'}
                </h3>
              </div>
              <button className="btn-modal-close" onClick={() => setIsModalOpen(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSaveItem}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">ID Interno</label>
                    <input
                      type="text"
                      className="form-input"
                      value={currentItem.id}
                      disabled
                      style={{ backgroundColor: '#f1f5f9', cursor: 'not-allowed' }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Código MINSAL</label>
                    <input
                      type="text"
                      className="form-input"
                      value={currentItem.codigoMinsal}
                      onChange={(e) => setCurrentItem({ ...currentItem, codigoMinsal: e.target.value })}
                      placeholder="Ej: MIN-77012"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Nombre del Fármaco / Principio Activo</label>
                  <input
                    type="text"
                    className="form-input"
                    value={currentItem.nombre}
                    onChange={(e) => setCurrentItem({ ...currentItem, nombre: e.target.value })}
                    placeholder="Ej: Ácido Fólico 1 mg"
                    required
                  />
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Categoría Clínica</label>
                    <select
                      className="form-input"
                      value={currentItem.categoria}
                      onChange={(e) => setCurrentItem({ ...currentItem, categoria: e.target.value })}
                    >
                      <option value="Suplementos Gestacionales">Suplementos Gestacionales</option>
                      <option value="Analgésicos / Antipiréticos">Analgésicos / Antipiréticos</option>
                      <option value="Inmunizaciones Gestante">Inmunizaciones Gestante</option>
                      <option value="Metabólico / Diabetes Gestacional">Metabólico / Diabetes Gestacional</option>
                      <option value="Endocrinología / Tiroides">Endocrinología / Tiroides</option>
                      <option value="Antibióticos">Antibióticos</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Vía de Administración</label>
                    <select
                      className="form-input"
                      value={currentItem.via}
                      onChange={(e) => setCurrentItem({ ...currentItem, via: e.target.value })}
                    >
                      <option value="Oral">Oral</option>
                      <option value="Intramuscular">Intramuscular</option>
                      <option value="Subcutánea">Subcutánea</option>
                      <option value="Tópica / Vaginal">Tópica / Vaginal</option>
                      <option value="Endovenosa">Endovenosa</option>
                    </select>
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Presentación y Formato</label>
                    <input
                      type="text"
                      className="form-input"
                      value={currentItem.presentacion}
                      onChange={(e) => setCurrentItem({ ...currentItem, presentacion: e.target.value })}
                      placeholder="Ej: Comprimidos recubiertos"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Estado en Catálogo</label>
                    <select
                      className="form-input"
                      value={currentItem.estado}
                      onChange={(e) => setCurrentItem({ ...currentItem, estado: e.target.value })}
                    >
                      <option value="Activo">Activo (Disponible para prescripción)</option>
                      <option value="Inactivo">Inactivo (Descontinuado / Sin stock)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-action btn-action-secondary"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-action btn-action-primary"
                  style={{ padding: '0.5rem 1.25rem' }}
                >
                  {modalMode === 'create' ? 'Guardar Fármaco' : 'Actualizar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
