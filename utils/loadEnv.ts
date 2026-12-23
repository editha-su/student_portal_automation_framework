// Loads the same env file playwright.config.ts uses, for the scripts in scripts/.
import path from 'path';
import dotenv from 'dotenv';
import { ROOT } from './caseStore';

dotenv.config({
  path: path.resolve(ROOT, process.env.ENV_FILE || 'data/credentials/.env.credentials'),
  quiet: true
});
