// ============================================================
// Dashboard Controller - stats + chart data per role
// ============================================================
import { Request, Response, NextFunction } from 'express';

import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { sendSuccess } from '../../utils/response';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthBuckets(year: number) {
  return Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    label: MONTH_LABELS[i],
    total: 0,
    count: 0,
  }));
}

function paymentDate(p: { paymentDate: Date | null; createdAt: Date }) {
  return p.paymentDate ?? p.createdAt;
}

export const dashboardController = {
  // GET /api/dashboard
  stats: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const role = req.user!.role;
      const now = new Date();
      const currentYear = now.getFullYear();

      if (role === 'resident') {
        const resident = await prisma.resident.findUnique({
          where: { userId: req.user!.userId },
          select: { id: true },
        });

        const [announcements, myIncidents, myPayments, myIncidentRows, myPaymentRows] = await Promise.all([
          prisma.announcement.count({ where: { isPublished: true, isArchived: false } }),
          prisma.incident.count({ where: { reportedById: req.user!.userId } }),
          resident
            ? prisma.payment.count({
                where: { residentId: resident.id, status: { in: ['pending', 'overdue', 'rejected'] } },
              })
            : 0,
          prisma.incident.findMany({
            where: { reportedById: req.user!.userId },
            select: { status: true },
          }),
          resident
            ? prisma.payment.findMany({
                where: { residentId: resident.id },
                select: { status: true, amount: true, paymentDate: true, createdAt: true },
              })
            : Promise.resolve([]),
        ]);

        const paymentBreakdownMap: Record<string, { status: string; count: number; amount: number }> = {};
        for (const status of ['pending', 'confirmed', 'overdue', 'rejected']) {
          paymentBreakdownMap[status] = { status, count: 0, amount: 0 };
        }
        for (const p of myPaymentRows) {
          const row = paymentBreakdownMap[p.status] ?? (paymentBreakdownMap[p.status] = { status: p.status, count: 0, amount: 0 });
          row.count += 1;
          row.amount += Number(p.amount);
        }

        const incidentStatusMap: Record<string, number> = {};
        for (const status of ['pending', 'investigating', 'resolved', 'rejected']) incidentStatusMap[status] = 0;
        for (const i of myIncidentRows) incidentStatusMap[i.status] = (incidentStatusMap[i.status] ?? 0) + 1;

        const monthlyPaid = monthBuckets(currentYear);
        for (const p of myPaymentRows) {
          if (p.status !== 'confirmed') continue;
          const d = paymentDate(p);
          if (d.getUTCFullYear() !== currentYear) continue;
          const b = monthlyPaid[d.getUTCMonth()];
          b.total += Number(p.amount);
          b.count += 1;
        }

        return sendSuccess(res, {
          role,
          announcements,
          myIncidents,
          pendingPayments: myPayments,
          charts: {
            paymentBreakdown: Object.values(paymentBreakdownMap),
            incidentsByStatus: Object.entries(incidentStatusMap).map(([status, count]) => ({ status, count })),
            monthlyPaid,
            year: currentYear,
          },
        });
      }

      // Officer / Admin stats
      const start = new Date(Date.UTC(currentYear, 0, 1));
      const end = new Date(Date.UTC(currentYear + 1, 0, 1));

      const [
        pendingVerifications,
        announcements,
        openIncidents,
        pendingPayments,
        registeredUsers,
        activeOfficials,
        totalResidents,
        allPayments,
        incidentRows,
      ] = await Promise.all([
        prisma.user.count({ where: { status: 'pending' } }),
        prisma.announcement.count({ where: { isArchived: false } }),
        prisma.incident.count({ where: { status: { in: ['pending', 'investigating'] } } }),
        prisma.payment.count({ where: { status: 'pending', proofOfPayment: { not: null } } }),
        prisma.user.count(),
        prisma.official.count({ where: { isActive: true } }),
        prisma.resident.count(),
        prisma.payment.findMany({
          select: { status: true, amount: true, paymentDate: true, createdAt: true },
        }),
        prisma.incident.findMany({ select: { status: true, incidentType: true } }),
      ]);

      const paymentBreakdownMap: Record<string, { status: string; count: number; amount: number }> = {};
      for (const status of ['pending', 'confirmed', 'overdue', 'rejected']) {
        paymentBreakdownMap[status] = { status, count: 0, amount: 0 };
      }
      const monthlyCollections = monthBuckets(currentYear);
      let totalCollected = 0;

      for (const p of allPayments) {
        const row = paymentBreakdownMap[p.status] ?? (paymentBreakdownMap[p.status] = { status: p.status, count: 0, amount: 0 });
        row.count += 1;
        row.amount += Number(p.amount);
        if (p.status === 'confirmed') {
          totalCollected += Number(p.amount);
          const d = paymentDate(p);
          if (d >= start && d < end) {
            const b = monthlyCollections[d.getUTCMonth()];
            b.total += Number(p.amount);
            b.count += 1;
          }
        }
      }

      const incidentStatusMap: Record<string, number> = {};
      for (const status of ['pending', 'investigating', 'resolved', 'rejected']) incidentStatusMap[status] = 0;
      const incidentTypeMap: Record<string, number> = {};
      for (const i of incidentRows) {
        incidentStatusMap[i.status] = (incidentStatusMap[i.status] ?? 0) + 1;
        incidentTypeMap[i.incidentType] = (incidentTypeMap[i.incidentType] ?? 0) + 1;
      }

      sendSuccess(res, {
        role,
        pendingVerifications,
        announcements,
        openIncidents,
        pendingPayments,
        registeredUsers,
        activeOfficials,
        totalResidents,
        totalCollected,
        charts: {
          paymentBreakdown: Object.values(paymentBreakdownMap),
          incidentsByStatus: Object.entries(incidentStatusMap).map(([status, count]) => ({ status, count })),
          incidentTypes: Object.entries(incidentTypeMap)
            .map(([type, count]) => ({ type, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 8),
          monthlyCollections,
          year: currentYear,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  // Legacy list route (kept for route compatibility)
  list: async (_req: Request, res: Response, next: NextFunction) => {
    try {
      throw ApiError.notFound('Use GET /api/dashboard/stats');
    } catch (error) {
      next(error);
    }
  },
  get: async (_req: Request, res: Response, next: NextFunction) => {
    next(ApiError.notFound('Not found'));
  },
  create: async (_req: Request, res: Response, next: NextFunction) => {
    next(ApiError.notFound('Not found'));
  },
  update: async (_req: Request, res: Response, next: NextFunction) => {
    next(ApiError.notFound('Not found'));
  },
  remove: async (_req: Request, res: Response, next: NextFunction) => {
    next(ApiError.notFound('Not found'));
  },
};
