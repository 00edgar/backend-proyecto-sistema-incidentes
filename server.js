import 'dotenv/config';
import { iniciar } from './src/servidor.js';

iniciar().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
