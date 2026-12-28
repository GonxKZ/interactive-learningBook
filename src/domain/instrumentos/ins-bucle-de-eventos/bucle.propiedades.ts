import { fc, test } from '@fast-check/vitest';
import { runInNewContext } from 'node:vm';
import { expect } from 'vitest';
import { arrancar, darPaso, queToca } from './bucle.ts';

/* — Programas al azar que siempre acaban ———————————————————————————————————————— */

/** Cuántas funciones con nombre hay. Las pares son corrientes y las impares, `async`. */
const CON_NOMBRE = 4;
const esAsincrona = (numero: number): boolean => numero % 2 === 1;

/** Cada una solo llama a las que vienen detrás, y así ninguna se llama a sí misma. */
interface Dentro {
  readonly desde: number;
  readonly asincrona: boolean;
  readonly hondo: number;
}

const enCadena = (dentro: Dentro): fc.Arbitrary<string> =>
  fc
    .array(funcion(dentro), { minLength: 1, maxLength: 3 })
    .map((todas) => todas.map((una) => `.then(${una})`).join(''));

const conNombre = ({ desde }: Dentro, cuales: (numero: number) => boolean = () => true): readonly number[] =>
  Array.from({ length: CON_NOMBRE }, (_, numero) => numero).filter((uno) => uno >= desde && cuales(uno));

/** Una sentencia sin su punto y coma. `§` será un texto distinto cada vez. */
function sentencia(dentro: Dentro): fc.Arbitrary<string> {
  const escribe = fc.constant(`console.log('§')`);
  if (dentro.hondo === 0) return escribe;
  const [todas, conPromesa] = [conNombre(dentro), conNombre(dentro, esAsincrona)];
  const opciones = [
    escribe,
    escribe,
    funcion(dentro).map((una) => `setTimeout(${una}, 0)`),
    enCadena(dentro).map((cadena) => `Promise.resolve()${cadena}`),
  ];
  if (todas.length > 0) opciones.push(fc.constantFrom(...todas).map((una) => `f${una}()`));
  if (conPromesa.length > 0)
    opciones.push(
      fc.tuple(fc.constantFrom(...conPromesa), enCadena(dentro)).map(([una, cadena]) => `f${una}()${cadena}`),
    );
  if (dentro.asincrona) {
    opciones.push(fc.constant('await null'));
    if (todas.length > 0) opciones.push(fc.constantFrom(...todas).map((una) => `await f${una}()`));
  }
  return fc.oneof(...opciones);
}

const bloque = (dentro: Dentro): fc.Arbitrary<string> =>
  fc.array(sentencia(dentro), { maxLength: 3 }).map((todas) => todas.map((una) => `${una};`).join(' '));

function funcion(dentro: Dentro): fc.Arbitrary<string> {
  const mas = (asincrona: boolean): Dentro => ({
    ...dentro,
    asincrona,
    hondo: Math.max(0, dentro.hondo - 1),
  });
  const conocidas = conNombre(dentro);
  return fc.oneof(
    sentencia(mas(false)).map((una) => `() => ${una}`),
    sentencia(mas(true)).map((una) => `async () => ${una}`),
    bloque(mas(false)).map((cuerpo) => `() => { ${cuerpo} }`),
    bloque(mas(true)).map((cuerpo) => `async () => { ${cuerpo} }`),
    ...(conocidas.length > 0 ? [fc.constantFrom(...conocidas).map((una) => `f${una}`)] : []),
  );
}

const programa: fc.Arbitrary<string> = fc
  .tuple(
    fc.array(sentencia({ desde: 0, asincrona: true, hondo: 2 }), { minLength: 1, maxLength: 5 }),
    ...Array.from({ length: CON_NOMBRE }, (_, numero) =>
      bloque({ desde: numero + 1, asincrona: esAsincrona(numero), hondo: 1 }),
    ),
  )
  .map(([principal, ...cuerpos]) => {
    let van = 0;
    return [
      ...cuerpos.map(
        (cuerpo, numero) =>
          `${esAsincrona(numero) ? 'async ' : ''}function f${numero}() { ${String(cuerpo)} }`,
      ),
      ...principal.map((una) => `${una};`),
    ]
      .join('\n')
      .replaceAll('§', () => {
        van += 1;
        return String(van);
      });
  });

/* — Lo mismo en Node ————————————————————————————————————————————————————————— */

/** Ejecuta el programa en Node y espera a que no quede ningún temporizador. */
async function enNode(texto: string): Promise<readonly string[]> {
  const escrito: string[] = [];
  let quedan = 0;
  await new Promise<void>((acabado) => {
    // Con un temporizador de verdad detrás del último, las microtareas que haya dejado ya han salido.
    const siNoQueda = (): void => {
      if (quedan === 0) setTimeout(() => (quedan === 0 ? acabado() : undefined), 1);
    };
    const ponerlo = (hacer: () => void, milisegundos: number): void => {
      quedan += 1;
      setTimeout(() => {
        quedan -= 1;
        hacer();
        siNoQueda();
      }, milisegundos);
    };
    const consola = { log: (...textos: readonly string[]) => escrito.push(textos.join(' ')) };
    runInNewContext(`(async () => {\n${texto}\n})()`, { console: consola, setTimeout: ponerlo });
    siNoQueda();
  });
  return escrito;
}

function aqui(texto: string): readonly string[] {
  let estado = arrancar(texto);
  for (let pasos = 0; queToca(estado) !== null; pasos += 1) {
    if (pasos > 5000) throw new Error('No acaba');
    estado = darPaso(estado).estado;
  }
  return estado.escrito;
}

test.prop([programa])('cualquier programa escribe lo mismo que en Node, en el mismo orden', async (texto) => {
  expect(aqui(texto)).toEqual(await enNode(texto));
});
