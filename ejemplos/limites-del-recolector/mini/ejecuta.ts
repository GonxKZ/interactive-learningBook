// node ejecuta.ts programa.l [con-prisa.ts | guarda-textos.ts] [--estres] [--cuenta]
import { readFileSync } from 'node:fs';
import { compila } from './compilador.ts';
import { ConPrisa } from './con-prisa.ts';
import { GuardaTextos } from './guarda-textos.ts';
import { leer } from './leer.ts';
import { MaquinaQueRecoge } from './recolector.ts';

const [archivo = '', ...ajustes] = process.argv.slice(2);
const modulo = compila(leer(readFileSync(archivo, 'utf8')));
const Cual = ajustes.includes('con-prisa.ts')
  ? ConPrisa
  : ajustes.includes('guarda-textos.ts')
    ? GuardaTextos
    : MaquinaQueRecoge;
const maquina = new Cual(modulo);
maquina.estres = ajustes.includes('--estres');
if (ajustes.includes('--cuenta')) maquina.cuenta = console.log;
try {
  maquina.carga();
  maquina.llama('principal');
} catch (error) {
  const { linea } = maquina.sitio;
  const que = error instanceof Error ? error.message : '';
  console.log(`se rompe en la línea ${linea}: ${que}`);
}
