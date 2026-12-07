import { RowDataPacket } from 'mysql2/promise';
import { executeSql, queryRows } from '../../config/database';

export const masterRepository = {
  // Categories
  listCategories: () =>
    queryRows<RowDataPacket>('SELECT * FROM incident_categories ORDER BY name ASC'),
  createCategory: (d: {
    name: string;
    code: string;
    description: string | null;
    severityDefault: string;
    isActive: boolean;
  }) =>
    executeSql(
      'INSERT INTO incident_categories (name, code, description, severity_default, is_active) VALUES (?, ?, ?, ?, ?)',
      [d.name, d.code, d.description, d.severityDefault, d.isActive ? 1 : 0]
    ),
  updateCategory: (
    id: number,
    d: { name: string; code: string; description: string | null; severityDefault: string; isActive: boolean }
  ) =>
    executeSql(
      'UPDATE incident_categories SET name=?, code=?, description=?, severity_default=?, is_active=? WHERE id=?',
      [d.name, d.code, d.description, d.severityDefault, d.isActive ? 1 : 0, id]
    ),
  deleteCategory: (id: number) => executeSql('DELETE FROM incident_categories WHERE id=?', [id]),

  // Districts
  listDistricts: () => queryRows<RowDataPacket>('SELECT * FROM districts ORDER BY name ASC'),
  createDistrict: (d: { name: string; code: string; stateName: string; isActive: boolean }) =>
    executeSql('INSERT INTO districts (name, code, state_name, is_active) VALUES (?, ?, ?, ?)', [
      d.name,
      d.code,
      d.stateName,
      d.isActive ? 1 : 0,
    ]),
  updateDistrict: (id: number, d: { name: string; code: string; stateName: string; isActive: boolean }) =>
    executeSql('UPDATE districts SET name=?, code=?, state_name=?, is_active=? WHERE id=?', [
      d.name,
      d.code,
      d.stateName,
      d.isActive ? 1 : 0,
      id,
    ]),
  deleteDistrict: (id: number) => executeSql('DELETE FROM districts WHERE id=?', [id]),

  // Divisions
  listDivisions: () =>
    queryRows<RowDataPacket>(
      `SELECT dv.*, d.name AS district_name
       FROM divisions dv
       INNER JOIN districts d ON d.id = dv.district_id
       ORDER BY d.name, dv.name`
    ),
  createDivision: (d: { districtId: number; name: string; code: string; isActive: boolean }) =>
    executeSql('INSERT INTO divisions (district_id, name, code, is_active) VALUES (?, ?, ?, ?)', [
      d.districtId,
      d.name,
      d.code,
      d.isActive ? 1 : 0,
    ]),
  updateDivision: (id: number, d: { districtId: number; name: string; code: string; isActive: boolean }) =>
    executeSql('UPDATE divisions SET district_id=?, name=?, code=?, is_active=? WHERE id=?', [
      d.districtId,
      d.name,
      d.code,
      d.isActive ? 1 : 0,
      id,
    ]),
  deleteDivision: (id: number) => executeSql('DELETE FROM divisions WHERE id=?', [id]),

  // Sub-Divisions
  listSubDivisions: () =>
    queryRows<RowDataPacket>(
      `SELECT sd.*, dv.name AS division_name, dv.district_id, d.name AS district_name
       FROM sub_divisions sd
       INNER JOIN divisions dv ON dv.id = sd.division_id
       INNER JOIN districts d ON d.id = dv.district_id
       ORDER BY d.name, dv.name, sd.name`
    ),
  createSubDivision: (d: { divisionId: number; name: string; code: string; isActive: boolean }) =>
    executeSql('INSERT INTO sub_divisions (division_id, name, code, is_active) VALUES (?, ?, ?, ?)', [
      d.divisionId,
      d.name,
      d.code,
      d.isActive ? 1 : 0,
    ]),
  updateSubDivision: (id: number, d: { divisionId: number; name: string; code: string; isActive: boolean }) =>
    executeSql('UPDATE sub_divisions SET division_id=?, name=?, code=?, is_active=? WHERE id=?', [
      d.divisionId,
      d.name,
      d.code,
      d.isActive ? 1 : 0,
      id,
    ]),
  deleteSubDivision: (id: number) => executeSql('DELETE FROM sub_divisions WHERE id=?', [id]),

  // Circles
  listCircles: () =>
    queryRows<RowDataPacket>(
      `SELECT c.*, sd.name AS sub_division_name, sd.division_id, dv.name AS division_name,
              dv.district_id, d.name AS district_name
       FROM circles c
       INNER JOIN sub_divisions sd ON sd.id = c.sub_division_id
       INNER JOIN divisions dv ON dv.id = sd.division_id
       INNER JOIN districts d ON d.id = dv.district_id
       ORDER BY d.name, dv.name, sd.name, c.name`
    ),
  createCircle: (d: { subDivisionId: number; name: string; code: string; isActive: boolean }) =>
    executeSql('INSERT INTO circles (sub_division_id, name, code, is_active) VALUES (?, ?, ?, ?)', [
      d.subDivisionId,
      d.name,
      d.code,
      d.isActive ? 1 : 0,
    ]),
  updateCircle: (id: number, d: { subDivisionId: number; name: string; code: string; isActive: boolean }) =>
    executeSql('UPDATE circles SET sub_division_id=?, name=?, code=?, is_active=? WHERE id=?', [
      d.subDivisionId,
      d.name,
      d.code,
      d.isActive ? 1 : 0,
      id,
    ]),
  deleteCircle: (id: number) => executeSql('DELETE FROM circles WHERE id=?', [id]),

  // Police Stations
  listStations: () =>
    queryRows<RowDataPacket>(
      `SELECT ps.*, c.name AS circle_name, c.sub_division_id, sd.name AS sub_division_name,
              sd.division_id, dv.name AS division_name, dv.district_id, d.name AS district_name
       FROM police_stations ps
       INNER JOIN circles c ON c.id = ps.circle_id
       INNER JOIN sub_divisions sd ON sd.id = c.sub_division_id
       INNER JOIN divisions dv ON dv.id = sd.division_id
       INNER JOIN districts d ON d.id = dv.district_id
       ORDER BY d.name, dv.name, sd.name, c.name, ps.name`
    ),
  createStation: (d: {
    circleId: number;
    name: string;
    code: string;
    address: string | null;
    phone: string | null;
    latitude: number | null;
    longitude: number | null;
    isActive: boolean;
  }) =>
    executeSql(
      'INSERT INTO police_stations (circle_id, name, code, address, phone, latitude, longitude, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [d.circleId, d.name, d.code, d.address, d.phone, d.latitude, d.longitude, d.isActive ? 1 : 0]
    ),
  updateStation: (
    id: number,
    d: {
      circleId: number;
      name: string;
      code: string;
      address: string | null;
      phone: string | null;
      latitude: number | null;
      longitude: number | null;
      isActive: boolean;
    }
  ) =>
    executeSql(
      'UPDATE police_stations SET circle_id=?, name=?, code=?, address=?, phone=?, latitude=?, longitude=?, is_active=? WHERE id=?',
      [d.circleId, d.name, d.code, d.address, d.phone, d.latitude, d.longitude, d.isActive ? 1 : 0, id]
    ),
  deleteStation: (id: number) => executeSql('DELETE FROM police_stations WHERE id=?', [id]),
};
