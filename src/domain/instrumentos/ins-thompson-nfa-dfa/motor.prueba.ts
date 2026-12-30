import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { revisarRecorrido } from '#aplicacion/laboratorio/revision.ts';
import { faltasDeTexto } from '#aplicacion/laboratorio/texto.ts';
import type { FormaDeTexto } from '#aplicacion/laboratorio/texto.ts';
import { thompson } from './automata.ts';
import { leerExpresion } from './expresion.ts';
import { mesaDeThompson } from './instrumento.ts';
import { deCasilla, listasDe, luces, motor, nombradosPor, nombreDeFila, valeLaFila } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const con = (escrita: string, texto = ''): Estado => {
  const leida = leerExpresion(escrita);
  if ('error' in leida) throw new Error(leida.error);
  return motor.iniciar({ expresion: leida.expresion, texto });
};
/** Todo lo que se cuenta hasta que no queda nada por hacer, y por dónde se pasa. */
function entera(principio: Estado): {
  readonly cuenta: readonly string[];
  readonly estados: readonly Estado[];
  readonly final: Estado;
} {
  const cuenta: string[] = [];
  const estados: Estado[] = [principio];
  let estado = principio;
  for (let paso = 0; paso < 300; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) return { cuenta, estados, final: estado };
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    cuenta.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = despues;
    estados.push(estado);
  }
  throw new Error('no acaba');
}
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((va, accion) => motor.reducir(va, accion).estado, estado);
const montado = (estado: Estado): Estado => {
  let va = estado;
  while (va.filas.length === 0) va = motor.reducir(va, { tipo: 'sigue' }).estado;
  return va;
};

describe('sin la tabla', () => {
  const leida = leerExpresion('0|[1-9](_?[0-9])*');
  if ('error' in leida) throw new Error(leida.error);
  const { cuenta, final } = entera(
    motor.iniciar({ expresion: leida.expresion, texto: '12_3', sinTabla: true }),
  );

  it('se lee igual, y no se habla de ninguna fila', () => {
    expect(cuenta.slice(final.automata.trozos.length)).toEqual([
      'Sin leer nada se puede estar en 0, 1, 3 y 5.',
      'Lee `1`. Del 5 se pasa al 6, y por pasos libres a otros 9.',
      'Lee `2`. Del 15 se pasa al 16, y por pasos libres a otros 8.',
      'Lee `_`. Del 11 se pasa al 12, y por pasos libres a otros 2.',
      'Lee `3`. Del 15 se pasa al 16, y por pasos libres a otros 8.',
      'Se ha acabado `12_3`. Entre los encendidos está el 2, que es el final, así que vale.',
    ]);
    expect(motor.piezas(final)).toEqual(['texto', 'automata']);
    expect(motor.examinar(final, 'tabla')).toBeNull();
    expect(motor.examinar(final, 'tabla/a')).toBeNull();
  });

  it('una letra que ya se había leído se vuelve a mirar entera', () => {
    const otra = tras(final, { tipo: 'otra-vez' });
    const lee = (letra: string): readonly string[] =>
      motor.reducir(otra, { tipo: 'letra', letra }).sucesos.map((suceso) => motor.narrar(suceso).texto);
    expect(lee('7')).toEqual(['Lee `7`. Del 5 se pasa al 6, y por pasos libres a otros 9.']);
    expect(lee('_')).toEqual([
      'Lee `_`. Ninguno de los estados encendidos tiene un paso con esa letra. No queda ninguno, y el texto no vale.',
    ]);
    const perdido = tras(otra, { tipo: 'letra', letra: '_' });
    expect(luces(perdido)).toMatchObject({ lista: [], parte: [0, 1, 3, 5], fila: null });
  });
});

