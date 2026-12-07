import { AuthUser } from '../types/domain';

export interface SqlWhereClause {
  clauses: string[];
  params: unknown[];
}

export interface JurisdictionQueryFilters {
  districtId?: number;
  divisionId?: number;
  subDivisionId?: number;
  circleId?: number;
  policeStationId?: number;
}

export interface JurisdictionColumnMap {
  districtId: string;
  divisionId: string;
  subDivisionId: string;
  circleId: string;
  policeStationId: string;
}

/**
 * Builds parameterized SQL WHERE conditions enforcing role/jurisdiction visibility
 * combined with any user-selected query filters using a custom column map.
 */
export function buildJurisdictionWhereWithColumns(
  user: AuthUser,
  columns: JurisdictionColumnMap,
  filters: JurisdictionQueryFilters = {}
): SqlWhereClause {
  const clauses: string[] = [];
  const params: unknown[] = [];

  const isSuperAdmin = user.roleSlug === 'super-admin' || user.jurisdiction.level === 'STATE';

  if (!isSuperAdmin) {
    const j = user.jurisdiction;
    if (j.policeStationId) {
      clauses.push(`${columns.policeStationId} = ?`);
      params.push(j.policeStationId);
    } else if (j.circleId) {
      clauses.push(`${columns.circleId} = ?`);
      params.push(j.circleId);
    } else if (j.subDivisionId) {
      clauses.push(`${columns.subDivisionId} = ?`);
      params.push(j.subDivisionId);
    } else if (j.divisionId) {
      clauses.push(`${columns.divisionId} = ?`);
      params.push(j.divisionId);
    } else if (j.districtId) {
      clauses.push(`${columns.districtId} = ?`);
      params.push(j.districtId);
    }
  }

  if (filters.districtId) {
    clauses.push(`${columns.districtId} = ?`);
    params.push(filters.districtId);
  }
  if (filters.divisionId) {
    clauses.push(`${columns.divisionId} = ?`);
    params.push(filters.divisionId);
  }
  if (filters.subDivisionId) {
    clauses.push(`${columns.subDivisionId} = ?`);
    params.push(filters.subDivisionId);
  }
  if (filters.circleId) {
    clauses.push(`${columns.circleId} = ?`);
    params.push(filters.circleId);
  }
  if (filters.policeStationId) {
    clauses.push(`${columns.policeStationId} = ?`);
    params.push(filters.policeStationId);
  }

  return { clauses, params };
}

/**
 * Builds parameterized SQL WHERE conditions enforcing role/jurisdiction visibility
 * combined with any user-selected query filters.
 */
export function buildJurisdictionWhere(
  user: AuthUser,
  tableAlias: string,
  filters: JurisdictionQueryFilters = {}
): SqlWhereClause {
  const prefix = tableAlias ? `${tableAlias}.` : '';
  return buildJurisdictionWhereWithColumns(
    user,
    {
      districtId: `${prefix}district_id`,
      divisionId: `${prefix}division_id`,
      subDivisionId: `${prefix}sub_division_id`,
      circleId: `${prefix}circle_id`,
      policeStationId: `${prefix}police_station_id`,
    },
    filters
  );
}
