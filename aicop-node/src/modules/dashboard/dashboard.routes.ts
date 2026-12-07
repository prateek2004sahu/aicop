import { Request, Response, Router } from 'express';
import { RowDataPacket } from 'mysql2/promise';
import { queryOne, queryRows } from '../../config/database';
import { authenticate } from '../../middlewares/authenticate';
import { requirePermission } from '../../middlewares/authorize';
import { asyncHandler } from '../../utils/asyncHandler';
import {
  buildJurisdictionWhere,
  buildJurisdictionWhereWithColumns,
  JurisdictionQueryFilters,
} from '../../utils/jurisdiction';

const router = Router();
router.use(authenticate);

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function toUtcDate(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

function formatUtcYmd(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMondayUtc(dt: Date): Date {
  const day = dt.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  const copy = new Date(dt.getTime());
  copy.setUTCDate(copy.getUTCDate() + diff);
  return copy;
}

function buildWeeklySeries(
  incRows: RowDataPacket[],
  opRows: RowDataPacket[],
  year?: number
) {
  const incMap = new Map<string, { incidents: number; resolved: number }>();
  const opMap = new Map<string, number>();
  const allKeys: string[] = [];

  incRows.forEach((r) => {
    const key = String(r.weekStart);
    allKeys.push(key);
    incMap.set(key, {
      incidents: Number(r.incidents || 0),
      resolved: Number(r.resolved || 0),
    });
  });

  opRows.forEach((r) => {
    const key = String(r.weekStart);
    allKeys.push(key);
    opMap.set(key, Number(r.operations || 0));
  });

  let anchorMonday: Date;
  if (allKeys.length > 0) {
    allKeys.sort();
    anchorMonday = toUtcDate(allKeys[allKeys.length - 1]);
  } else if (year) {
    anchorMonday = getMondayUtc(new Date(Date.UTC(year, 11, 28)));
  } else {
    anchorMonday = getMondayUtc(new Date());
  }

  const series = [];
  for (let i = 7; i >= 0; i -= 1) {
    const weekDt = new Date(anchorMonday.getTime());
    weekDt.setUTCDate(weekDt.getUTCDate() - i * 7);
    const key = formatUtcYmd(weekDt);
    const label = `${MONTH_NAMES[weekDt.getUTCMonth()]} ${String(weekDt.getUTCDate()).padStart(2, '0')}`;
    const inc = incMap.get(key);
    series.push({
      key,
      label,
      incidents: inc?.incidents || 0,
      resolved: inc?.resolved || 0,
      operations: opMap.get(key) || 0,
    });
  }
  return series;
}

function buildMonthlySeries(
  incRows: RowDataPacket[],
  opRows: RowDataPacket[],
  year?: number
) {
  const incMap = new Map<string, { incidents: number; resolved: number }>();
  const opMap = new Map<string, number>();
  const allMonths: string[] = [];

  incRows.forEach((r) => {
    const key = String(r.ym);
    allMonths.push(key);
    incMap.set(key, {
      incidents: Number(r.incidents || 0),
      resolved: Number(r.resolved || 0),
    });
  });

  opRows.forEach((r) => {
    const key = String(r.ym);
    allMonths.push(key);
    opMap.set(key, Number(r.operations || 0));
  });

  if (year) {
    return MONTH_NAMES.map((mName, idx) => {
      const key = `${year}-${String(idx + 1).padStart(2, '0')}`;
      const inc = incMap.get(key);
      return {
        key,
        label: mName,
        incidents: inc?.incidents || 0,
        resolved: inc?.resolved || 0,
        operations: opMap.get(key) || 0,
      };
    });
  }

  let endYear: number;
  let endMonthIdx: number;
  if (allMonths.length > 0) {
    allMonths.sort();
    const [y, m] = allMonths[allMonths.length - 1].split('-').map(Number);
    endYear = y;
    endMonthIdx = (m || 1) - 1;
  } else {
    const now = new Date();
    endYear = now.getUTCFullYear();
    endMonthIdx = now.getUTCMonth();
  }

  const series = [];
  for (let i = 5; i >= 0; i -= 1) {
    const dt = new Date(Date.UTC(endYear, endMonthIdx - i, 1));
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = `${MONTH_NAMES[dt.getUTCMonth()]} '${String(dt.getUTCFullYear()).slice(-2)}`;
    const inc = incMap.get(key);
    series.push({
      key,
      label,
      incidents: inc?.incidents || 0,
      resolved: inc?.resolved || 0,
      operations: opMap.get(key) || 0,
    });
  }
  return series;
}

router.get(
  '/overview',
  requirePermission('dashboard.view'),
  asyncHandler(async (req: Request, res: Response) => {
    const filters: JurisdictionQueryFilters = {
      districtId: req.query.districtId ? Number(req.query.districtId) : undefined,
      divisionId: req.query.divisionId ? Number(req.query.divisionId) : undefined,
      subDivisionId: req.query.subDivisionId ? Number(req.query.subDivisionId) : undefined,
      circleId: req.query.circleId ? Number(req.query.circleId) : undefined,
      policeStationId: req.query.policeStationId ? Number(req.query.policeStationId) : undefined,
    };
    const year = req.query.year && req.query.year !== 'ALL' ? Number(req.query.year) : undefined;

    const incScope = buildJurisdictionWhere(req.user!, 'i', filters);
    const incClauses = [...incScope.clauses];
    const incParams = [...incScope.params];
    if (year) {
      incClauses.push('YEAR(i.incident_date) = ?');
      incParams.push(year);
    }
    const incWhere = incClauses.length ? `WHERE ${incClauses.join(' AND ')}` : '';

    const opScope = buildJurisdictionWhere(req.user!, 'o', filters);
    const opClauses = [...opScope.clauses];
    const opParams = [...opScope.params];
    if (year) {
      opClauses.push('YEAR(o.operation_date) = ?');
      opParams.push(year);
    }
    const opWhere = opClauses.length ? `WHERE ${opClauses.join(' AND ')}` : '';

    const agScope = buildJurisdictionWhere(req.user!, 'a', filters);
    const agClauses = [...agScope.clauses];
    const agParams = [...agScope.params];
    if (year) {
      agClauses.push('YEAR(a.registered_at) = ?');
      agParams.push(year);
    }
    const agWhere = agClauses.length ? `WHERE ${agClauses.join(' AND ')}` : '';

    const ofcScope = buildJurisdictionWhere(req.user!, 'u', filters);
    const ofcClauses = ["r.slug = 'police-officer'", ...ofcScope.clauses];
    const ofcWhere = `WHERE ${ofcClauses.join(' AND ')}`;
    const stationScope = buildJurisdictionWhereWithColumns(
      req.user!,
      {
        districtId: 'd.id',
        divisionId: 'dv.id',
        subDivisionId: 'sd.id',
        circleId: 'c.id',
        policeStationId: 'ps.id',
      },
      filters
    );
    const stationWhereSql = stationScope.clauses.length
      ? `WHERE ${stationScope.clauses.join(' AND ')}`
      : '';

    const yearFilterParams = year ? [year] : [];

    const [
      incStats,
      opStats,
      agStats,
      ofcStats,
      categoryRows,
      stationRows,
      mapIncidentRows,
      weeklyIncRows,
      weeklyOpRows,
      monthlyIncRows,
      monthlyOpRows,
      officerWorkloadRows,
    ] = await Promise.all([
      queryOne<RowDataPacket>(
        `SELECT
          COUNT(*) AS totalIncidents,
          SUM(CASE WHEN i.assigned_type = 'None' OR i.status = 'Pending' THEN 1 ELSE 0 END) AS unassigned,
          SUM(CASE WHEN i.status = 'Assigned' THEN 1 ELSE 0 END) AS assigned,
          SUM(CASE WHEN i.status = 'In Progress' THEN 1 ELSE 0 END) AS inProgress,
          SUM(CASE WHEN i.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
          SUM(CASE WHEN i.status = 'Escalated' THEN 1 ELSE 0 END) AS escalated,
          SUM(CASE WHEN i.priority IN ('Critical', 'High') THEN 1 ELSE 0 END) AS highCriticalPriority,
          SUM(CASE WHEN i.priority = 'Medium' THEN 1 ELSE 0 END) AS mediumPriority,
          SUM(CASE WHEN i.priority = 'Low' THEN 1 ELSE 0 END) AS lowPriority
         FROM incidents i ${incWhere}`,
        incParams
      ),
      queryOne<RowDataPacket>(
        `SELECT
          COUNT(*) AS operationsCreated,
          SUM(CASE WHEN o.status IN ('Approved', 'Ongoing') THEN 1 ELSE 0 END) AS activeOps,
          (SELECT COUNT(*) FROM operation_reports r
           INNER JOIN operations o2 ON o2.id = r.operation_id
           ${opWhere.replace(/\bo\./g, 'o2.')}) AS completedReports,
          (SELECT COUNT(*) FROM operation_agents oa
           INNER JOIN operations o3 ON o3.id = oa.operation_id
           ${opWhere.replace(/\bo\./g, 'o3.')}) AS totalRegSlots,
          (SELECT SUM(CASE WHEN oa.attendance_status = 'Present' THEN 1 ELSE 0 END) FROM operation_agents oa
           INNER JOIN operations o4 ON o4.id = oa.operation_id
           ${opWhere.replace(/\bo\./g, 'o4.')}) AS totalPresent
         FROM operations o ${opWhere}`,
        [...opParams, ...opParams, ...opParams, ...opParams]
      ),
      queryOne<RowDataPacket>(
        `SELECT
          COUNT(*) AS totalAgents,
          SUM(CASE WHEN a.status = 'Active' THEN 1 ELSE 0 END) AS activeAgents,
          SUM(CASE WHEN a.nomination_status = 'Nominated' THEN 1 ELSE 0 END) AS pendingNominations,
          SUM(CASE WHEN a.nomination_status = 'Approved' THEN 1 ELSE 0 END) AS approvedNominations
         FROM agents a ${agWhere}`,
        agParams
      ),
      queryOne<RowDataPacket>(
        `SELECT COUNT(*) AS totalOfficers,
                SUM(CASE WHEN u.is_active = 1 THEN 1 ELSE 0 END) AS activeOfficers
         FROM users u
         INNER JOIN roles r ON r.id = u.role_id
         ${ofcWhere}`,
        ofcScope.params
      ),
      queryRows<RowDataPacket>(
        `SELECT ic.id, ic.name, COUNT(i.id) AS count
         FROM incident_categories ic
         LEFT JOIN incidents i ON i.category_id = ic.id
           ${incClauses.length ? `AND ${incClauses.join(' AND ')}` : ''}
         GROUP BY ic.id, ic.name
         ORDER BY count DESC, ic.name ASC
         LIMIT 5`,
        incParams
      ),
      queryRows<RowDataPacket>(
        `SELECT ps.*, c.name AS circleName, sd.name AS subDivisionName,
                dv.name AS divisionName, d.name AS districtName,
                COUNT(i.id) AS count,
                AVG(i.latitude) AS avgLat,
                AVG(i.longitude) AS avgLng
         FROM police_stations ps
         INNER JOIN circles c ON c.id = ps.circle_id
         INNER JOIN sub_divisions sd ON sd.id = c.sub_division_id
         INNER JOIN divisions dv ON dv.id = sd.division_id
         INNER JOIN districts d ON d.id = dv.district_id
         LEFT JOIN incidents i ON i.police_station_id = ps.id
           ${incClauses.length ? `AND ${incClauses.join(' AND ')}` : ''}
         ${stationWhereSql}
         GROUP BY ps.id, c.name, sd.name, dv.name, d.name
         ORDER BY count DESC, ps.name ASC`,
        [...incParams, ...stationScope.params]
      ),
      queryRows<RowDataPacket>(
        `SELECT i.id, i.incident_code AS incidentCode, i.title, i.priority, i.status,
                i.incident_date AS incidentDate, i.exact_location AS exactLocation,
                i.latitude, i.longitude,
                i.police_station_id AS policeStationId, ps.name AS policeStationName,
                ic.name AS categoryName
         FROM incidents i
         INNER JOIN police_stations ps ON ps.id = i.police_station_id
         INNER JOIN incident_categories ic ON ic.id = i.category_id
         ${incWhere}
         ORDER BY i.reported_at DESC, i.id DESC
         LIMIT 300`,
        incParams
      ),
      queryRows<RowDataPacket>(
        `SELECT DATE_FORMAT(DATE_SUB(i.incident_date, INTERVAL WEEKDAY(i.incident_date) DAY), '%Y-%m-%d') AS weekStart,
                COUNT(*) AS incidents,
                SUM(CASE WHEN i.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
         FROM incidents i
         ${incWhere}
         GROUP BY weekStart
         ORDER BY weekStart ASC`,
        incParams
      ),
      queryRows<RowDataPacket>(
        `SELECT DATE_FORMAT(DATE_SUB(o.operation_date, INTERVAL WEEKDAY(o.operation_date) DAY), '%Y-%m-%d') AS weekStart,
                COUNT(*) AS operations
         FROM operations o
         ${opWhere}
         GROUP BY weekStart
         ORDER BY weekStart ASC`,
        opParams
      ),
      queryRows<RowDataPacket>(
        `SELECT DATE_FORMAT(i.incident_date, '%Y-%m') AS ym,
                COUNT(*) AS incidents,
                SUM(CASE WHEN i.status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
         FROM incidents i
         ${incWhere}
         GROUP BY ym
         ORDER BY ym ASC`,
        incParams
      ),
      queryRows<RowDataPacket>(
        `SELECT DATE_FORMAT(o.operation_date, '%Y-%m') AS ym,
                COUNT(*) AS operations
         FROM operations o
         ${opWhere}
         GROUP BY ym
         ORDER BY ym ASC`,
        opParams
      ),
      queryRows<RowDataPacket>(
        `SELECT u.id, u.user_code AS userCode, u.full_name AS fullName,
                u.rank_title AS rankTitle, ps.name AS policeStationName,
                u.is_active AS isActive,
                COALESCE(inc.assignedCount, 0) AS assignedIncidents,
                COALESCE(inc.activeCount, 0) AS activeIncidents,
                COALESCE(inc.resolvedCount, 0) AS resolvedIncidents,
                COALESCE(ops.opsCount, 0) AS operationsLed,
                COALESCE(ops.activeOpsCount, 0) AS activeOperations
         FROM users u
         INNER JOIN roles r ON r.id = u.role_id
         LEFT JOIN police_stations ps ON ps.id = u.police_station_id
         LEFT JOIN (
           SELECT ia.assignee_user_id AS userId,
                  COUNT(DISTINCT i.id) AS assignedCount,
                  COUNT(DISTINCT CASE WHEN i.status <> 'Resolved' THEN i.id END) AS activeCount,
                  COUNT(DISTINCT CASE WHEN i.status = 'Resolved' THEN i.id END) AS resolvedCount
           FROM incident_assignments ia
           INNER JOIN incidents i ON i.id = ia.incident_id
           WHERE ia.assignee_type = 'Police Officer'
             ${year ? 'AND YEAR(i.incident_date) = ?' : ''}
           GROUP BY ia.assignee_user_id
         ) inc ON inc.userId = u.id
         LEFT JOIN (
           SELECT o.created_by_user_id AS userId,
                  COUNT(*) AS opsCount,
                  SUM(CASE WHEN o.status IN ('Pending Approval', 'Approved', 'Ongoing') THEN 1 ELSE 0 END) AS activeOpsCount
           FROM operations o
           ${year ? 'WHERE YEAR(o.operation_date) = ?' : ''}
           GROUP BY o.created_by_user_id
         ) ops ON ops.userId = u.id
         ${ofcWhere}
         ORDER BY (COALESCE(inc.activeCount, 0) + COALESCE(ops.activeOpsCount, 0)) DESC,
                  (COALESCE(inc.assignedCount, 0) + COALESCE(ops.opsCount, 0)) DESC,
                  u.full_name ASC
         LIMIT 8`,
        [...yearFilterParams, ...yearFilterParams, ...ofcScope.params]
      ),
    ]);

    const totalSlots = Number(opStats?.totalRegSlots || 0);
    const totalPresent = Number(opStats?.totalPresent || 0);
    const attendanceRate = totalSlots > 0 ? Math.round((totalPresent / totalSlots) * 100) : 0;

    const maxStationCount = Math.max(1, ...stationRows.map((s) => Number(s.count || 0)));
    const stationCoordsMap = new Map<number, { latitude: number; longitude: number }>();

    const zones = stationRows.map((s) => {
      const cnt = Number(s.count || 0);
      const ratio = cnt / maxStationCount;
      const level = cnt === 0 ? 'Low' : ratio >= 0.66 ? 'High' : ratio >= 0.33 ? 'Medium' : 'Low';
      const rawLat = s.latitude ?? s.avgLat ?? null;
      const rawLng = s.longitude ?? s.avgLng ?? null;
      const latitude = rawLat !== null && rawLat !== undefined ? Number(rawLat) : null;
      const longitude = rawLng !== null && rawLng !== undefined ? Number(rawLng) : null;

      if (latitude !== null && longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude)) {
        stationCoordsMap.set(Number(s.id), { latitude, longitude });
      }

      return {
        policeStationId: Number(s.id),
        name: s.name,
        code: s.code,
        address: s.address ?? null,
        circleName: s.circleName,
        subDivisionName: s.subDivisionName,
        divisionName: s.divisionName,
        districtName: s.districtName,
        latitude,
        longitude,
        count: cnt,
        level,
      };
    });

    const mapIncidents = mapIncidentRows
      .map((inc) => {
        const hasExact =
          inc.latitude !== null &&
          inc.latitude !== undefined &&
          inc.longitude !== null &&
          inc.longitude !== undefined;
        const fallback = stationCoordsMap.get(Number(inc.policeStationId));
        const latitude = hasExact ? Number(inc.latitude) : fallback?.latitude ?? null;
        const longitude = hasExact ? Number(inc.longitude) : fallback?.longitude ?? null;

        if (latitude === null || longitude === null || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          return null;
        }

        return {
          id: Number(inc.id),
          incidentCode: String(inc.incidentCode),
          title: String(inc.title),
          priority: String(inc.priority),
          status: String(inc.status),
          incidentDate: String(inc.incidentDate),
          exactLocation: String(inc.exactLocation),
          categoryName: String(inc.categoryName),
          policeStationId: Number(inc.policeStationId),
          policeStationName: String(inc.policeStationName),
          latitude,
          longitude,
          isApproximate: !hasExact,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    res.json({
      success: true,
      data: {
        kpis: {
          totalIncidents: Number(incStats?.totalIncidents || 0),
          unassigned: Number(incStats?.unassigned || 0),
          assigned: Number(incStats?.assigned || 0),
          inProgress: Number(incStats?.inProgress || 0),
          activeOps: Number(opStats?.activeOps || 0),
          pendingNominations: Number(agStats?.pendingNominations || 0),
          resolved: Number(incStats?.resolved || 0),
          escalated: Number(incStats?.escalated || 0),
        },
        priorityAndForce: {
          highCritical: Number(incStats?.highCriticalPriority || 0),
          medium: Number(incStats?.mediumPriority || 0),
          low: Number(incStats?.lowPriority || 0),
          activeAgents: Number(agStats?.activeAgents || 0),
          totalAgents: Number(agStats?.totalAgents || 0),
          activeOfficers: Number(ofcStats?.activeOfficers || 0),
          totalOfficers: Number(ofcStats?.totalOfficers || 0),
        },
        operationsSummary: {
          operationsCreated: Number(opStats?.operationsCreated || 0),
          completedReports: Number(opStats?.completedReports || 0),
          nominatedAgents: Number(agStats?.pendingNominations || 0),
          approvedAgents: Number(agStats?.activeAgents || 0),
          attendanceRate,
        },
        categories: categoryRows.map((c) => ({
          id: c.id,
          name: c.name,
          count: Number(c.count || 0),
        })),
        zones,
        mapIncidents,
        activityTrend: {
          weekly: buildWeeklySeries(weeklyIncRows, weeklyOpRows, year),
          monthly: buildMonthlySeries(monthlyIncRows, monthlyOpRows, year),
        },
        officerWorkload: officerWorkloadRows.map((row) => {
          const activeIncidents = Number(row.activeIncidents || 0);
          const resolvedIncidents = Number(row.resolvedIncidents || 0);
          const assignedIncidents = Number(row.assignedIncidents || 0);
          const operationsLed = Number(row.operationsLed || 0);
          const activeOperations = Number(row.activeOperations || 0);
          const activeTasks = activeIncidents + activeOperations;
          const totalLoad = assignedIncidents + operationsLed;
          const loadLevel = activeTasks >= 4 ? 'High' : activeTasks >= 2 ? 'Moderate' : 'Light';
          return {
            id: Number(row.id),
            userCode: String(row.userCode),
            fullName: String(row.fullName),
            rankTitle: row.rankTitle ? String(row.rankTitle) : null,
            policeStationName: row.policeStationName ? String(row.policeStationName) : null,
            isActive: Boolean(row.isActive),
            assignedIncidents,
            activeIncidents,
            resolvedIncidents,
            operationsLed,
            activeOperations,
            totalLoad,
            loadLevel,
          };
        }),
      },
    });
  })
);

export default router;
