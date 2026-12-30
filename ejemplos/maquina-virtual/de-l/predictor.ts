// node predictor.ts programa.l
// Con las instrucciones que ejecuta un programa de L, cuenta cuántas
// veces acertaría un predictor que dice «lo mismo que la última vez».
import { readFileSync } from 'node:fs';
import { compila } from './compilador.ts';
import { leer } from './leer.ts';
import { Maquina } from './maquina.ts';

const ordenes: string[] = [];
const [archivo = ''] = process.argv.slice(2);
const maquina = new Maquina(compila(leer(readFileSync(archivo, 'utf8'))));
maquina.carga();
maquina.mira = (nombre) => ordenes.push(nombre);
maquina.llama('principal');

// region: predictor
/** `salto` dice desde qué salto del intérprete se va a la siguiente. */
function aciertos(salto: (orden: string) => string): number {
  const ultimoDestino = new Map<string, string>();
  let bien = 0;
  for (const [i, orden] of ordenes.slice(0, -1).entries()) {
    const destino = ordenes[i + 1] ?? '';
    if (ultimoDestino.get(salto(orden)) === destino) bien += 1;
    ultimoDestino.set(salto(orden), destino);
  }
  return Math.round((100 * bien) / (ordenes.length - 1));
}
console.log(`un salto para todas:  ${aciertos(() => 'switch')} %`);
console.log(`uno por instrucción:  ${aciertos((orden) => orden)} %`);
// endregion
