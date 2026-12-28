import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { arrayDeSufijos, comparar } from './finales.ts';
import { comoVa, porMirar } from './filas.ts';
import { mesaDeLosFinales } from './instrumento.ts';
import { encontradas } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDeLosFinales;
const MIRAR: Accion = { tipo: 'mirar' };

const buscar = (texto: string, patron: string): Estado => motor.iniciar({ texto, patron });

function entera(inicio: Estado) {
  const pasos: { readonly estado: Estado; readonly dicho: string }[] = [];
  let estado = inicio;
  while (motor.siguiente(estado) !== null) {
    const paso = motor.reducir(estado, MIRAR);
    estado = paso.estado;
    pasos.push({ estado, dicho: paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ') });
  }
  return { estado, pasos };
}

/** Cuántas filas se miran para dar con una, y después, para la primera y para la última. */
function porFases(texto: string, patron: string) {
  const cuentas = { cualquiera: 0, primera: 0, ultima: 0 };
  let estado = buscar(texto, patron);
  for (let tramo = porMirar(estado); tramo !== null; tramo = porMirar(estado)) {
    cuentas[tramo.fase] += 1;
    ({ estado } = motor.reducir(estado, MIRAR));
  }
  return cuentas;
}

const TEXTO = fc.string({ unit: fc.constantFrom('a', 'b', 'c'), minLength: 1, maxLength: 12 });
const PATRON = fc.string({ unit: fc.constantFrom('a', 'b', 'c'), minLength: 1, maxLength: 4 });

const sitiosDe = (texto: string, patron: string): readonly number[] =>
  Array.from(texto, (_, sitio) => sitio).filter((sitio) => texto.startsWith(patron, sitio));

describe('los finales', () => {
  it('los de «patata» salen en el orden del capítulo', () => {
    expect(arrayDeSufijos('patata')).toEqual([5, 3, 1, 0, 4, 2]);
  });

  it('se comparan letra a letra, hasta la que decide', () => {
    expect(comparar('bracadabra', 'bra')).toEqual({ orden: 'empieza', letras: 3 });
    expect(comparar('cadabra', 'bra')).toEqual({ orden: 'despues', letras: 1 });
    expect(comparar('abra', 'abro')).toEqual({ orden: 'antes', letras: 4 });
    // El final se acaba en «br», y ya no hay tercera letra que mirar.
    expect(comparar('br', 'bra')).toEqual({ orden: 'antes', letras: 2 });
  });
});

describe('la búsqueda', () => {
  // Sacadas de `busca`, la función del capítulo, apuntando a qué filas pregunta `equal_range`.
  it.each([
    ['abracadabra', 'bra', [5, 2, 4, 8, 7, 6]],
    ['abracadabra', 'a', [5, 2, 1, 0, 4]],
    ['abracadabra', 'abra', [5, 2, 1, 0, 4, 3]],
    ['abracadabra', 'bro', [5, 8, 7, 6]],
    ['patata', 'ta', [3, 5, 4]],
    ['patata', 'ata', [3, 1, 0, 2]],
    ['patata', 'tapa', [3, 5, 4]],
    ['aaaaaaaaaaaa', 'aa', [6, 3, 1, 0, 9, 11]],
    ['ababcaabccca', 'ca', [6, 9, 8, 7, 11, 10]],
    ['babbcccabcbc', 'bc', [6, 3, 5, 4, 9, 8, 7]],
    ['cbaccbbbacac', 'ba', [6, 3, 1, 2, 5, 4]],
    ['bccbcbcbcbbb', 'a', [6, 3, 1, 0]],
  ])('en «%s», «%s» mira las filas que mira el programa', (texto, patron, filas) => {
    expect(entera(buscar(texto, patron)).estado.miradas).toEqual(filas);
  });

  propiedad.prop([TEXTO, PATRON])('encuentra todos los sitios en los que está', (texto, patron) => {
    const { estado } = entera(buscar(texto, patron));
    expect([...encontradas(estado)].toSorted((uno, otro) => uno - otro)).toEqual(sitiosDe(texto, patron));
  });

  propiedad.prop([TEXTO, PATRON])('al acabar no queda ninguna fila por mirar', (texto, patron) => {
    const { estado } = entera(buscar(texto, patron));
    const como = estado.sa.map((_, fila) => comoVa(estado, fila));
    expect(como).toEqual(como.toSorted((uno, otro) => ORDEN.indexOf(uno) - ORDEN.indexOf(otro)));
    expect(como).not.toContain('pendiente');
  });

  // Lo que dice la explicación de la apuesta.
  it.each([
    [11, 3],
    [22, 4],
  ])('con %i letras, la primera y la última se encuentran mirando %i filas como mucho', (letras, tope) => {
    const deEsasLetras = fc.string({
      ...{ unit: fc.constantFrom('a', 'b', 'c'), minLength: letras, maxLength: letras },
    });
    fc.assert(
      fc.property(deEsasLetras, PATRON, (texto, patron) => {
        const { primera, ultima } = porFases(texto, patron);
        expect(Math.max(primera, ultima)).toBeLessThanOrEqual(tope);
      }),
    );
  });

  it('y a veces hacen falta todas esas', () => {
    expect(porFases('abracadabra', 'bra')).toEqual({ cualquiera: 1, primera: 2, ultima: 3 });
    expect(porFases('a'.repeat(22), 'a').primera).toBe(4);
  });

  propiedad.prop([TEXTO, PATRON])('no mira dos veces la misma fila', (texto, patron) => {
    const { miradas } = entera(buscar(texto, patron)).estado;
    expect(new Set(miradas).size).toBe(miradas.length);
  });
});

const ORDEN = ['antes', 'dentro', 'despues'];

describe('cómo se cuenta', () => {
  it('las seis filas de «bra»', () => {
    const { pasos } = entera(buscar('abracadabra', 'bra'));
    expect(pasos.map(({ dicho }) => dicho)).toEqual([
      'En medio está «bra», que empieza por «bra». Las demás que empiecen igual están pegadas a esa, por arriba o por abajo.',
      'En medio está «abracadabra», que va antes que «bra». Sobran esa fila y las de arriba.',
      'En medio está «adabra», que va antes que «bra». Sobran esa fila y las de arriba.',
      'En medio está «dabra», que va después que «bra». Sobran esa fila y las de abajo.',
      'En medio está «cadabra», que va después que «bra». Sobran esa fila y las de abajo.',
      'En medio está «bracadabra», que también empieza por «bra». La última es esa o está más abajo. El patrón «bra» está 2 veces, en los sitios 8 y 1 del texto.',
    ]);
  });

  it('una sola vez, y ninguna', () => {
    expect(entera(buscar('patata', 'pa')).pasos.at(-1)?.dicho).toBe(
      'En medio está «ta», que va después que «pa». Sobran esa fila y las de abajo. El patrón «pa» está una vez, en el sitio 0 del texto.',
    );
    expect(entera(buscar('patata', 'tapa')).pasos.at(-1)?.dicho).toBe(
      'En medio está «ta», que va antes que «tapa». Sobran esa fila y las de arriba. Ya no queda ninguna, así que «tapa» no está en el texto.',
    );
  });

  it('antes de cada paso, qué se busca', () => {
    const inicio = buscar('abracadabra', 'bra');
    const { estado, pasos } = entera(inicio);
    expect([inicio, ...pasos.map((paso) => paso.estado)].map((uno) => motor.describir(MIRAR, uno))).toEqual([
      'Mirar la de en medio',
      'Buscar la primera, mirando en medio de las de arriba',
      'Buscar la primera, mirando en medio de las de arriba',
      'Buscar la última, mirando en medio de las de abajo',
      'Buscar la última, mirando en medio de las de abajo',
      'Buscar la última, mirando en medio de las de abajo',
      'Seguir buscando',
    ]);
    const [suceso] = motor.reducir(estado, MIRAR).sucesos;
    expect(suceso === undefined ? '' : motor.narrar(suceso).texto).toBe('La búsqueda ya ha acabado.');
  });

  it('cuando la primera está más arriba, lo dice', () => {
    expect(entera(buscar('abracadabra', 'a')).pasos.map(({ dicho }) => dicho)[2]).toBe(
      'En medio está «abra», que también empieza por «a». La primera es esa o está más arriba.',
    );
  });
});

describe('las piezas', () => {
  it('cada final dice dónde empieza y qué se sabe de él', () => {
    const { pasos } = entera(buscar('abracadabra', 'bra'));
    const tras3 = pasos[2]?.estado ?? buscar('abracadabra', 'bra');
    expect(['final-8', 'final-3', 'final-6'].map((id) => motor.examinar(tras3, id)?.valor)).toEqual([
      '«bra», empieza por el patrón',
      '«acadabra», va antes que el patrón',
      '«dabra», por mirar',
    ]);
    expect(motor.examinar(tras3, 'final-8')).toMatchObject({
      nombre: 'El final que empieza en el 8',
      explicacion: 'En el array solo está el 8. Las letras se leen en el texto, desde ese sitio.',
    });
    expect(motor.examinar(pasos.at(-1)?.estado ?? tras3, 'final-6')?.valor).toBe(
      '«dabra», va después que el patrón',
    );
  });

  it('el texto apunta dónde se ha leído, y las cuentas suben', () => {
    const inicio = buscar('abracadabra', 'bra');
    const { estado, pasos } = entera(inicio);
    expect(motor.examinar(inicio, 'texto')?.valor).toBe('«abracadabra», sin leer');
    expect(motor.examinar(estado, 'texto')?.valor).toBe('«abracadabra», leído desde 8, 0, 5, 6, 4, 1');
    expect(motor.examinar(inicio, 'mirado')?.valor).toBe('0 filas y 0 letras');
    expect(motor.examinar(pasos[0]?.estado ?? inicio, 'mirado')?.valor).toBe('1 fila y 3 letras');
    expect(motor.examinar(estado, 'mirado')?.valor).toBe('6 filas y 10 letras');
    expect(motor.examinar(estado, 'patron')?.valor).toBe('«bra»');
  });

  it('lo que no existe no se examina', () => {
    const inicio = buscar('patata', 'ta');
    expect(['final-6', 'final-06', 'final-', 'nada'].map((id) => motor.examinar(inicio, id))).toEqual([
      ...[null, null, null, null],
    ]);
  });
});

it('las escenas son dos', () => {
  expect(escenarios.map(({ id }) => id)).toEqual(['cuantas-veces', 'libre']);
});
