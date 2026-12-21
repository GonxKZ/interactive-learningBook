/** `pnpm instantanea [--comprobar]`: véase `instantanea.ts`. */
import { parseArgs } from 'node:util';
import { instantanea } from './instantanea.ts';

const { values } = parseArgs({ options: { comprobar: { type: 'boolean', default: false } } });
const { codigo, lineas } = await instantanea({
  repositorio: process.cwd(),
  entorno: process.env,
  comprobar: values.comprobar,
});
for (const linea of lineas) (codigo === 0 ? console.log : console.error)(linea);
process.exitCode = codigo;
