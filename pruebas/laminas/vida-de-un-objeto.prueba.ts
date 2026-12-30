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

describe('una carta, que tiene algo a su cargo', () => {
  /** Los renglones del programa que piden o devuelven memoria, con sus bytes si los dice. */
  const cuentas = (paso: string): readonly string[] =>
    salidaDe(raras, paso)
      .split('\n')
      .map((linea) => linea.trim())
      .filter((linea) => /^(?:pide|libera)/u.test(linea));
  /** Hasta cuándo son del programa los bytes de cada carril, el de las letras y el de la carta. */
  const hasta = (paso: number): readonly (number | undefined)[] =>
    [0, 1].map(
      (cual) =>
        estadoDelPaso('liberar-sin-destruir', paso).sitios.find(([, , carril]) => carril === cual)?.[1],
    );

  it('al construirla se piden otros 17 bytes, que son 16 letras y un cero', () => {
    expect(cuentas('sin-destruir').slice(0, 2)).toEqual(['pide 32 bytes', 'pide 17 bytes']);
    const dicho = escrito(estadoDelPaso('liberar-sin-destruir', 0));
    expect(dicho).toEqual(expect.arrayContaining(['32 bytes', 'una carta…']));
    expect('una carta de Ana'.length + 1).toBe(17);
  });

  it('si solo se libera, las letras siguen pedidas hasta el borde del dibujo', () => {
    expect(cuentas('sin-destruir')).toHaveLength(3);
    expect(pasoDe(raras, 'letras-perdidas').errores).toContain('Direct leak of 17 byte(s)');
    expect(cuantas(estadoDelPaso('liberar-sin-destruir', 1))).toEqual([1, 1, 0, 1]);
    expect(hasta(1)).toEqual([4, 3]);
    expect(escrito(estadoDelPaso('liberar-sin-destruir', 1))).toContain('una carta de Ana');
  });

  it('con `delete` se devuelven las letras antes que la carta', () => {
    expect(cuentas('con-delete').slice(2)).toEqual(['libera 17 bytes', 'libera 32 bytes']);
    expect(cuantas(estadoDelPaso('liberar-sin-destruir', 2))).toEqual([1, 1, 1, 1]);
    expect(hasta(2)).toEqual([2, 3]);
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
