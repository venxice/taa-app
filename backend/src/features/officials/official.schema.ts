// ============================================================
// Official Validation Schemas
// ============================================================
import { z } from 'zod';

// Keep in sync with shared/officials.ts
export const OFFICIAL_POSITIONS = [
  'President',
  'Vice President',
  'Secretary',
  'Treasurer',
  'Auditor',
  'Director',
  'Sitio Chairman',
] as const;

const optionalDate = z.union([z.literal(''), z.null(), z.coerce.date()]).optional();
const optionalAvatar = z.union([z.string().url('Avatar must be a valid URL'), z.literal(''), z.null()]).optional();

export const createOfficialSchema = z.object({
  body: z.object({
    firstName: z.string().min(1, 'First name is required').max(100),
    middleName: z.string().max(100).optional(),
    lastName: z.string().min(1, 'Last name is required').max(100),
    suffix: z.string().max(20).optional(),
    position: z.enum(OFFICIAL_POSITIONS, {
      errorMap: () => ({ message: 'Choose a valid position' }),
    }),
    positionOrder: z.coerce.number().int().min(0).optional().default(0),
    // null / '' must stay empty dates — z.coerce.date() would turn null into 1970
    termFrom: optionalDate,
    termTo: optionalDate,
    isActive: z.boolean().optional().default(true),
    contactNumber: z.string().max(20).optional(),
    email: z.string().email().optional().or(z.literal('')),
    address: z.string().max(500).optional(),
    avatar: optionalAvatar,
  }),
});

export const updateOfficialSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: createOfficialSchema.shape.body.partial(),
});
