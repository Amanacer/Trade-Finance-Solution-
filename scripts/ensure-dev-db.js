import { existsSync } from 'node:fs';
import cds from '@sap/cds';

const databaseFile = 'db/trade-finance.sqlite';

if (process.env.NODE_ENV !== 'production' && !existsSync(databaseFile)) {
    const model = await cds.load('*');
    await cds.deploy(model).to(`sqlite:${databaseFile}`);
}
