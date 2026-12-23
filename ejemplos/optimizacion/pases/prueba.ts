// node prueba.ts cuántas [pase]
// Optimiza funciones al azar y compara lo que hacen antes y después.
import { funcionAlAzar, hasta, una } from './alazar.ts';
import { ejecuta } from './ejecuta.ts';
import { escribir } from './ir.ts';
import { PASES, pasa } from './pases.ts';
import { tabla } from './tabla.ts';

const [cuantas = '1000', solo] = process.argv.slice(2);
let ejecuciones = 0;
let conError = 0;
let distintas = 0;
let antes = 0;
let despues = 0;
for (let i = 0; i < Number(cuantas); i += 1) {
  const funcion = funcionAlAzar();
  const pases = Array.from({ length: 6 }, () => solo ?? una(PASES));
  const nueva = pases.reduce(pasa, funcion);
  for (let prueba = 0; prueba < 8; prueba += 1) {
    const datos = [0, 0, 0, 0].map(() => BigInt(hasta(5) - 1));
    if (hasta(4) === 0) datos[hasta(4)] = 4_000_000_000_000_000_000n;
    const una = ejecuta(funcion, datos, 40);
    const otra = ejecuta(nueva, datos, 40);
    ejecuciones += 1;
    if (una.resultado.includes('línea')) conError += 1;
    antes += una.instrucciones;
    despues += otra.instrucciones;
    if (una.resultado === otra.resultado && una.gastado === otra.gastado)
      continue;
    distintas += 1;
    if (distintas > 1) continue;
    console.log(escribir(funcion), '\n', escribir(nueva));
    console.log(pases.join(' '), datos, una, otra);
  }
}
tabla([
  ['funciones', cuantas],
  ['ejecuciones', String(ejecuciones)],
  ['acaban en error', String(conError)],
  ['no hacen lo mismo', String(distintas)],
  ['instrucciones antes', String(antes)],
  ['y después', String(despues)],
]);
