import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaPereza } from './instrumento.ts';
import { arrancar, darPaso } from './maquina.ts';
import type { Estado, Estrategia } from './maquina.ts';
import { leer, nodoDe } from './programa.ts';

probarAccionesDelLector(mesaDeLaPereza, fc.constant({ tipo: 'seguir' as const }));

/** Programas que acaban siempre: cada función solo llama a las que vienen detrás. */
const FUNCIONES = [
  { nombre: 'f', parametros: ['x', 'y'] },
  { nombre: 'g', parametros: ['x', 'y'] },
  { nombre: 'h', parametros: ['x'] },
] as const;

function cuenta(variables: readonly string[], desde: number, hondo: number): fc.Arbitrary<string> {
  const numero = fc.integer({ min: 0, max: 9 }).map(String);
  const suelta = variables.length === 0 ? numero : fc.oneof(numero, fc.constantFrom(...variables));
  if (hondo === 0) return suelta;
  const otra = cuenta(variables, desde, hondo - 1);
  const llamadas = FUNCIONES.slice(desde).map(({ nombre, parametros }) =>
    fc
      .array(
        fc.tuple(fc.boolean(), otra).map(([forzada, texto]) => (forzada ? `!(${texto})` : texto)),
        { minLength: parametros.length, maxLength: parametros.length },
      )
      .map((argumentos) => `${nombre}(${argumentos.join(', ')})`),
  );
  return fc.oneof(
    suelta,
    fc.tuple(otra, fc.constantFrom('+', '-', '*'), otra).map(([a, signo, b]) => `(${a}) ${signo} (${b})`),
    fc
      .tuple(otra, fc.constantFrom('<', '==', '>'), otra, otra, otra)
      .map(([a, signo, b, c, d]) => `(si (${a}) ${signo} (${b}) entonces ${c} si no ${d})`),
    ...llamadas,
  );
}

/**
 * Los pasos que puede dar un programa, como mucho, de cualquiera de las tres maneras: uno por cuenta, uno por llamada y
 * el de acabar. Una variable cuesta cada vez lo que su argumento, como por nombre, y los argumentos se cuentan además al
 * llamar, como por valor. De un `si` se hace una sola rama, y se cuenta la más larga.
 */
function pasosComoMucho(texto: string): number {
  const leido = leer(texto);
  if ('error' in leido) throw new Error(`${leido.error}\n${texto}`);
  const enHacer = (cual: number, cuesta: ReadonlyMap<string, number>): number => {
    const nodo = nodoDe(leido, cual);
    const este = (otro: number): number => enHacer(otro, cuesta);
    switch (nodo.clase) {
      case 'numero':
        return 0;
      case 'variable':
        return cuesta.get(nodo.nombre) ?? 0;
      case 'cuenta':
        return este(nodo.uno) + este(nodo.otro) + 1;
      case 'si':
        return este(nodo.condicion) + Math.max(este(nodo.entonces), este(nodo.siNo));
      case 'llamada': {
        const suya = leido.funciones.find(({ nombre }) => nombre === nodo.funcion);
        const argumentos = nodo.argumentos.map((uno) => este(uno.nodo));
        const alLlamar = argumentos.reduce((suma, uno) => suma + uno, 1);
        if (suya === undefined) return alLlamar;
        const parametros = suya.parametros.map((nombre, lugar) => [nombre, argumentos[lugar] ?? 0] as const);
        return alLlamar + enHacer(suya.cuerpo, new Map(parametros));
      }
    }
  };
  return enHacer(leido.principal, new Map()) + 1;
}

/**
 * Por nombre, un argumento se calcula cada vez que se usa, y si cada función usa el suyo varias veces, un programa de
 * cuatro líneas da veinte mil pasos. Salen pocos así, unos cuantos de cada diez mil, y se descartan: harían las mismas
 * cuentas muchas más veces.
 */
const CABEN = 2_000;
const programa = fc
  .tuple(...FUNCIONES.map(({ parametros }, lugar) => cuenta(parametros, lugar + 1, 2)), cuenta([], 0, 2))
  .map((cuerpos) =>
    cuerpos
      .map((cuerpo, lugar) => {
        const suya = FUNCIONES[lugar];
        return suya === undefined ? cuerpo : `${suya.nombre}(${suya.parametros.join(', ')}) = ${cuerpo}`;
      })
      .join('\n'),
  )
  .filter((texto) => pasosComoMucho(texto) <= CABEN);

function acabar(texto: string, estrategia: Estrategia): Estado {
  const tope = pasosComoMucho(texto);
  let estado = arrancar(texto, estrategia);
  for (let paso = 0; !estado.acabado; paso += 1) {
    if (paso >= tope) throw new Error(`No acaba en ${tope} pasos`);
    estado = darPaso(estado).estado;
  }
  return estado;
}

/** Lo encontró la semilla -1532506666. Cada función usa varias veces lo que recibe, y por nombre se vuelve a calcular. */
const REPITE_LO_MISMO = `f(x, y) = h(g(y, 0))
g(x, y) = h(h(x))
h(x) = (si ((0) + (x)) < ((x) + (x)) entonces (si (x) < (x) entonces x si no 0) si no (x) + (x))
f((si (0) < (0) entonces 0 si no 0), f(0, 0))`;

test.prop([programa])('las tres maneras dan el mismo resultado', (texto) => {
  const porNecesidad = acabar(texto, 'necesidad');
  expect(porNecesidad.fallo).toBeNull();
  for (const otra of ['valor', 'nombre'] as const)
    expect(acabar(texto, otra).foco).toEqual(porNecesidad.foco);
});

test.prop([programa], { examples: [[REPITE_LO_MISMO]] })(
  'por necesidad nunca se hacen más operaciones que de las otras dos maneras',
  (texto) => {
    const { operaciones } = acabar(texto, 'necesidad');
    expect(operaciones).toBeLessThanOrEqual(acabar(texto, 'valor').operaciones);
    expect(operaciones).toBeLessThanOrEqual(acabar(texto, 'nombre').operaciones);
  },
);
