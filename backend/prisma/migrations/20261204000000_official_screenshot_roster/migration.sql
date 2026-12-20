-- Replace the seeded sample officers with the officers shown on the
-- 2023–2025 TSHAI roster posters. Keep all unrelated official records.
DELETE FROM `Official`
WHERE (`firstName`, `lastName`) IN (
  ('Rafael', 'Cruz'),
  ('Rosalinda', 'Mendoza'),
  ('Fernando', 'Lim'),
  ('Teresita', 'Garcia'),
  ('Alfredo', 'Navarro'),
  ('Lourdes', 'Reyes'),
  ('Roberto', 'Villanueva')
);

INSERT INTO `Official` (
  `id`, `firstName`, `middleName`, `lastName`, `suffix`, `position`,
  `positionOrder`, `termFrom`, `termTo`, `isActive`, `contactNumber`,
  `email`, `address`, `avatar`, `createdById`, `createdAt`, `updatedAt`
)
VALUES
  (UUID(), 'Joel', '', 'Belgica', '', 'President', 1, '2023-01-01 00:00:00.000', '2025-12-31 00:00:00.000', false, '09178030338', '', 'Blk 6 Lot 10 Diamond St.', 'https://taa-app.vercel.app/officials/joel-belgica.jpg', (SELECT `id` FROM `User` WHERE `role` = 'admin' ORDER BY `createdAt` LIMIT 1), NOW(3), NOW(3)),
  (UUID(), 'Teresita', 'Baby', 'Amado', '', 'Vice President', 2, '2023-01-01 00:00:00.000', '2025-12-31 00:00:00.000', false, '09776762780', '', 'No. 13 Ruby St.', 'https://taa-app.vercel.app/officials/teresita-amado.jpg', (SELECT `id` FROM `User` WHERE `role` = 'admin' ORDER BY `createdAt` LIMIT 1), NOW(3), NOW(3)),
  (UUID(), 'John', 'Gilbert', 'Ora''a', '', 'Secretary', 3, '2023-01-01 00:00:00.000', '2025-12-31 00:00:00.000', false, '09173387162', '', 'No. 5 Ruby St.', 'https://taa-app.vercel.app/officials/john-gilbert-oraa.jpg', (SELECT `id` FROM `User` WHERE `role` = 'admin' ORDER BY `createdAt` LIMIT 1), NOW(3), NOW(3)),
  (UUID(), 'Teresita', 'Leslie', 'Cho', '', 'Treasurer', 4, '2023-01-01 00:00:00.000', '2025-12-31 00:00:00.000', false, '09616418151', '', '#16 Diamond St.', 'https://taa-app.vercel.app/officials/teresita-leslie-cho.jpg', (SELECT `id` FROM `User` WHERE `role` = 'admin' ORDER BY `createdAt` LIMIT 1), NOW(3), NOW(3)),
  (UUID(), 'Romvick', '', 'Ricafort', '', 'Auditor', 5, '2023-01-01 00:00:00.000', '2025-12-31 00:00:00.000', false, '09178803411', '', '49D Diamond St.', 'https://taa-app.vercel.app/officials/romvick-ricafort.jpg', (SELECT `id` FROM `User` WHERE `role` = 'admin' ORDER BY `createdAt` LIMIT 1), NOW(3), NOW(3)),
  (UUID(), 'Aris', '', 'Aguila', '', 'Director', 6, '2023-01-01 00:00:00.000', '2025-12-31 00:00:00.000', false, '09664902279', '', '#36 Diamond St.', 'https://taa-app.vercel.app/officials/aris-aguila.jpg', (SELECT `id` FROM `User` WHERE `role` = 'admin' ORDER BY `createdAt` LIMIT 1), NOW(3), NOW(3)),
  (UUID(), 'Ricardo', 'Bobby', 'Cui', '', 'Sitio Chairman', 7, '2023-01-01 00:00:00.000', '2025-12-31 00:00:00.000', false, '09506137676', '', 'B5 L3 Pollux St., Crestview Subd.', 'https://taa-app.vercel.app/officials/ricardo-bobby-cui.jpg', (SELECT `id` FROM `User` WHERE `role` = 'admin' ORDER BY `createdAt` LIMIT 1), NOW(3), NOW(3));
