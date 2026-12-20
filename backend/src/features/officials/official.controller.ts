// ============================================================
// Official Controller - HOA officials CRUD
// ============================================================
import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';

import { prisma } from '../../config/prisma';
import { deleteUploadFile, normalizeOfficialImage } from '../../config/upload';
import { ApiError } from '../../utils/ApiError';
import { sendSuccess } from '../../utils/response';
import type {   createOfficialSchema,
  updateOfficialSchema,
 } from "./official.schema";
import type { z } from "zod";

type CreateInput = z.input<typeof createOfficialSchema>['body'];
type UpdateInput = z.input<typeof updateOfficialSchema>['body'];

export const officialController = {
  // GET /api/officials?active=&search=&year=
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { active, search, year } = req.query;

      const where: Prisma.OfficialWhereInput = {};
      if (active === 'true') where.isActive = true;
      else if (active === 'false') where.isActive = false;

      // A term belongs to a year if it overlaps that year. Officials without
      // dates appear in every year's directory.
      const parsedYear = Number.parseInt(String(year ?? ''), 10);
      if (Number.isFinite(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100) {
        const start = new Date(Date.UTC(parsedYear, 0, 1));
        const end = new Date(Date.UTC(parsedYear + 1, 0, 1));
        where.AND = [
          { OR: [{ termFrom: null }, { termFrom: { lt: end } }] },
          { OR: [{ termTo: null }, { termTo: { gte: start } }] },
        ];
      }

      if (search) {
        const term = String(search).trim();
        where.OR = [
          { firstName: { contains: term } },
          { lastName: { contains: term } },
          { position: { contains: term } },
        ];
      }

      const officials = await prisma.official.findMany({
        where,
        orderBy: [{ positionOrder: 'asc' }, { createdAt: 'desc' }],
      });

      sendSuccess(res, { officials, total: officials.length });
    } catch (error) {
      next(error);
    }
  },

  // GET /api/officials/:id
  get: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const official = await prisma.official.findUnique({
        where: { id: req.params.id },
        include: {
          createdBy: { select: { id: true, firstName: true, lastName: true } },
        },
      });
      if (!official) throw ApiError.notFound('Official not found');
      sendSuccess(res, { official });
    } catch (error) {
      next(error);
    }
  },

  // POST /api/officials/upload - hoa_officer, admin (multipart, field "image")
  uploadImage: async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) throw ApiError.badRequest('Image file is required');
      const url = await normalizeOfficialImage(req.file);
      sendSuccess(res, { url }, 'Image uploaded', 201);
    } catch (error) {
      next(error);
    }
  },

  // POST /api/officials - hoa_officer, admin
  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as CreateInput;

      const official = await prisma.official.create({
        data: {
          firstName: body.firstName,
          middleName: body.middleName || '',
          lastName: body.lastName,
          suffix: body.suffix || '',
          position: body.position,
          positionOrder: body.positionOrder ?? 0,
          termFrom: body.termFrom ? new Date(body.termFrom) : null,
          termTo: body.termTo ? new Date(body.termTo) : null,
          isActive: body.isActive ?? true,
          contactNumber: body.contactNumber || '',
          email: body.email || '',
          address: body.address || '',
          avatar: body.avatar || '',
          createdById: req.user!.userId,
        },
      });

      sendSuccess(res, { official }, 'Official added', 201);
    } catch (error) {
      next(error);
    }
  },

  // PUT /api/officials/:id - hoa_officer, admin
  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await prisma.official.findUnique({
        where: { id: req.params.id },
      });
      if (!existing) throw ApiError.notFound('Official not found');

      const body = (req.body || {}) as UpdateInput;
      const data: Prisma.OfficialUpdateInput = {};

      const stringFields = [
        'firstName', 'middleName', 'lastName', 'suffix',
        'position', 'contactNumber', 'email', 'address',
      ] as const;
      for (const field of stringFields) {
        if (body[field] !== undefined) {
          (data as Record<string, unknown>)[field] = body[field];
        }
      }
      if (body.positionOrder !== undefined) data.positionOrder = body.positionOrder;
      if (body.isActive !== undefined) data.isActive = body.isActive;
      if (body.termFrom !== undefined) {
        data.termFrom = body.termFrom ? new Date(body.termFrom) : null;
      }
      if (body.termTo !== undefined) {
        data.termTo = body.termTo ? new Date(body.termTo) : null;
      }
      if (body.avatar !== undefined) {
        const nextAvatar = body.avatar || '';
        data.avatar = nextAvatar;
        if (existing.avatar && existing.avatar !== nextAvatar) {
          deleteUploadFile(existing.avatar);
        }
      }

      const official = await prisma.official.update({
        where: { id: existing.id },
        data,
      });

      sendSuccess(res, { official }, 'Official updated');
    } catch (error) {
      next(error);
    }
  },

  // DELETE /api/officials/:id - admin (officers can deactivate instead)
  remove: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await prisma.official.findUnique({
        where: { id: req.params.id },
      });
      if (!existing) throw ApiError.notFound('Official not found');

      await prisma.official.delete({ where: { id: existing.id } });
      sendSuccess(res, null, 'Official deleted');
    } catch (error) {
      next(error);
    }
  },
};
