// ============================================================
// Seed - creates an admin and a sample resident
// Usage: npx tsx prisma/seed.ts
// ============================================================
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

if (process.env.NODE_ENV === 'production') {
  throw new Error('The demo seed is disabled in production. Use the secure admin bootstrap script instead.');
}

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('Admin123!', 10);
  const residentPassword = await bcrypt.hash('Resident123!', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    // Keep the documented local demo credentials valid when re-seeding.
    update: { password, status: 'verified' },
    create: {
      firstName: 'System',
      lastName: 'Administrator',
      username: 'admin',
      email: 'admin@teremil.local',
      password,
      role: 'admin',
      status: 'verified',
      verifiedAt: new Date(),
    },
  });

  const residentUser = await prisma.user.upsert({
    where: { username: 'resident' },
    update: { password: residentPassword, status: 'verified' },
    create: {
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      username: 'resident',
      email: 'resident@teremil.local',
      password: residentPassword,
      role: 'resident',
      status: 'verified',
      verifiedAt: new Date(),
      resident: {
        create: {
          email: 'resident@teremil.local',
          phone: '09171234567',
          street: 'Maharlika Street',
          barangay: 'Teremil',
          municipality: 'Santa Rosa',
        },
      },
    },
    include: { resident: true },
  });

  const officerUser = await prisma.user.upsert({
    where: { username: 'officer' },
    update: { password: residentPassword, status: 'verified' },
    create: {
      firstName: 'Maria',
      lastName: 'Santos',
      username: 'officer',
      email: 'officer@teremil.local',
      password: residentPassword,
      role: 'hoa_officer',
      status: 'verified',
      verifiedAt: new Date(),
    },
  });

  const demoOfficials = [
    ['Rafael', 'Cruz'],
    ['Rosalinda', 'Mendoza'],
    ['Fernando', 'Lim'],
    ['Teresita', 'Garcia'],
    ['Alfredo', 'Navarro'],
    ['Lourdes', 'Reyes'],
    ['Roberto', 'Villanueva'],
  ];
  for (const [firstName, lastName] of demoOfficials) {
    await prisma.official.deleteMany({ where: { firstName, lastName } });
  }

  const officials = [
    { firstName: 'Joel', lastName: 'Belgica', position: 'President', positionOrder: 1, contactNumber: '09178030338', address: 'Blk 6 Lot 10 Diamond St.', photo: 'joel-belgica' },
    { firstName: 'Teresita', middleName: 'Baby', lastName: 'Amado', position: 'Vice President', positionOrder: 2, contactNumber: '09776762780', address: 'No. 13 Ruby St.', photo: 'teresita-amado' },
    { firstName: 'John', middleName: 'Gilbert', lastName: "Ora'a", position: 'Secretary', positionOrder: 3, contactNumber: '09173387162', address: 'No. 5 Ruby St.', photo: 'john-gilbert-oraa' },
    { firstName: 'Teresita', middleName: 'Leslie', lastName: 'Cho', position: 'Treasurer', positionOrder: 4, contactNumber: '09616418151', address: '#16 Diamond St.', photo: 'teresita-leslie-cho' },
    { firstName: 'Romvick', lastName: 'Ricafort', position: 'Auditor', positionOrder: 5, contactNumber: '09178803411', address: '49D Diamond St.', photo: 'romvick-ricafort' },
    { firstName: 'Aris', lastName: 'Aguila', position: 'Director', positionOrder: 6, contactNumber: '09664902279', address: '#36 Diamond St.', photo: 'aris-aguila' },
    { firstName: 'Ricardo', middleName: 'Bobby', lastName: 'Cui', position: 'Sitio Chairman', positionOrder: 7, contactNumber: '09506137676', address: 'B5 L3 Pollux St., Crestview Subd.', photo: 'ricardo-bobby-cui' },
  ];
  for (const { photo, ...official } of officials) {
    const data = {
      ...official,
      termFrom: new Date('2023-01-01'),
      termTo: new Date('2025-12-31'),
      isActive: false,
      avatar: `https://taa-app.vercel.app/officials/${photo}.jpg`,
      createdById: admin.id,
    };
    const existing = await prisma.official.findFirst({
      where: {
        firstName: data.firstName,
        lastName: data.lastName,
        position: data.position,
        termFrom: data.termFrom,
      },
    });
    if (existing) {
      await prisma.official.update({ where: { id: existing.id }, data });
    } else {
      await prisma.official.create({ data });
    }
  }
  console.log(`  officials / ${officials.length} officers for the 2023–2025 term`);

  console.log('Seeded:');
  console.log(`  admin    / ${admin.username}  (password: Admin123!)`);
  console.log(`  officer  / ${officerUser.username}  (password: Resident123!)`);
  console.log(`  resident / ${residentUser.username}  (password: Resident123!)`);

  if (!residentUser.resident) {
    console.log('  (resident profile created)');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