describe('los enteros de L', () => {
  const { cuenta, estados, final } = entera(con('0|[1-9](_?[0-9])*', '12_3'));

  it('al montar se dice qué estados se unen, con los números del dibujo', () => {
    expect(cuenta.slice(0, final.automata.trozos.length)).toEqual([
      'Para `0`, dos estados. Del 3 al 4 solo se pasa leyendo.',
      'Para `[1-9]`, dos estados. Del 5 al 6 solo se pasa leyendo.',
      'Para `_`, dos estados. Del 11 al 12 solo se pasa leyendo.',
      'Para no poner nada, un paso libre del 13 al 14, que se da sin leer ninguna letra.',
      'Para `_?`, el 9 abre un camino a cada lado, y se juntan en el 10.',
      'Para `[0-9]`, dos estados. Del 15 al 16 solo se pasa leyendo.',
      'Para `_?[0-9]`, la salida de lo primero, el 10, se une con la entrada de lo segundo, el 15.',
      'Para `(_?[0-9])*`, cuatro pasos libres, que no leen nada. El del 16 al 9 da otra vuelta, y el del 7 al 8 se lo salta todo.',
      'Para `[1-9](_?[0-9])*`, la salida de lo primero, el 6, se une con la entrada de lo segundo, el 7.',
      'Para `0|[1-9](_?[0-9])*`, el 1 abre un camino a cada lado, y se juntan en el 2.',
    ]);
  });

  it('los números que se dicen al montar son los que se ponen en el dibujo', () => {
    final.automata.trozos.forEach((_, lugar) => {
      const [, dicho = ''] = /^(?:Para `[^`]*`|Para no poner nada),(.*)$/u.exec(cuenta[lugar] ?? '') ?? [];
      const suyos = Array.from(dicho.matchAll(/\d+/gu), ([numero]) => Number(numero));
      expect(
        suyos.sort((a, b) => a - b),
        dicho,
      ).toEqual([...nombradosPor(final.automata, lugar)].sort((a, b) => a - b));
    });
  });

  it('leyendo se pasa de una lista a otra, y se dice por dónde', () => {
    expect(cuenta.filter((una) => /^(?:Sin|Lee|Se ha)/u.test(una))).toEqual([
      'Sin leer nada se puede estar en 0, 1, 3 y 5. Esa lista es la fila A.',
      'Lee `1`. Del 5 se pasa al 6, y por pasos libres a otros 9. Es una lista nueva, la fila B.',
      'Lee `2`. Del 15 se pasa al 16, y por pasos libres a otros 8. Es una lista nueva, la fila C.',
      'Lee `_`. Del 11 se pasa al 12, y por pasos libres a otros 2. Es una lista nueva, la fila D.',
      'Lee `3`. Del 15 se pasa al 16, y por pasos libres a otros 8. Esa lista ya estaba, y es la fila C.',
      'Se ha acabado `12_3`. Entre los encendidos está el 2, que es el final, así que vale.',
    ]);
  });

  it('lo encendido es la lista a la que se acaba de llegar, también mientras se rellena la tabla', () => {
    const vistas = estados
      .filter(({ filas }) => filas.length > 0)
      .map((estado) => {
        const { fila, casilla, llegan } = luces(estado);
        const de =
          casilla === null
            ? ''
            : `${nombreDeFila(casilla.fila)} con ${estado.clases[casilla.clase]?.escrita ?? ''}`;
        return [de, fila === null ? null : nombreDeFila(fila), llegan.join(' ')];
      });
    expect(vistas).toEqual([
      ['', 'A', ''],
      ['A con 1-9', 'B', '6'],
      ['B con 1-9', 'C', '16'],
      ['C con _', 'D', '12'],
      ['D con 1-9', 'C', '16'],
      ['A con 0', 'E', '4'],
      ['A con _', null, ''],
      ['B con 0', 'C', '16'],
      ['B con _', 'D', '12'],
      ['C con 0', 'C', '16'],
      ['C con 1-9', 'C', '16'],
      ['D con 0', 'C', '16'],
      ['D con _', null, ''],
      ['E con 0', null, ''],
      ['E con 1-9', null, ''],
      ['E con _', null, ''],
    ]);
    // El texto se acabó en la C y ahí sigue, aunque se esté mirando otra casilla.
    expect(final.en).toBe(2);
  });

  it('al tocar una fila se enciende su lista, y al tocar una casilla, lo que pasa al salir por ella', () => {
    expect(luces(final, 3)).toEqual({
      dados: [],
      llegan: [],
      lista: [10, 12, 15],
      fila: 3,
      parte: [],
      casilla: null,
    });
    const { parte, dados, llegan, lista } = luces(final, { fila: 0, clase: 0 });
    expect({ parte, llegan, lista }).toEqual({ parte: [0, 1, 3, 5], llegan: [4], lista: [2, 4] });
    expect(dados.map((lugar) => final.automata.pasos[lugar])).toMatchObject([{ de: 3, a: 4 }]);
    // Una casilla que no se ha mirado no enseña lo que hay detrás.
    const [, , , , , , , , , , , empezado] = estados;
    if (empezado === undefined) throw new Error('sin empezar');
    expect(luces(empezado, { fila: 0, clase: 1 })).toMatchObject({
      parte: [0, 1, 3, 5],
      lista: [],
      fila: null,
    });
    expect(motor.examinar(final, deCasilla(0, 0))?.explicacion).toBe(
      'Del 3 se pasa al 4, y por un paso libre a otro más. Esa lista es la fila E.',
    );
  });

  it('la tabla que queda dice lo mismo que la del capítulo, que tiene un estado menos', () => {
    const { pasos } = z
      .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
      .parse(JSON.parse(readFileSync('ejemplos/gramaticas/de-l/resultados.json', 'utf8')));
    const [, ...renglones] = (pasos.find(({ id }) => id === 'tabla-entero')?.salida ?? '')
      .trimEnd()
      .split('\n');
    const minima = renglones.map((renglon) => {
      const [, ...va] = renglon.trim().split(/\s+/u);
      return { va: va.slice(0, 3), vale: va.at(-1) === 'sí' };
    });
    expect(final.filas).toHaveLength(5);
    // Cada fila hace lo que una del capítulo. Dos hacen lo que la misma.
    const deCual = [0, 2, 2, 3, 1];
    final.filas.forEach(({ va }, fila) => {
      const suya = minima[deCual[fila] ?? -1];
      expect(valeLaFila(final, fila), nombreDeFila(fila)).toBe(suya?.vale);
      expect(va.map((a) => (typeof a === 'number' ? String(deCual[a]) : '-'))).toEqual(suya?.va);
    });
  });
});

it('lo que ya está en la tabla se lee sin mirar los estados', () => {
  const { final } = entera(con('(a|b)*a(a|b)', 'ab'));
  const otra = tras(final, { tipo: 'otra-vez' });
  const { estado, sucesos } = motor.reducir(otra, { tipo: 'letra', letra: 'a' });
  expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
    'Lee `a`. La tabla ya sabe que de A se va a B, y no hay que mirar los estados.',
  ]);
  expect(estado.filas).toBe(otra.filas);
});

it('una letra que no lleva a ningún sitio acaba con el texto, y se puede empezar otro', () => {
  const uno = montado(con('ab', 'x'));
  const { estado, sucesos } = motor.reducir(uno, { tipo: 'letra', letra: 'x' });
  expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
    'Lee `x`. Desde A no se puede seguir. Ninguno de sus estados tiene un paso con esa letra, y el texto no vale.',
  ]);
  expect(estado.en).toBeNull();
  expect(motor.reducir(estado, { tipo: 'letra', letra: 'a' }).estado).toBe(estado);
  expect(tras(estado, { tipo: 'otra-vez' }, { tipo: 'letra', letra: 'a' }).en).toBe(1);
});

it('con doce letras no se lee ninguna más, hasta empezar otra vez', () => {
  const uno = montado(con('a*', ''));
  const otra = { tipo: 'letra', letra: 'a' } as const;
  const lleno = tras(uno, ...Array.from({ length: 12 }, () => otra));
  expect(lleno.leidas).toBe('a'.repeat(12));
  expect(motor.reducir(lleno, otra).estado).toBe(lleno);
  expect(tras(lleno, { tipo: 'otra-vez' }, otra).leidas).toBe('a');
});

it('un espacio se dice con su nombre, y en medio de una expresión se ve', () => {
  const { cuenta } = entera(con('a( |b)', 'a '));
  expect(cuenta.slice(0, 5)).toEqual([
    'Para `a`, dos estados. Del 1 al 2 solo se pasa leyendo.',
    'Para un espacio, dos estados. Del 5 al 6 solo se pasa leyendo.',
    'Para `b`, dos estados. Del 7 al 8 solo se pasa leyendo.',
    'Para `␣|b`, el 3 abre un camino a cada lado, y se juntan en el 4.',
    'Para `a(␣|b)`, la salida de lo primero, el 2, se une con la entrada de lo segundo, el 3.',
  ]);
  expect(cuenta).toContain(
    'Lee un espacio. Del 5 se pasa al 6, y por un paso libre a otro más. Es una lista nueva, la fila C.',
  );
});

/** Letras de las que rompen un texto: acentos graves, asteriscos, paréntesis, comillas y espacios. */
const rara = fc.constantFrom(
  ...['a', ' ', '`', '\\*', '\\[', '\\]', '\\\\', '\\(', '\\)', '.', '^', '$', '«', '»'],
);
test.prop([fc.array(rara, { minLength: 1, maxLength: 4 }), fc.constantFrom('', '*', '+', '?', '|')])(
  'todo lo que se cuenta se puede escribir en la página, con cualquier letra',
  (letras, signo) => {
    const escrita = signo === '|' ? letras.join('|') : letras.map((letra) => `${letra}${signo}`).join('');
    const { cuenta, estados } = entera(con(escrita, 'a` *(»'));
    // Casi todo se repite de un estado al siguiente, y con mirarlo una vez basta.
    const dichos = new Map(cuenta.map((texto): readonly [string, FormaDeTexto] => [texto, 'frase']));
    for (const estado of estados) {
      const accion = motor.siguiente(estado);
      if (accion !== null) dichos.set(motor.describir(accion, estado), 'rotulo');
      motor.piezas(estado).forEach(function mira(id): void {
        const una = motor.examinar(estado, id);
        if (una === null) return;
        dichos.set(una.nombre, 'rotulo').set(una.valor, 'valor').set(una.explicacion, 'frase');
        una.partes.forEach(mira);
      });
    }
    for (const [texto, forma] of dichos) expect(faltasDeTexto(texto, forma), texto).toEqual([]);
  },
);

// Las encontraron las semillas 56216496 y 700343357: el acento salía bien, y el paréntesis se le contaba a la frase.
it.each(['`(', '(`', '«', '»`', '('])('se puede querer leer %s, y se cita entero', (letra) => {
  const lee = { tipo: 'propia', accion: { tipo: 'letra', letra } } as const;
  expect(revisarRecorrido(mesaDeThompson, 0, [lee, { tipo: 'piloto' }, lee])).toEqual([]);
});

it('antes de montarlo no se lee nada', () => {
  const uno = con('ab');
  for (const accion of [{ tipo: 'letra', letra: 'a' }, { tipo: 'otra-vez' }] as const)
    expect(motor.reducir(uno, accion).estado).toBe(uno);
});

it.each([
  ['(a|b)*a', 3],
  ['(a|b)*a(a|b)', 5],
  ['(a|b)*a(a|b)(a|b)', 9],
])('`%s` da %i filas', (escrita, filas) => {
  const leida = leerExpresion(escrita);
  if ('error' in leida) throw new Error(leida.error);
  const automata = thompson(leida.expresion);
  const listas = listasDe(automata, 20);
  expect(listas).toHaveLength(filas);
  expect(listasDe(automata, filas - 1)).toBeNull();
  expect(entera(con(escrita)).final.filas.map(({ lista }) => lista)).toEqual(listas);
});
