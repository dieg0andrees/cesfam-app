import { useState } from 'react';

/**
 * UserManagementView - Vista de Gestión de Personal y Usuarios del CESFAM
 * Administra cuentas de funcionarios de salud, roles clínicos y permisos asistenciales.
 */
export default function UserManagementView() {
  // Datos estáticos representativos del equipo de salud del CESFAM
  const initialUsers = [
    {
      id: 'USR-101',
      rut: '15.342.890-4',
      nombres: 'Paloma Andrea',
      apellidos: 'Riquelme Bravo',
      email: 'p.riquelme@cesfam.cl',
      rol: 'Matrona',
      especialidad: 'Salud Sexual y Reproductiva',
      boxAsignado: 'Box 04 (Maternidad)',
      estado: 'Activo',
      ultimoAcceso: 'Hoy, 08:30 hrs'
    },
    {
      id: 'USR-102',
      rut: '12.876.543-2',
      nombres: 'Carlos Eduardo',
      apellidos: 'Valenzuela Soto',
      email: 'c.valenzuela@cesfam.cl',
      rol: 'Administrador',
      especialidad: 'Dirección y TI Asistencial',
      boxAsignado: 'Oficina Central TI',
      estado: 'Activo',
      ultimoAcceso: 'Hoy, 09:15 hrs'
    },
    {
      id: 'USR-103',
      rut: '18.234.567-8',
      nombres: 'Camila Ignacia',
      apellidos: 'Morales Vega',
      email: 'c.morales@cesfam.cl',
      rol: 'Secretaria',
      especialidad: 'Admisión Central SOME',
      boxAsignado: 'Ventanilla 02 (SOME)',
      estado: 'Activo',
      ultimoAcceso: 'Hoy, 07:55 hrs'
    },
    {
      id: 'USR-104',
      rut: '11.908.432-1',
      nombres: 'Dr. Fernando',
      apellidos: 'Silva Paz',
      email: 'f.silva@cesfam.cl',
      rol: 'Médico',
      especialidad: 'Medicina Familiar y Gestantes',
      boxAsignado: 'Box 08 (Sector B)',
      estado: 'Activo',
      ultimoAcceso: 'Ayer, 18:20 hrs'
    },
    {
      id: 'USR-105',
      rut: '16.543.210-9',
      nombres: 'Marcela Paulina',
      apellidos: 'Fuentes Castro',
      email: 'm.fuentes@cesfam.cl',
      rol: 'Matrona',
      especialidad: 'Control Prenatal y Puerperio',
      boxAsignado: 'Box 05 (Maternidad)',
      estado: 'Inactivo',
      ultimoAcceso: '15-08-2026'
    },
    {
      id: 'USR-106',
      rut: '17.654.321-0',
      nombres: 'Rodrigo Andrés',
      apellidos: 'Araya Pinto',
      email: 'r.araya@cesfam.cl',
      rol: 'Enfermero',
      especialidad: 'Vacunatorio e Inmunizaciones',
      boxAsignado: 'Box Vacunatorio 01',
      estado: 'Activo',
      ultimoAcceso: 'Hoy, 08:10 hrs'
    }
  ];

  const [users, setUsers] = useState(initialUsers);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [alertMessage, setAlertMessage] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create'); // 'create' | 'edit'
  const [currentUser, setCurrentUser] = useState({
    id: '',
    rut: '',
    nombres: '',
    apellidos: '',
    email: '',
    rol: 'Matrona',
    especialidad: '',
    boxAsignado: 'Box 04 (Maternidad)',
    estado: 'Activo'
  });

  const triggerAlert = (msg) => {
    setAlertMessage(msg);
    setTimeout(() => setAlertMessage((c) => (c === msg ? '' : c)), 4500);
  };

  // Filtrado de usuarios
  const filteredUsers = users.filter((user) => {
    const query = searchQuery.trim().toLowerCase();
    const fullName = `${user.nombres} ${user.apellidos}`.toLowerCase();
    const matchesQuery =
      fullName.includes(query) ||
      user.rut.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.especialidad.toLowerCase().includes(query);

    const matchesRole = filterRole === 'all' || user.rol === filterRole;
    const matchesStatus = filterStatus === 'all' || user.estado === filterStatus;

    return matchesQuery && matchesRole && matchesStatus;
  });

  // Modal: Abrir Creación
  const handleOpenCreate = () => {
    setModalMode('create');
    setCurrentUser({
      id: `USR-${users.length + 101}`,
      rut: '',
      nombres: '',
      apellidos: '',
      email: '',
      rol: 'Matrona',
      especialidad: '',
      boxAsignado: 'Box 04 (Maternidad)',
      estado: 'Activo'
    });
    setIsModalOpen(true);
  };

  // Modal: Abrir Edición
  const handleOpenEdit = (user) => {
    setModalMode('edit');
    setCurrentUser({ ...user });
    setIsModalOpen(true);
  };

  // Guardar Funcionario
  const handleSaveUser = (e) => {
    e.preventDefault();
    if (!currentUser.nombres.trim() || !currentUser.rut.trim()) {
      alert('Por favor complete los campos obligatorios (Nombres y RUT).');
      return;
    }

    if (modalMode === 'create') {
      const newUser = {
        ...currentUser,
        ultimoAcceso: 'Sin registro previo'
      };
      setUsers([newUser, ...users]);
      triggerAlert(`✅ Funcionario(a) "${newUser.nombres} ${newUser.apellidos}" registrado(a) con éxito.`);
    } else {
      setUsers(users.map((u) => (u.id === currentUser.id ? currentUser : u)));
      triggerAlert(`✅ Perfil de "${currentUser.nombres} ${currentUser.apellidos}" actualizado.`);
    }
    setIsModalOpen(false);
  };

  // Alternar Estado de Acceso (Activar / Suspender)
  const handleToggleStatus = (user) => {
    const newStatus = user.estado === 'Activo' ? 'Inactivo' : 'Activo';
    setUsers(
      users.map((u) => (u.id === user.id ? { ...u, estado: newStatus } : u))
    );
    triggerAlert(
      `Cuenta de ${user.nombres} ${user.apellidos} establecida como: ${newStatus.toUpperCase()}`
    );
  };

  // Resetear Contraseña (Simulado)
  const handleResetPassword = (user) => {
    if (
      window.confirm(
        `¿Desea enviar un enlace de restablecimiento de clave a "${user.email}"?`
      )
    ) {
      triggerAlert(
        `📧 Clave temporal y correo de activación enviados a: ${user.email}`
      );
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterRole('all');
    setFilterStatus('all');
  };

  // Renderizar Role Badge con estilos temáticos clínicos
  const renderRoleBadge = (rol) => {
    switch (rol) {
      case 'Matrona':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.75rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--accent-light)',
              color: 'var(--accent-dark)',
              border: '1px solid rgba(236, 72, 153, 0.25)'
            }}
          >
            <span>♀</span> Matrona
          </span>
        );
      case 'Administrador':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.75rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              borderRadius: 'var(--radius-full)',
              backgroundColor: '#0f172a',
              color: '#ffffff'
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            Admin
          </span>
        );
      case 'Secretaria':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.75rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--warning-light)',
              color: '#92400e',
              border: '1px solid rgba(245, 158, 11, 0.3)'
            }}
          >
            SOME / Secretaria
          </span>
        );
      case 'Médico':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.75rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary-dark)',
              border: '1px solid rgba(14, 165, 233, 0.3)'
            }}
          >
            Médico Clínico
          </span>
        );
      case 'Enfermero':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.25rem 0.75rem',
              fontSize: '0.75rem',
              fontWeight: 700,
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--success-light)',
              color: '#065f46',
              border: '1px solid rgba(16, 185, 129, 0.3)'
            }}
          >
            Enfermero(a)
          </span>
        );
      default:
        return <span className="badge badge-warning">{rol}</span>;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {/* Header de la Vista */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div className="page-title-group">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <h1 className="page-title">Gestión de Personal y Usuarios</h1>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#0f172a',
                backgroundColor: '#e2e8f0',
                padding: '0.2rem 0.6rem',
                borderRadius: 'var(--radius-full)'
              }}
            >
              DIRECTORIO CESFAM
            </span>
          </div>
          <span className="page-subtitle">
            Administración de cuentas de acceso, roles asistenciales y asignación de boxes clínicos.
          </span>
        </div>

        {/* Botón Nuevo Funcionario */}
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
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" />
            <line x1="23" y1="11" x2="17" y2="11" />
          </svg>
          <span>Registrar Nuevo Funcionario</span>
        </button>
      </div>

      {/* Alerta de Feedback */}
      {alertMessage && (
        <div className="alert-banner" style={{ margin: 0, animation: 'modalFadeIn 0.2s ease-out' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <span>{alertMessage}</span>
          </div>
          <button className="btn-alert-close" onClick={() => setAlertMessage('')}>×</button>
        </div>
      )}

      {/* Tarjeta de Búsqueda y Filtros */}
      <div className="search-card" style={{ margin: 0 }}>
        <div className="search-grid" style={{ gridTemplateColumns: '2fr 1.2fr 1fr auto' }}>
          {/* Búsqueda por Nombre, RUT o Email */}
          <div className="form-group">
            <label className="form-label" htmlFor="user-search">
              Buscar Funcionario por Nombre, RUT o Correo
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="user-search"
                type="text"
                className="form-input"
                placeholder="Ej: Paloma Riquelme, 15.342.890-4..."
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

          {/* Filtro por Rol Asistencial */}
          <div className="form-group">
            <label className="form-label" htmlFor="user-role-filter">
              Rol Clínico / Funcional
            </label>
            <select
              id="user-role-filter"
              className="form-input"
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              <option value="all">Todos los roles ({users.length})</option>
              <option value="Matrona">Matrona (Salud Reproductiva)</option>
              <option value="Secretaria">Secretaria / SOME</option>
              <option value="Médico">Médico Clínico</option>
              <option value="Enfermero">Enfermero(a)</option>
              <option value="Administrador">Administrador</option>
            </select>
          </div>

          {/* Filtro por Estado */}
          <div className="form-group">
            <label className="form-label" htmlFor="user-status-filter">
              Estado de Acceso
            </label>
            <select
              id="user-status-filter"
              className="form-input"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{ cursor: 'pointer' }}
            >
              <option value="all">Todos los estados</option>
              <option value="Activo">Solo Activos</option>
              <option value="Inactivo">Solo Suspendidos / Inactivos</option>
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

      {/* Tabla de Usuarios */}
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
              Funcionarios Registrados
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
              {filteredUsers.length} de {users.length}
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Autenticación Integrada AWS Cognito / ClaveÚnica
          </span>
        </div>

        <div className="table-responsive">
          <table className="clinical-table">
            <thead>
              <tr>
                <th>Funcionario / Nombre</th>
                <th>RUT</th>
                <th>Rol Asistencial</th>
                <th>Especialidad / Box</th>
                <th style={{ textAlign: 'center' }}>Estado</th>
                <th style={{ textAlign: 'center', width: '240px' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <div
                          style={{
                            width: '2.25rem',
                            height: '2.25rem',
                            borderRadius: 'var(--radius-full)',
                            backgroundColor: user.rol === 'Matrona' ? 'var(--accent-light)' : 'var(--primary-light)',
                            color: user.rol === 'Matrona' ? 'var(--accent-dark)' : 'var(--primary-dark)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.8rem'
                          }}
                        >
                          {user.nombres.charAt(0)}{user.apellidos.charAt(0)}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <strong style={{ color: 'var(--text-main)', fontSize: '0.95rem' }}>
                            {user.nombres} {user.apellidos}
                          </strong>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {user.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          fontSize: '0.875rem',
                          color: '#334155'
                        }}
                      >
                        {user.rut}
                      </span>
                    </td>
                    <td>
                      {renderRoleBadge(user.rol)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.85rem' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          {user.especialidad}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {user.boxAsignado}
                        </span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        className={`badge ${
                          user.estado === 'Activo' ? 'badge-success' : 'badge-danger'
                        }`}
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleToggleStatus(user)}
                        title="Click para cambiar estado de acceso"
                      >
                        {user.estado}
                      </span>
                    </td>
                    <td>
                      <div className="action-group" style={{ justifyContent: 'center' }}>
                        {/* Editar */}
                        <button
                          onClick={() => handleOpenEdit(user)}
                          className="btn-action btn-action-secondary"
                          title="Editar datos del funcionario"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                          <span>Editar</span>
                        </button>

                        {/* Reset Clave */}
                        <button
                          onClick={() => handleResetPassword(user)}
                          className="btn-action btn-action-secondary"
                          title="Resetear contraseña de acceso"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                          <span>Clave</span>
                        </button>

                        {/* Desactivar / Activar */}
                        <button
                          onClick={() => handleToggleStatus(user)}
                          className={`btn-action ${user.estado === 'Activo' ? 'btn-action-danger' : 'btn-action-primary'}`}
                          title={user.estado === 'Activo' ? 'Suspender acceso' : 'Habilitar acceso'}
                        >
                          {user.estado === 'Activo' ? 'Bloquear' : 'Activar'}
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
                      <h3 className="empty-state-title">No se encontraron funcionarios</h3>
                      <p className="empty-state-desc">
                        No hay usuarios que coincidan con los filtros aplicados.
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

        {/* Footer de Paginación */}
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
            Mostrando <strong>{filteredUsers.length}</strong> de <strong>{users.length}</strong> funcionarios
          </span>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button className="btn-action btn-action-secondary" disabled style={{ padding: '0.3rem 0.6rem' }}>
              « Anterior
            </button>
            <button className="btn-action btn-action-primary" style={{ padding: '0.3rem 0.75rem', minWidth: '32px' }}>
              1
            </button>
            <button className="btn-action btn-action-secondary" disabled style={{ padding: '0.3rem 0.6rem' }}>
              Siguiente »
            </button>
          </div>
        </div>
      </div>

      {/* Modal Interactivo: Crear / Editar Funcionario */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={() => setIsModalOpen(false)}>
          <div
            className="modal-container"
            style={{ width: '650px' }}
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
                  {modalMode === 'create' ? '+' : '👤'}
                </div>
                <h3 className="modal-title">
                  {modalMode === 'create' ? 'Registrar Nuevo Funcionario CESFAM' : 'Editar Ficha de Usuario'}
                </h3>
              </div>
              <button className="btn-modal-close" onClick={() => setIsModalOpen(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSaveUser}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">RUT del Funcionario</label>
                    <input
                      type="text"
                      className="form-input"
                      value={currentUser.rut}
                      onChange={(e) => setCurrentUser({ ...currentUser, rut: e.target.value })}
                      placeholder="Ej: 15.342.890-4"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Correo Institucional</label>
                    <input
                      type="email"
                      className="form-input"
                      value={currentUser.email}
                      onChange={(e) => setCurrentUser({ ...currentUser, email: e.target.value })}
                      placeholder="Ej: nombre@cesfam.cl"
                      required
                    />
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Nombres</label>
                    <input
                      type="text"
                      className="form-input"
                      value={currentUser.nombres}
                      onChange={(e) => setCurrentUser({ ...currentUser, nombres: e.target.value })}
                      placeholder="Ej: Paloma Andrea"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Apellidos</label>
                    <input
                      type="text"
                      className="form-input"
                      value={currentUser.apellidos}
                      onChange={(e) => setCurrentUser({ ...currentUser, apellidos: e.target.value })}
                      placeholder="Ej: Riquelme Bravo"
                      required
                    />
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Rol Asistencial</label>
                    <select
                      className="form-input"
                      value={currentUser.rol}
                      onChange={(e) => setCurrentUser({ ...currentUser, rol: e.target.value })}
                    >
                      <option value="Matrona">Matrona</option>
                      <option value="Secretaria">Secretaria / SOME</option>
                      <option value="Médico">Médico Clínico</option>
                      <option value="Enfermero">Enfermero(a)</option>
                      <option value="Administrador">Administrador</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Especialidad / Servicio</label>
                    <input
                      type="text"
                      className="form-input"
                      value={currentUser.especialidad}
                      onChange={(e) => setCurrentUser({ ...currentUser, especialidad: e.target.value })}
                      placeholder="Ej: Salud Sexual y Reproductiva"
                      required
                    />
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Box Asignado</label>
                    <input
                      type="text"
                      className="form-input"
                      value={currentUser.boxAsignado}
                      onChange={(e) => setCurrentUser({ ...currentUser, boxAsignado: e.target.value })}
                      placeholder="Ej: Box 04 (Maternidad)"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Estado de la Cuenta</label>
                    <select
                      className="form-input"
                      value={currentUser.estado}
                      onChange={(e) => setCurrentUser({ ...currentUser, estado: e.target.value })}
                    >
                      <option value="Activo">Activo (Habilitado para atención)</option>
                      <option value="Inactivo">Inactivo / Suspendido</option>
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
                  {modalMode === 'create' ? 'Registrar Funcionario' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
