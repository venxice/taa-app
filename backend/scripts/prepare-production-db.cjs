// Apply pending production migrations only when the existing database matches
// the checked-in baseline. This supports databases created before Prisma
// migration history was introduced without accidentally recreating live tables.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { PrismaClient } = require('@prisma/client');

require('dotenv').config();

const baselineName = '20261030000000_baseline';
const baselineSqlPath = path.join(
  process.cwd(),
  'prisma',
  'migrations',
  baselineName,
  'migration.sql'
);
const prismaCli = path.join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');

function runPrisma(args) {
  const result = spawnSync(process.execPath, [prismaCli, ...args], {
    cwd: process.cwd(),
    env: process.env,
    encoding: 'utf8',
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  return result.status === 0;
}

async function migrationApplied(prisma, name) {
  try {
    const rows = await prisma.$queryRawUnsafe(
      'SELECT finished_at AS finishedAt, rolled_back_at AS rolledBackAt FROM `_prisma_migrations` WHERE migration_name = ?',
      name
    );
    return rows.some((row) => row.finishedAt && !row.rolledBackAt);
  } catch {
    return false;
  }
}

/** Resolve a migration as applied; another instance may have won the race. */
async function resolveApplied(prisma, name) {
  if (runPrisma(['migrate', 'resolve', '--applied', name, '--schema', 'prisma/schema.prisma'])) {
    return true;
  }
  return migrationApplied(prisma, name);
}

/**
 * Retry only the known officials migration failure caused by mixed collations.
 * Its single INSERT statement failed before writing rows; mark that failed
 * attempt rolled back so Prisma can apply the corrected BINARY comparisons.
 */
async function recoverOfficialsCollationFailure(prisma) {
  const migrationName = '20261210120000_officials_2026_term';
  try {
    const rows = await prisma.$queryRawUnsafe(
      'SELECT finished_at AS finishedAt, rolled_back_at AS rolledBackAt, logs FROM `_prisma_migrations` WHERE migration_name = ?',
      migrationName
    );
    const failed = rows.find((row) => !row.finishedAt && !row.rolledBackAt);
    if (!failed) return;

    const logs = String(failed.logs || '');
    if (!logs.includes('Illegal mix of collations')) {
      console.error(`Migration ${migrationName} failed for an unexpected reason; manual recovery is required.`);
      return;
    }

    console.log(`Recovering the known collation failure for ${migrationName}.`);
    if (!runPrisma(['migrate', 'resolve', '--rolled-back', migrationName, '--schema', 'prisma/schema.prisma'])) {
      console.error(`Could not mark ${migrationName} rolled back; pending migrations were not run.`);
    }
  } catch (error) {
    console.error('Could not check for a failed officials migration; pending migrations were not run.', error);
  }
}

async function safeExecute(prisma, sql, ignoreCodes) {
  try {
    await prisma.$executeRawUnsafe(sql);
  } catch (error) {
    const code = error?.meta?.code;
    if (!ignoreCodes.includes(code)) throw error;
  }
}

function baselineSchema(sql) {
  const tables = new Map();
  const tablePattern = /CREATE TABLE `([^`]+)` \(([\s\S]*?)\) DEFAULT/g;
  for (const match of sql.matchAll(tablePattern)) {
    const [, tableName, body] = match;
    const columns = [...body.matchAll(/^\s+`([^`]+)`\s+/gm)].map((column) => column[1]);
    tables.set(tableName, new Set(columns));
  }
  return tables;
}

