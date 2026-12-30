/** Lo que ocurre en cada caso de la lámina es lo que han escrito los programas grabados del capítulo. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-vida-de-un-objeto/lamina.ts';
import { estadoDelPaso, montaje } from '#contenido/laminas/lam-vida-de-un-objeto/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-vida-de-un-objeto/montaje.ts';
import ceros from '../../ejemplos/construir-y-destruir/antes-de-nacer/resultados.json';
import fases from '../../ejemplos/construir-y-destruir/cuatro-fases/resultados.json';
import estaticos from '../../ejemplos/construir-y-destruir/estaticos/resultados.json';
import lanza from '../../ejemplos/construir-y-destruir/lanza-a-medias/resultados.json';
import sinMemoria from '../../ejemplos/construir-y-destruir/sin-memoria/resultados.json';
import raras from '../../ejemplos/construir-y-destruir/vidas-raras/resultados.json';

interface Grabado {
  readonly pasos: readonly { readonly id: string; readonly salida?: string; readonly errores?: string }[];
}
const pasoDe = ({ pasos }: Grabado, cual: string) => {
  const hallado = pasos.find(({ id }) => id === cual);
  if (hallado === undefined) throw new RangeError(`No hay ningún paso «${cual}» grabado`);
  return hallado;
};
const salidaDe = (grabado: Grabado, cual: string): string => pasoDe(grabado, cual).salida ?? '';
const veces = (texto: string, palabra: string): number =>
  texto.split('\n').filter((linea) => linea.trim().startsWith(palabra)).length;

const OPERACIONES = ['pide', 'construye', 'destruye', 'libera'] as const;
const alFinal = (caso: string): Estado => {
  const pasos = lamina.recorridos.find(({ id }) => id === caso)?.pasos.length ?? 0;
  return estadoDelPaso(caso, pasos - 1);
};
/** Cuántas veces se hace cada operación en el dibujo, contando sus filos. */
const cuantas = ({ filos }: Estado) =>
  OPERACIONES.map((cual) => filos.filter(([una]) => una === cual).length);
const escrito = (estado: Estado): readonly string[] =>
  montaje(estado).solidos.flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));

describe('las cuatro operaciones', () => {
  it('van en el orden en que las escribe el programa', () => {
    const dichas = salidaDe(fases, 'juntas')
      .split('\n')
      .flatMap((linea) => OPERACIONES.filter((una) => linea.trim().startsWith(una)));
    const { filos } = alFinal('una-vida');
    expect(dichas).toEqual(OPERACIONES);
    expect([...filos].sort(([, a], [, b]) => a - b).map(([cual]) => cual)).toEqual(OPERACIONES);
  });

  it.each([
    ['una-vida', fases, 'juntas'],
    ['construir-encima', raras, 'encima'],
    ['destruir-dos-veces', raras, 'dos-destructores'],
    ['liberar-sin-destruir', raras, 'sin-destruir'],
    ['despues-de-liberar', raras, 'tarde'],
    ['delete-dos-veces', raras, 'dos-delete'],
    ['un-puntero-nulo', raras, 'nulo'],
  ] as const)('en `%s` se hacen las mismas veces que en el programa', (caso, grabado, paso) => {
    const salida = salidaDe(grabado, paso);
    // El último programa hace un `delete` de más para no perder la segunda partícula, y la lámina se para antes.
    const deMas = caso === 'despues-de-liberar' ? [0, 0, 1, 1] : [0, 0, 0, 0];
    expect(cuantas(alFinal(caso))).toEqual(
      OPERACIONES.map((cual, i) => veces(salida, cual) - (deMas[i] ?? 0)),
    );
  });

  it('si el constructor lanza, se liberan los bytes que se pidieron y no se destruye nada', () => {
    const salida = salidaDe(lanza, 'ejecutar');
    expect(salida).toContain('pide 4 bytes');
    expect(salida).toContain('libera 4 bytes');
    expect(salida).not.toContain('destruida');
    const estado = alFinal('constructor-que-lanza');
    expect(cuantas(estado)[2]).toBe(0);
    expect(escrito(estado)).toContain('4 bytes');
    expect(estado.lanza).toBe('libera');
  });
});

