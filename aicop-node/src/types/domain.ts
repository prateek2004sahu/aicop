export type JurisdictionLevel =
  | 'STATE'
  | 'DISTRICT'
  | 'DIVISION'
  | 'SUB_DIVISION'
  | 'CIRCLE'
  | 'STATION';

export interface JurisdictionScope {
  level: JurisdictionLevel;
  districtId: number | null;
  divisionId: number | null;
  subDivisionId: number | null;
  circleId: number | null;
  policeStationId: number | null;
}

export interface AuthUser {
  id: number;
  userCode: string;
  username: string;
  email: string;
  fullName: string;
  mobile: string;
  roleId: number;
  roleName: string;
  roleSlug: string;
  rankTitle: string | null;
  badgePis: string | null;
  department: string | null;
  photoUrl: string | null;
  permissions: string[];
  jurisdiction: JurisdictionScope;
}

export interface JwtAccessPayload {
  sub: number;
  username: string;
  roleId: number;
  roleSlug: string;
  type: 'access';
}

export interface JwtRefreshPayload {
  sub: number;
  tokenId: string;
  type: 'refresh';
}
