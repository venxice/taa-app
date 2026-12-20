-- Remove placeholder officials from the live directory. The poster roster is
-- stored separately under its documented 2023–2025 term.
DELETE FROM `Official`
WHERE LOWER(COALESCE(`email`, '')) LIKE 'demo.%@example.com'
   OR LOWER(COALESCE(`firstName`, '')) LIKE 'demo %'
   OR (`firstName` = 'Rafael' AND `lastName` = 'Cruz')
   OR (`firstName` = 'Rosalinda' AND `lastName` = 'Mendoza')
   OR (`firstName` = 'Fernando' AND `lastName` = 'Lim')
   OR (`firstName` = 'Teresita' AND `lastName` = 'Garcia')
   OR (`firstName` = 'Alfredo' AND `lastName` = 'Navarro')
   OR (`firstName` = 'Lourdes' AND `lastName` = 'Reyes')
   OR (`firstName` = 'Roberto' AND `lastName` = 'Villanueva');
