import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { leerPeticiones } from './peticiones.ts';
import type { Peticion } from './peticiones.ts';
import { cabenFijas, iniciar, laCola, lecturasDe, POLITICAS, reducir } from './reserva.ts';
import type { Configuracion, Estado, Politica, Suceso } from './reserva.ts';

function deTexto(texto: string): readonly Peticion[] {
  const peticiones = leerPeticiones(texto);
  if ('error' in peticiones) throw new Error(peticiones.error);
  return peticiones;
}
const con = (texto: string, resto: Partial<Configuracion> = {}): Estado =>
  iniciar({ politica: 'lru', marcos: 8, suyos: 0, texto, peticiones: deTexto(texto), ...resto });

function hastaElFinal(inicial: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const sucesos: Suceso[] = [];
  let estado = inicial;
  while (estado.pendientes.length > 0) {
    const paso = reducir(estado, { tipo: 'seguir' });
    estado = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  return { estado, sucesos };
}

/**
 * Lo que echan las clases de `ejemplos/motor-de-almacenamiento/archivo/marcos.py` con estas listas: el número de la que
 * se va, un 0 si había un marco libre y un guion si ya estaba.
 */
const REFERENCIA: readonly {
  readonly marcos: number;
  readonly pide: string;
  readonly echa: Readonly<Record<Politica, string>>;
}[] = [
  {
    marcos: 3,
    pide: '3 1 9 1 13 7 4 7 2 20 1 7 4 3 3 5 3 4 9 19 4 9 6 8',
    echa: {
      lru: '0 0 0 - 3 9 1 - 13 4 7 2 20 1 - 7 - - 5 3 - - 19 4',
      clock: '0 0 0 - 3 1 9 - 13 7 4 2 20 1 - 7 - - 4 3 5 - 9 19',
      lru2: '0 0 0 - 3 9 13 - 4 2 - - 20 4 - 1 - 5 4 9 19 4 9 6',
      'lru2-recuerda': '0 0 0 - 3 9 13 - 4 2 - - 20 1 - 4 - 5 7 9 - 19 3 6',
      'dos-listas': '0 0 0 - 3 9 13 - 4 1 2 - 20 1 - 4 - 7 5 4 9 19 4 9',
    },
  },
  {
    marcos: 3,
    pide: '4 21 11 9 6 14 2 7 6 8 2 19 23 6 8 2 17 2 5 8 7 15 8 2',
    echa: {
      lru: '0 0 0 4 21 11 9 6 14 2 7 6 8 2 19 23 6 - 8 17 2 5 - 7',
      clock: '0 0 0 4 21 11 9 6 14 2 7 6 8 2 19 23 6 - 8 2 17 5 - 8',
      lru2: '0 0 0 4 21 11 9 6 14 2 7 6 8 2 19 23 6 - 8 17 5 8 7 -',
      'lru2-recuerda': '0 0 0 4 21 11 9 6 14 2 7 8 19 - 23 - 6 - 17 - 5 7 - -',
      'dos-listas': '0 0 0 4 21 11 9 6 14 2 7 6 8 2 19 23 6 - 8 17 5 8 7 -',
    },
  },
  {
    marcos: 5,
    pide: '4 12 16 8 8 5 23 9 7 20 13 3 4 3 1 9 6 21 19 1 9 7 8 1 4 2 1 3 6 2 19 5 19 2 8 17 5 2 21 3',
    echa: {
      lru: '0 0 0 0 - 0 4 12 16 8 5 23 9 - 7 20 13 4 3 - - 6 21 - 19 9 - 7 8 - 4 1 - - 3 6 - - 19 8',
      clock: '0 0 0 0 - 0 4 12 16 8 5 23 9 - 7 20 13 3 4 - - 6 1 9 21 19 - 7 8 - 1 4 - - 3 2 - 6 19 8',
      lru2: '0 0 0 0 - 0 4 12 16 5 23 9 7 - 20 13 4 1 9 6 21 19 - - 9 7 - - 4 - 6 19 5 - - 19 17 - 5 -',
      'lru2-recuerda':
        '0 0 0 0 - 0 4 12 16 5 23 9 7 - 20 13 1 6 21 19 - 4 - - 8 7 - - 2 4 3 9 - - 5 6 17 - 8 21',
      'dos-listas': '0 0 0 0 - 0 4 12 16 5 23 9 7 - 20 13 4 1 9 6 21 19 - - 9 7 - - 4 - 6 8 - - 5 1 8 - 17 -',
    },
  },
  {
    marcos: 5,
    pide: '4 18 9 22 2 5 3 4 9 4 4 23 4 8 1 22 5 6 6 15 2 4 8 1 6 11 11 22 13 3 6 7 2 12 10 8 12 8 6 9',
    echa: {
      lru: '0 0 0 0 0 4 18 9 22 - - 2 - 5 3 9 23 4 - 8 1 22 5 6 15 2 - 4 8 1 - 11 22 13 3 6 - - 7 2',
      clock: '0 0 0 0 0 4 18 9 22 - - 2 - 5 3 4 9 23 - 8 1 22 5 6 15 2 - 4 8 1 - 6 11 22 13 3 - - 7 2',
      lru2: '0 0 0 0 0 4 18 9 22 - - 2 - 5 3 9 23 8 - 1 22 - 5 15 - 2 - 8 1 22 - 13 3 7 2 12 10 - - 12',
      'lru2-recuerda':
        '0 0 0 0 0 4 18 9 22 - - 2 - 5 3 23 8 1 - 9 15 - 22 2 - 5 - 4 8 13 - 3 7 1 12 10 22 - - 2',
      'dos-listas':
        '0 0 0 0 0 4 18 9 22 - - 2 - 5 3 9 23 8 - 1 22 - 5 15 - 2 - 8 1 22 - 13 3 7 2 12 10 - - 12',
    },
  },
  {
    marcos: 8,
    pide: '1 21 9 12 4 13 4 4 15 7 10 15 20 9 9 3 1 22 1 12 8 2 6 9 2 10 5 2 9 2 9 4 8 8 4 5 24 23 7 8 4 4 2 12 20 3 3 13 11 8',
    echa: {
      lru: '0 0 0 0 0 0 - - 0 0 1 - 21 - - 12 13 4 - 7 10 15 20 - - 3 22 - - - - 1 - - - - 12 6 10 - - - - 9 5 24 - 23 7 -',
      clock:
        '0 0 0 0 0 0 - - 0 0 1 - 21 - - 12 4 13 - 7 9 15 10 20 - 3 1 - - - - 22 - - - - 12 2 6 - - - 9 10 5 24 - 8 4 23',
      lru2: '0 0 0 0 0 0 - - 0 0 1 - 21 - - 12 13 7 - 10 20 3 22 - - 12 8 - - - - - 6 - - - 10 24 23 - - - - 7 12 20 - 15 13 -',
      'lru2-recuerda':
        '0 0 0 0 0 0 - - 0 0 1 - 21 - - 12 13 7 - 10 20 3 22 - - 8 6 - - - - - 5 - - 12 15 24 23 - - - - 7 10 20 - 1 13 -',
      'dos-listas':
        '0 0 0 0 0 0 - - 0 0 1 - 21 - - 12 13 7 - 10 20 3 22 - - 12 8 - - - - - 6 - - - 10 15 1 - - - - 24 23 7 - 12 20 -',
    },
  },
  {
    marcos: 8,
    pide: '4 7 16 4 2 10 8 1 9 9 11 22 2 5 3 3 23 23 16 9 6 1 12 2 1 5 4 2 6 16 14 1 4 12 3 5 9 14 3 1 10 9 4 4 11 7 9 16 14 4',
    echa: {
      lru: '0 0 0 - 0 0 0 0 0 - 7 16 - 4 10 - 8 - 1 - 11 22 2 5 - 3 23 - - - 9 - - - 5 2 6 - - - 16 - - - 12 5 - 14 3 -',
      clock:
        '0 0 0 - 0 0 0 0 0 - 4 7 - 16 10 - 8 - 1 - 2 9 11 22 - - 3 - - - 23 - - - 5 16 1 - - 12 2 - - - 6 3 - 4 - 5',
      lru2: '0 0 0 - 0 0 0 0 0 - 7 16 - 10 8 - 1 - 11 - 22 5 16 - - 6 - - 12 5 6 - - 16 - 14 - 12 - - 5 - - - 14 10 - 11 7 -',
      'lru2-recuerda':
        '0 0 0 - 0 0 0 0 0 - 7 16 - 10 8 - 1 - 11 - 22 5 6 - - 12 - - 16 4 9 - 14 5 - 3 23 16 9 - 6 10 - - 12 11 - 7 - -',
      'dos-listas':
        '0 0 0 - 0 0 0 0 0 - 7 16 - 10 8 - 1 - 11 - 22 5 16 - - 6 - - 12 5 3 - - 6 16 14 - 12 - - 5 - - - 14 23 - 10 11 -',
    },
  },
];

const loQueEcha = (suceso: Suceso): string => {
  if (suceso.tipo === 'estaba') return '-';
  return suceso.tipo === 'echa' ? String(suceso.sale.pagina) : '0';
};

describe('echan a las mismas que las clases del capítulo', () => {
  it.each(
    REFERENCIA.flatMap(({ marcos, pide, echa }) =>
      POLITICAS.map((politica) => ({ politica, marcos, pide, echa: echa[politica] })),
    ),
  )('$politica con $marcos marcos', ({ politica, marcos, pide, echa }) => {
    const { sucesos } = hastaElFinal(con(pide, { politica, marcos }));
    expect(sucesos.map(loQueEcha).join(' ')).toBe(echa);
  });
});

describe('un informe que lee la tabla entera', () => {
  const DIA = '1 2 3 1 4 5 1 2 3 1 4 5 11-20 1 2 3 1 4 5';
  const relecturas = (politica: Politica, suyos = 0): number =>
    lecturasDe(
      hastaElFinal(con(DIA, { politica, suyos, marcos: suyos === 0 ? 8 : 8 - suyos })).estado,
      'listas',
    ).leidas - 5;

  it('con LRU y con CLOCK hay que volver a leerlas todas, y con las otras ninguna', () => {
    expect(POLITICAS.map((politica) => relecturas(politica))).toEqual([5, 5, 0, 0, 0]);
  });
  it('si el informe tiene sus marcos, a LRU no le pasa nada', () => {
    expect(relecturas('lru', 2)).toBe(0);
  });
});

it('el ejercicio de echar a la que hacía falta', () => {
  const ultima = (politica: Politica) => hastaElFinal(con('1 1 2 3 4 1', { politica, marcos: 3 })).sucesos;
  expect(ultima('clock').slice(-2)).toMatchObject([
    { tipo: 'echa', sale: { pagina: 1 }, marcas: 3 },
    { tipo: 'echa' },
  ]);
  expect(ultima('lru2').slice(-2)).toMatchObject([{ tipo: 'echa', sale: { pagina: 2 } }, { tipo: 'estaba' }]);
});

it.each([
  ['', 'ninguna página'],
  ['1 a 2', '«a» no se entiende'],
  ['1 30', 'se sale'],
  ['9-3', 'hacia atrás'],
  ['1-24 1-24 1-24', 'Son 72 peticiones'],
])('%j se rechaza y dice por qué', (texto, porque) => {
  const leidas = leerPeticiones(texto);
  expect('error' in leidas ? leidas.error : '').toContain(porque);
});

test.prop([
  fc.constantFrom(...POLITICAS),
  fc.integer({ min: 3, max: 8 }),
  fc.array(fc.integer({ min: 1, max: 24 }), { maxLength: 60 }),
])(
  'nunca hay más páginas que marcos, ni la misma dos veces, ni dos en el mismo sitio',
  (politica, marcos, paginas) => {
    const peticiones = paginas.map((pagina): Peticion => ({ pagina, de: 'listas' }));
    const { estado } = hastaElFinal(iniciar({ politica, marcos, suyos: 0, texto: '', peticiones }));
    expect(estado.dentro.length).toBeLessThanOrEqual(marcos);
    expect(new Set(estado.dentro.map(({ pagina }) => pagina)).size).toBe(estado.dentro.length);
    expect(new Set(estado.dentro.map(({ marco }) => marco)).size).toBe(estado.dentro.length);
    expect(laCola(estado)).toHaveLength(estado.dentro.length);
    if (politica === 'dos-listas')
      expect(estado.dentro.filter(({ fija }) => fija).length).toBeLessThanOrEqual(cabenFijas(marcos));
  },
);
