// node ejecuta.ts programa.l [--codigo] [--pasos] [--cuenta] [--gasto]
import { readFileSync } from 'node:fs';
import { desmonta } from './codigo.ts';
import type { Trozo } from './codigo.ts';
import { compila } from './compilador.ts';
import { leer } from './leer.ts';
import { Fallo, Maquina } from './maquina.ts';
import type { Valor } from './maquina.ts';

const [archivo = '', ...ajustes] = process.argv.slice(2);
const modulo = compila(leer(readFileSync(archivo, 'utf8')));

function ensena(trozo: Trozo): void {
  console.log(`${trozo.nombre || 'fn'}:`);
  for (const linea of desmonta(trozo)) console.log(linea);
  console.log();
}
function ensenaTodo(trozo: Trozo): void {
  for (const dentro of trozo.constantes)
    if (typeof dentro === 'object') ensenaTodo(dentro);
  if (!modulo.declaraciones.includes(trozo)) ensena(trozo);
}
if (ajustes.includes('--codigo')) {
  modulo.declaraciones.forEach(ensenaTodo);
  process.exit();
}

/** Una función lleva entre corchetes sus celdas: `→1` si la variable
 *  sigue en el lugar 1 de la pila, y el valor si ya no está. */
const enCorto = (valor: Valor): string => {
  if (valor === null) return 'nada';
  if (typeof valor === 'string') return JSON.stringify(valor);
  if (Array.isArray(valor)) return `{${valor.map(enCorto).join(' ')}}`;
  if (typeof valor !== 'object') return String(valor);
  if ('nativa' in valor) return valor.nativa;
  const celdas = valor.capturas.map((celda) =>
    celda.lugar === null ? enCorto(celda.valor) : `→${celda.lugar}`,
  );
  const nombre = valor.trozo.nombre || 'fn';
  return celdas.length > 0 ? `${nombre}[${celdas.join(' ')}]` : nombre;
};
/** La pila, con dos puntos detrás de cada función que está en marcha. */
const laPila = ({ pila, marcos }: Maquina): string =>
  pila
    .map((valor, lugar) => {
      const abierta = marcos.some(({ base }) => base === lugar + 1);
      return enCorto(valor) + (abierta ? ':' : '');
    })
    .join(' | ');

const maquina = new Maquina(modulo);
const cuenta = new Map<string, number>();
try {
  maquina.carga();
  maquina.mira = (nombre, { donde }) => {
    cuenta.set(nombre, (cuenta.get(nombre) ?? 0) + 1);
    if (!ajustes.includes('--pasos')) return;
    const orden = `${String(donde).padStart(4)}  ${nombre.padEnd(16)}`;
    console.log(orden + laPila(maquina));
  };
  const { globales } = modulo;
  if (globales.some(({ nombre }) => nombre === 'principal'))
    maquina.llama('principal');
} catch (fallo) {
  if (!(fallo instanceof Fallo)) throw fallo;
  const { linea, columna } = fallo.sitio;
  console.log(`${fallo.clase} (línea ${linea}, columna ${columna})`);
}
if (ajustes.includes('--gasto'))
  console.log(`gastado: ${maquina.gastado}`);
if (ajustes.includes('--cuenta')) {
  const veces = [...cuenta].sort(([, a], [, b]) => b - a);
  const total = veces.reduce((suma, [, n]) => suma + n, 0);
  for (const [nombre, n] of veces) console.log(`${n}  ${nombre}`);
  console.log(`${total}  en total`);
}