async function main() {
  if (!fs.existsSync(baselineSqlPath)) {
    console.error('Production migration check skipped: baseline migration is missing.');
    return;
  }

  const prisma = new PrismaClient();
  try {
    const tableRows = await prisma.$queryRawUnsafe(
      'SELECT TABLE_NAME AS tableName FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()'
    );
    const databaseTables = new Set(tableRows.map((row) => row.tableName));
    const expected = baselineSchema(fs.readFileSync(baselineSqlPath, 'utf8'));

    if (expected.size === 0) {
      console.error('Production migration check skipped: baseline schema could not be parsed.');
      return;
    }

    const missingTables = [...expected.keys()].filter((name) => !databaseTables.has(name));
    if (databaseTables.size > 0 && missingTables.length > 0) {
      console.error(
        `Production migrations skipped: database does not match baseline (missing tables: ${missingTables.join(', ')}).`
      );
      return;
    }

    if (databaseTables.size > 0) {
      const columnRows = await prisma.$queryRawUnsafe(
        'SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()'
      );
      const databaseColumns = new Map();
      for (const row of columnRows) {
        if (!databaseColumns.has(row.tableName)) databaseColumns.set(row.tableName, new Set());
        databaseColumns.get(row.tableName).add(row.columnName);
      }

      const missingColumns = [];
      for (const [table, columns] of expected) {
        for (const column of columns) {
          if (!databaseColumns.get(table)?.has(column)) missingColumns.push(`${table}.${column}`);
        }
      }
      if (missingColumns.length > 0) {
        console.error(
          `Production migrations skipped: database does not match baseline (missing columns: ${missingColumns.join(', ')}).`
        );
        return;
      }
    }

    let migrationRows = [];
    if (databaseTables.has('_prisma_migrations')) {
      migrationRows = await prisma.$queryRawUnsafe(
        'SELECT migration_name AS migrationName, finished_at AS finishedAt, rolled_back_at AS rolledBackAt FROM _prisma_migrations'
      );
    }

    const baselineApplied = migrationRows.some(
      (row) => row.migrationName === baselineName && row.finishedAt && !row.rolledBackAt
    );
    if (!baselineApplied && databaseTables.size > 0) {
      console.log('Existing database matches the schema baseline; recording baseline migration history.');
      if (!(await resolveApplied(prisma, baselineName))) {
        console.error('Could not record the baseline migration; pending migrations were not run.');
        return;
      }
    }

    const sessionMigration = '20261031000000_sessions_and_payment_reference_history';
    const sessionMigrationApplied = migrationRows.some(
      (row) => row.migrationName === sessionMigration && row.finishedAt && !row.rolledBackAt
    );
    if (!sessionMigrationApplied && databaseTables.size > 0) {
      const userColumns = databaseTables.has('User')
        ? await prisma.$queryRawUnsafe(
            "SELECT COLUMN_NAME AS columnName FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'User' AND COLUMN_NAME = 'tokenVersion'"
          )
        : [];
      if (userColumns.length > 0 || databaseTables.has('PaymentReference')) {
        console.error(
          'Production migrations skipped: session/payment schema is partially present; manual reconciliation is required.'
        );
        return;
      }
    }

    // The announcement-history migration can be left in a failed state if a
    // deployment is interrupted. Reconcile it idempotently so Prisma can move on.
    const announcementMigration = '20261130000000_announcement_history';
    const announcementApplied = migrationRows.some(
      (row) => row.migrationName === announcementMigration && row.finishedAt && !row.rolledBackAt
    );
    if (!announcementApplied && databaseTables.size > 0) {
      const announcementTable = [...databaseTables].find((name) => name.toLowerCase() === 'announcement');
      const userTable = [...databaseTables].find((name) => name.toLowerCase() === 'user');
      if (!announcementTable || !userTable) {
        console.error(
          'Production migrations skipped: announcement/user tables are missing; manual reconciliation is required.'
        );
        return;
      }

      const columns = await prisma.$queryRawUnsafe(
        'SELECT COLUMN_NAME AS columnName FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
        announcementTable
      );
      const columnNames = new Set(columns.map((row) => row.columnName));

      if (!columnNames.has('isArchived')) {
        await safeExecute(
          prisma,
          `ALTER TABLE \`${announcementTable}\` ADD COLUMN \`isArchived\` BOOLEAN NOT NULL DEFAULT false`,
          ['1060']
        );
      }
      if (!columnNames.has('archivedAt')) {
        await safeExecute(
          prisma,
          `ALTER TABLE \`${announcementTable}\` ADD COLUMN \`archivedAt\` DATETIME(3) NULL`,
          ['1060']
        );
      }
      if (!columnNames.has('archivedById')) {
        await safeExecute(
          prisma,
          `ALTER TABLE \`${announcementTable}\` ADD COLUMN \`archivedById\` VARCHAR(191) NULL`,
          ['1060']
        );
      }

      const indexes = await prisma.$queryRawUnsafe(
        'SELECT INDEX_NAME AS indexName FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?',
        announcementTable,
        'Announcement_isArchived_idx'
      );
      if (indexes.length === 0) {
        await safeExecute(
          prisma,
          `CREATE INDEX \`Announcement_isArchived_idx\` ON \`${announcementTable}\` (\`isArchived\`)`,
          ['1061']
        );
      }

      const foreignKeys = await prisma.$queryRawUnsafe(
        'SELECT CONSTRAINT_NAME AS constraintName FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL',
        announcementTable,
        'archivedById'
      );
      if (foreignKeys.length === 0) {
        await safeExecute(
          prisma,
          `ALTER TABLE \`${announcementTable}\` ADD CONSTRAINT \`Announcement_archivedById_fkey\` FOREIGN KEY (\`archivedById\`) REFERENCES \`${userTable}\`(\`id\`) ON DELETE SET NULL ON UPDATE CASCADE`,
          ['1005', '1061']
        );
      }

      const finalColumns = new Set(
        (
          await prisma.$queryRawUnsafe(
            'SELECT COLUMN_NAME AS columnName FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
            announcementTable
          )
        ).map((row) => row.columnName)
      );
      const finalIndexes = await prisma.$queryRawUnsafe(
        'SELECT INDEX_NAME AS indexName FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?',
        announcementTable,
        'Announcement_isArchived_idx'
      );
      const finalForeignKeys = await prisma.$queryRawUnsafe(
        'SELECT CONSTRAINT_NAME AS constraintName FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? AND REFERENCED_TABLE_NAME IS NOT NULL',
        announcementTable,
        'archivedById'
      );
      const missing = [
        ...['isArchived', 'archivedAt', 'archivedById'].filter((column) => !finalColumns.has(column)),
        ...(finalIndexes.length === 0 ? ['Announcement_isArchived_idx'] : []),
        ...(finalForeignKeys.length === 0 ? ['Announcement_archivedById_fkey'] : []),
      ];
      if (missing.length > 0) {
        throw new Error(`Announcement history reconciliation incomplete: ${missing.join(', ')}`);
      }

      console.log('Recording announcement history migration as applied after reconciliation.');
      if (!(await resolveApplied(prisma, announcementMigration))) {
        console.error('Could not record the announcement history migration; pending migrations were not run.');
        return;
      }
    }

    await recoverOfficialsCollationFailure(prisma);

    console.log('Applying pending production migrations.');
    if (!runPrisma(['migrate', 'deploy', '--schema', 'prisma/schema.prisma'])) {
      console.error('Pending production migrations did not complete; application startup will continue.');
    }
  } catch (error) {
    console.error('Production migration check failed; application startup will continue.', error);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error('Production migration preparation failed; application startup will continue.', error);
});
