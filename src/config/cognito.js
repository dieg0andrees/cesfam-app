import { CognitoUserPool } from 'amazon-cognito-identity-js';

/**
 * ═════════════════════════════════════════════════════════════════════════════
 * CONFIGURACIÓN OFICIAL DE AWS COGNITO - CESFAM
 * ═════════════════════════════════════════════════════════════════════════════
 */

export const COGNITO_CONFIG = {
  region: 'us-east-2',
  UserPoolId: 'us-east-2_j9KzpfQRi',
  ClientId: '45etehu5l76tpbdfbtbk80g4mg',
};

const poolData = {
  UserPoolId: COGNITO_CONFIG.UserPoolId,
  ClientId: COGNITO_CONFIG.ClientId,
};

export const userPool = new CognitoUserPool(poolData);

export default userPool;
