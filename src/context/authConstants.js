/**
 * ═════════════════════════════════════════════════════════════════════════════
 * AUTH CONSTANTS & COGNITO CLAIMS CATALOG - CESFAM
 * ═════════════════════════════════════════════════════════════════════════════
 */

// Catálogo de roles del sistema
export const ROLES = {
  MATRONA: 'matrona',
  MEDICO: 'medico',
  SECRETARIA: 'secretaria',
  ADMIN: 'admin',
  PACIENTE: 'paciente',
};

// Agrupaciones de permisos para Route Guards
export const CLINICAL_ROLES = ['matrona', 'medico', 'clinico', 'admin', 'administrador'];
export const ADMINISTRATIVE_ROLES = ['secretaria', 'some', 'administrativo', 'admin', 'administrador'];
export const PATIENT_ROLES = ['paciente'];

// Perfiles mock simulando los Claims decodificados del JWT de AWS Cognito
export const MOCK_USERS = {
  matrona: {
    sub: 'cognito-usr-matrona-001',
    email: 'paloma.riquelme@cesfam.cl',
    name: 'Paloma Riquelme',
    nombre: 'Paloma Riquelme',
    role: 'matrona',
    rol: 'matrona',
    groups: ['Clinico', 'Matronas'],
    avatar: 'PR',
    cesfam_id: 1,
    cesfam_nombre: 'CESFAM Metropolitano',
  },
  secretaria: {
    sub: 'cognito-usr-sec-002',
    email: 'beatriz.morales@cesfam.cl',
    name: 'Beatriz Morales',
    nombre: 'Beatriz Morales',
    role: 'secretaria',
    rol: 'secretaria',
    groups: ['Administrativo', 'SOME'],
    avatar: 'BM',
    cesfam_id: 1,
    cesfam_nombre: 'CESFAM Metropolitano',
  },
  medico: {
    sub: 'cognito-usr-med-003',
    email: 'rodrigo.fuentes@cesfam.cl',
    name: 'Dr. Rodrigo Fuentes',
    nombre: 'Dr. Rodrigo Fuentes',
    role: 'medico',
    rol: 'medico',
    groups: ['Clinico', 'Medicos'],
    avatar: 'RF',
    cesfam_id: 1,
    cesfam_nombre: 'CESFAM Metropolitano',
  },
};