describe('lo que se lee en los bytes', () => {
  it('construir encima deja los valores de la segunda', () => {
    expect(salidaDe(raras, 'encima')).toContain('x vale 3');
    expect(escrito(alFinal('construir-encima'))).toContain('3');
    expect(escrito(estadoDelPaso('construir-encima', 1))).toContain('da 3');
  });

  it('el puntero de antes lee lo de la que ha venido después', () => {
    expect(salidaDe(raras, 'tarde')).toContain('q es la misma dirección que p');
    expect(salidaDe(raras, 'tarde')).toContain('p->x() da 7');
    expect(escrito(alFinal('despues-de-liberar'))).toContain('da 7');
  });

  it('los ceros de antes de nacer se leen sin optimizar, y con `-O2` ya no están', () => {
    const [sinOptimizar, optimizado] = [2, 3].map((paso) => escrito(estadoDelPaso('escribir-antes', paso)));
    const valores = ceros.pasos.flatMap(
      ({ salida }) => /^vale (?<valor>\d+)$/mu.exec(salida)?.groups?.['valor'] ?? [],
    );
    expect(valores).toContain('0');
    expect(valores).toContain('16843009');
    expect(sinOptimizar).toContain('da 0');
    expect(optimizado).toContain('da 16843009');
    expect(16843009).toBe(0x01010101);
  });
});

describe('lo que se pierde', () => {
  it('un millón de partículas sin `delete` pide 8 000 000 de bytes y ocupa cuatro veces más', () => {
    expect(salidaDe(raras, 'fuga')).toContain('ocupadas 1000000 partículas de 8 bytes');
    expect(salidaDe(raras, 'fuga')).toContain('32000000 bytes, 32 por partícula');
    expect(escrito(alFinal('sin-delete'))).toEqual(expect.arrayContaining(['8 000 000', '0 bytes']));
    expect(cuantas(alFinal('sin-delete')).slice(2)).toEqual([0, 0]);
  });

  it('el segundo `delete` lo para la biblioteca de C con la frase que sale en el dibujo', () => {
    expect(pasoDe(raras, 'dos-delete').errores).toContain('double free');
    expect(escrito(alFinal('delete-dos-veces'))).toContain('double free');
  });
});

describe('con un puntero nulo', () => {
  it('se lee en las propias operaciones que no se destruye ni se libera nada', () => {
    expect(salidaDe(raras, 'nulo')).toContain('no ha pasado nada');
    expect(escrito(alFinal('un-puntero-nulo'))).toEqual(expect.arrayContaining(['no destruye', 'no libera']));
  });
});

describe('cuando no hay sitio', () => {
  it('`new` lanza, y con `std::nothrow` da un puntero nulo', () => {
    const salida = salidaDe(sinMemoria, 'ejecutar');
    expect(salida).toContain('lanza std::bad_alloc');
    expect(salida).toContain('new (nothrow): puntero nulo');
    expect(escrito(estadoDelPaso('sin-memoria', 1))).toContain('bad_alloc');
    expect(alFinal('sin-memoria').columnas.map(({ tiene }) => tiene)).toEqual(['0']);
    for (const paso of [0, 1, 2]) expect(estadoDelPaso('sin-memoria', paso).sitios).toEqual([]);
  });
});

describe('lo que se pide y no es una partícula', () => {
  it.each(['escribir-antes', 'sin-memoria'])('en `%s` ningún letrero nombra a las partículas', (caso) => {
    const pasos = lamina.recorridos.find(({ id }) => id === caso)?.pasos ?? [];
    expect(pasos.length).toBeGreaterThan(0);
    for (const [paso] of pasos.entries())
      expect(escrito(estadoDelPaso(caso, paso)).join(' ')).not.toContain('Particula');
  });
});

describe('lo que no se pide con `new`', () => {
  it('una variable estática nace antes de `main` y muere después', () => {
    const lineas = salidaDe(estaticos, 'ejecutar').split('\n');
    const [nace, empieza, acaba, muere] = [
      'nace el primero',
      'empieza main',
      'acaba main',
      'muere el primero',
    ].map((cual) => lineas.indexOf(cual));
    expect([nace, empieza, acaba, muere]).not.toContain(-1);
    expect([nace, empieza, acaba, muere]).toEqual(
      [nace, empieza, acaba, muere].toSorted((a = 0, b = 0) => a - b),
    );
    expect(alFinal('una-estatica').palabras).toEqual(['antes de main', 'después de main']);
  });

  it('con `malloc` no se llama a ningún constructor ni a ningún destructor', () => {
    expect(cuantas(alFinal('con-malloc'))).toEqual([1, 0, 0, 1]);
  });
});
