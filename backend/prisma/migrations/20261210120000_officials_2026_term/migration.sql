-- The subdivision confirmed that the officers on the 2023–2025 poster also
-- serve during 2026. Preserve the historical term and add current-term rows.
INSERT INTO `Official` (
  `id`, `firstName`, `middleName`, `lastName`, `suffix`, `position`,
  `positionOrder`, `termFrom`, `termTo`, `isActive`, `contactNumber`,
  `email`, `address`, `avatar`, `createdById`, `createdAt`, `updatedAt`
)
SELECT UUID(), roster.firstName, roster.middleName, roster.lastName, '', roster.position,
       roster.positionOrder, '2026-01-01 00:00:00.000', '2026-12-31 23:59:59.999', true,
       roster.contactNumber, '', roster.address, roster.avatar, admin.id, NOW(3), NOW(3)
FROM (
  SELECT 'Joel' AS firstName, '' AS middleName, 'Belgica' AS lastName, 'President' AS position, 1 AS positionOrder,
         '09178030338' AS contactNumber, 'Blk 6 Lot 10 Diamond St.' AS address,
         'https://taa-app.vercel.app/officials/joel-belgica.jpg' AS avatar
  UNION ALL SELECT 'Teresita', 'Baby', 'Amado', 'Vice President', 2, '09776762780', 'No. 13 Ruby St.',
         'https://taa-app.vercel.app/officials/teresita-amado.jpg'
  UNION ALL SELECT 'John', 'Gilbert', 'Ora''a', 'Secretary', 3, '09173387162', 'No. 5 Ruby St.',
         'https://taa-app.vercel.app/officials/john-gilbert-oraa.jpg'
  UNION ALL SELECT 'Teresita', 'Leslie', 'Cho', 'Treasurer', 4, '09616418151', '#16 Diamond St.',
         'https://taa-app.vercel.app/officials/teresita-leslie-cho.jpg'
  UNION ALL SELECT 'Romvick', '', 'Ricafort', 'Auditor', 5, '09178803411', '49D Diamond St.',
         'https://taa-app.vercel.app/officials/romvick-ricafort.jpg'
  UNION ALL SELECT 'Aris', '', 'Aguila', 'Director', 6, '09664902279', '#36 Diamond St.',
         'https://taa-app.vercel.app/officials/aris-aguila.jpg'
  UNION ALL SELECT 'Ricardo', 'Bobby', 'Cui', 'Sitio Chairman', 7, '09506137676', 'B5 L3 Pollux St., Crestview Subd.',
         'https://taa-app.vercel.app/officials/ricardo-bobby-cui.jpg'
) AS roster
CROSS JOIN (SELECT `id` FROM `User` WHERE `role` = 'admin' ORDER BY `createdAt` LIMIT 1) AS admin
WHERE NOT EXISTS (
  SELECT 1 FROM `Official` existing
  WHERE BINARY existing.`firstName` = BINARY roster.firstName
    AND BINARY existing.`lastName` = BINARY roster.lastName
    AND BINARY existing.`position` = BINARY roster.position
    AND existing.`termFrom` = '2026-01-01 00:00:00.000'
);
