import { describe, expect, it } from 'vitest';
import { analizarMarcado } from '../texto/marcado.ts';
import { comprobar } from './_pruebas/implementaciones.ts';
import { ejecutar, moverParticulas, type Particula } from './anfitrion.ts';
import { CLASES_DE_FALLO, EXPLICACION_DE_FALLO, Fallo, sitioDe, type ClaseDeFallo } from './fallos.ts';
import { interpretar } from './interprete.ts';
import { MAYOR_ENT, MENOR_ENT } from './valores.ts';

const PARTICULA: Particula = { id: 7n, x: 10, y: 1, vx: 2, vy: 3, edad: 0n };

/** La clase del fallo o, si no hay ninguno, lo que se ha escrito. */
function correr(fuente: string): string {
  if (!fuente.startsWith('regla')) {
    const { salida, fallo } = ejecutar(interpretar, comprobar(fuente));
    return fallo?.clase ?? salida.join('|');
  }
  const { particulas, fallos } = moverParticulas(interpretar(comprobar(fuente)), [PARTICULA], 1);
  return fallos[0]?.fallo.clase ?? particulas.map(({ id, x }) => `${id}: ${x}`).join('|');
}
const escribe = (expresion: string): string => `fn principal() { escribe(texto(${expresion})); }`;

/** Como lo escribe el libro: de tres en tres, con espacio fino y signo menos. */
const enCifras = (n: bigint): string =>
  String(n)
    .replace('-', '−')
    .replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');

const enCadena = (llamadas: number): string => {
  const funciones = Array.from(
    { length: llamadas },
    (_, i) => `fn f${i + 1}(n: Ent) -> Ent { devuelve f${i}(n) + 1; }`,
  );
  return `fn f0(n: Ent) -> Ent { devuelve n; }\n${funciones.join('\n')}\n${escribe(`f${llamadas}(0)`)}`;
};
const enBucle = (vueltas: number): string =>
  `fn principal() { var n = 0; para i en 0..${vueltas} { n = n + 1; } escribe(texto(n)); }`;

interface Caso {
  /** Un programa que se para con este fallo. */
  readonly falla: string;
  /** El mismo, después de hacer lo que aconseja la explicación, y lo que escribe. */
  readonly arreglado: readonly [fuente: string, escribe: string];
  /** Lo que la explicación no puede dejar de decir, en el mensaje, el motivo y la sugerencia. */
  readonly dice: readonly [mensaje: string, motivo: string, sugerencia: string];
}

const CASOS: Readonly<Record<ClaseDeFallo, Caso>> = {
  desbordamiento: {
    falla: escribe('9223372036854775807 + 1'),
    arreglado: [escribe('9223372036854775807.0 + 1.0'), '9223372036854776000'],
    dice: ['no cabe en un `Ent`', `de ${enCifras(MENOR_ENT)} a ${enCifras(MAYOR_ENT)}`, '`Num`'],
  },
  'division-por-cero': {
    falla: 'fn principal() { sea n = 0; escribe(texto(12 / n)); }',
    arreglado: [
      'fn principal() { sea n = 0; si n != 0 { escribe(texto(12 / n)); } sino { escribe("nada"); } }',
      'nada',
    ],
    dice: ['entre cero', '`/` da un infinito o `nan`, y `%` da `nan`', 'con un `si`'],
  },
  'conversion-invalida': {
    falla: 'fn principal() { sea x = 1.0 / 0.0; escribe(texto(ent(x))); }',
    arreglado: [
      'fn principal() { sea x = 1.0 / 0.0; si abs(x) < 1000.0 { escribe(texto(ent(x))); } sino { escribe("grande"); } }',
      'grande',
    ],
    dice: ['`ent`', 'Es `nan`, es infinito o no cabe en 64 bits', 'entre los que caben'],
  },
  'presupuesto-agotado': {
    falla: enBucle(2_000_000),
    arreglado: [enBucle(2000), '2000'],
    dice: ['presupuesto', 'cada vuelta de un `para` y cada 64 bytes de texto', 'menos vueltas'],
  },
  'pila-agotada': {
    falla: enCadena(400),
    arreglado: [enBucle(400), '400'],
    dice: ['llamadas sin terminar', 'tantos niveles como tiene el árbol', 'por un `para`'],
  },
  'id-cambiado': {
    falla: 'regla r(p: Particula, dt: Num) -> Particula { devuelve p con { id: p.id + 1, x: 0.0 }; }',
    arreglado: ['regla r(p: Particula, dt: Num) -> Particula { devuelve p con { x: p.x + 1.0 }; }', '7: 11'],
    dice: ['`id` de la partícula', 'qué partícula es', '`p con { … }`'],
  },
};

describe.each(CLASES_DE_FALLO)('la explicación de «%s»', (clase) => {
  const { falla, arreglado, dice } = CASOS[clase];
  const { mensaje, motivo, sugerencia } = EXPLICACION_DE_FALLO[clase];

  it('es la de un fallo que se puede provocar', () => {
    expect(correr(falla)).toBe(clase);
  });

  it('aconseja algo que lo quita', () => {
    const [fuente, sale] = arreglado;
    expect(correr(fuente)).toBe(sale);
  });

  it('dice qué ha pasado, por qué y qué se puede hacer', () => {
    expect(mensaje).toContain(dice[0]);
    expect(motivo).toContain(dice[1]);
    expect(sugerencia).toContain(dice[2]);
  });

  it('está bien escrita', () => {
    for (const frase of [mensaje, motivo, sugerencia]) {
      expect(analizarMarcado(frase).errores).toEqual([]);
      expect(frase).toMatch(/^[\p{Lu}`].*\.$/u);
    }
  });
});

it('lo que se dice de `Num` al dividir entre cero es verdad', () => {
  expect(correr(escribe('1.0 / 0.0'))).toBe('inf');
  expect(correr(escribe('0.0 / 0.0'))).toBe('nan');
  expect(correr(escribe('1.0 % 0.0'))).toBe('nan');
});

it('un fallo lleva su clase también en el mensaje, para que salga en una traza', () => {
  const fallo = new Fallo('pila-agotada');
  expect(fallo).toBeInstanceOf(Error);
  expect([fallo.clase, fallo.message]).toEqual(['pila-agotada', 'pila-agotada']);
});

it('el sitio de una posición es su línea y su columna, sin nada más', () => {
  const posicion = { desplazamiento: 40, linea: 3, columna: 9 };
  expect(sitioDe(posicion)).toEqual({ linea: 3, columna: 9 });
});
