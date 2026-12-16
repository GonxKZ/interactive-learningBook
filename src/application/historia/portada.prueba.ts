import { describe, expect, it } from 'vitest';
import type { IdCarpeta, IdHito } from '#dominio/compartido/identificadores.ts';
import { arista, grafo, hito } from '#dominio/hipergrafo/_pruebas/historia.ts';
import type { Hito } from '#dominio/hipergrafo/hipergrafo.ts';
import { prepararCorte } from './corte.ts';
import { modeloDelCorte, ordenDelEje } from './portada.ts';
import type { MedidasDelCorte } from './portada.ts';
import type { Volumen } from './volumenes.ts';

const SILICIO: IdCarpeta = '01_fundamentos_calculo_y_maquina';
const SISTEMA: IdCarpeta = '03_sistema_operativo_y_memoria_virtual';
const VOLUMENES: readonly Volumen[] = [
  { numero: 1, nombre: 'Silicio', carpetas: [SILICIO] },
  { numero: 2, nombre: 'Sistema', carpetas: [SISTEMA] },
];

const enCarpeta = (id: IdHito, anio: number, carpeta: IdCarpeta): Hito => ({
  ...hito(id, anio, 'hilo', [carpeta]),
  era: '2000-2010: Única',
});

const hipergrafo = grafo(
  [
    enCarpeta('ms-2000-a', 2000, SILICIO),
    enCarpeta('ms-2001-b', 2001, SILICIO),
    enCarpeta('ms-2004-c', 2004, SISTEMA),
    enCarpeta('ms-2006-e', 2006, SISTEMA),
    enCarpeta('ms-2010-d', 2010, SILICIO),
  ],
  [arista('e-001', 'ms-2000-a', 'ms-2001-b'), arista('e-002', 'ms-2001-b', 'ms-2010-d')],
);
const entrada = { hipergrafo, volumenes: VOLUMENES, plan: [] };

/** Medidas redondas para poder hacer las cuentas a mano. El lapso de la historia es de 10 años. */
const medidas: MedidasDelCorte = {
  disposiciones: [
    { separacion: 1, nombres: 4 },
    { separacion: 2, nombres: 1 },
  ],
  margen: 1,
  radio: 0.25,
  hueco: 0.5,
  letra: 1,
  relleno: 0.25,
  separacion: 0,
  holgura: 0.5,
  paso: 0.25,
};

const TEXTOS = new Map<IdHito, string>([
  ['ms-2000-a', 'Aaaa'],
  ['ms-2001-b', 'Bb'],
  ['ms-2004-c', 'Cccccc'],
  ['ms-2006-e', 'E'],
  ['ms-2010-d', 'Ddd'],
]);
/** Cada letra mide medio em, y cada año del eje dos. */
const medir = (texto: string): number => (/^\d{4}$/u.test(texto) ? 2 : texto.length / 2);

const modelo = modeloDelCorte(entrada, TEXTOS, medir, medidas);
const delHito = (id: IdHito) => modelo.hitos.find((elHito) => elHito.id === id);

describe('las disposiciones del corte', () => {
  it('usan la de menos filas en cuanto el marco deja sus marcas separadas por el hueco', () => {
    // Dos marcas a 1 año: 1·k ≥ 2·0,25 + 0,5 pide k ≥ 1 rem por año, un plano de 10 + 2·1 y los nombres.
    // A 2 años basta k ≥ 0,5: un plano de 5 + 2 y una columna de nombres de 1.
    expect(modelo.tramos).toEqual([
      { desde: 16, hasta: null },
      { desde: 8, hasta: 16 },
    ]);
  });

  it('dejan de encoger el plano por debajo de la más estrecha: el marco se desplaza', () => {
    expect(modelo.planoMinimo).toBe(7);
  });

  it('se niegan a ir de la más estrecha a la más ancha', () => {
    const alReves = { ...medidas, disposiciones: [...medidas.disposiciones].reverse() };
    expect(() => modeloDelCorte(entrada, TEXTOS, medir, alReves)).toThrow(
      new RangeError(
        'La disposición 1 pide un marco de 8 rem y la 2, de 16: tienen que ir de la que pide más a la que pide menos',
      ),
    );
    expect(() => modeloDelCorte(entrada, TEXTOS, medir, { ...medidas, disposiciones: [] })).toThrow(
      new RangeError('Hace falta al menos una disposición'),
    );
  });

  it('ponen cada hito en la fila que le da el corte con su separación', () => {
    for (const [indice, { separacion }] of medidas.disposiciones.entries()) {
      const vista = prepararCorte(entrada, { separacion });
      for (const { id, fila } of vista.hitos) expect(delHito(id)?.filas[indice]).toBe(fila);
    }
    expect(modelo.estratos.map(({ romano, nombre, filas }) => [romano, nombre, filas])).toEqual([
      ['I', 'Silicio', [1, 2]],
      ['II', 'Sistema', [1, 1]],
      ['III', 'Volumen III', [1, 1]],
      ['IV', 'Volumen IV', [1, 1]],
      ['V', 'Volumen V', [1, 1]],
      ['VI', 'Volumen VI', [1, 1]],
      ['VII', 'Volumen VII', [1, 1]],
      ['VIII', 'Volumen VIII', [1, 1]],
    ]);
  });

  it('sitúan cada hito entre el primer año, 0, y el último, 1', () => {
    expect(modelo.hitos.map(({ id, x }) => [id, x])).toEqual([
      ['ms-2000-a', 0],
      ['ms-2001-b', 0.1],
      ['ms-2004-c', 0.4],
      ['ms-2006-e', 0.6],
      ['ms-2010-d', 1],
    ]);
  });

  it('trazan las vetas de cada disposición entre los hitos que unen', () => {
    expect(modelo.vetas.filter(({ disposicion }) => disposicion === 0)).toEqual([
      { disposicion: 0, desde: 'ms-2000-a', hacia: 'ms-2001-b', estrato: 1, fila: 0, inicio: 0, fin: 0.1 },
      { disposicion: 0, desde: 'ms-2001-b', hacia: 'ms-2010-d', estrato: 1, fila: 0, inicio: 0.1, fin: 1 },
    ]);
  });
});

describe('los rótulos del corte', () => {
  it('reservan lo que mide su texto más el relleno de los dos lados', () => {
    expect(delHito('ms-2000-a')?.rotulo).toMatchObject({ texto: 'Aaaa', ancho: 2.5 });
    expect(delHito('ms-2010-d')?.rotulo).toMatchObject({ texto: 'Ddd', ancho: 2 });
  });

  it('van a la derecha de su marca y, si no caben, a la izquierda', () => {
    // El último hito no cabe a la derecha: se saldría del margen.
    expect(delHito('ms-2010-d')?.rotulo.desplazamientos).toEqual([-2, -2]);
    expect(delHito('ms-2000-a')?.rotulo.desplazamientos).toEqual([0, 0]);
  });

  it('dicen desde qué ancho del marco se ven, y el que cabe en el plano más estrecho se ve siempre', () => {
    // «Aaaa» mide 2,5 y empieza en su marca: a la derecha cabe sin chocar con nadie en cualquier plano.
    expect(delHito('ms-2000-a')?.rotulo.desde).toEqual([16, 0]);
    // «Bb» va a la derecha de su marca, a un año de «Aaaa»: necesita 2,5 + 0,5 rem en un año.
    // Con la primera disposición eso es un plano de 30 + 2 y 4 de nombres: 36.
    expect(delHito('ms-2001-b')?.rotulo.desde[0]).toBe(36);
  });

  it('no se ven en una disposición si solo cabrían en un marco más ancho que el de la siguiente', () => {
    // «E» va dos años después de «Cccccc», en su misma fila: necesita (3,5 + 0,5) / 2 = 2 rem por año.
    // En la primera disposición eso es un marco de 20 + 2 + 4 = 26; en la segunda, 20 + 2 + 1 = 23, y
    // desde 16 ya se usa la primera.
    expect(delHito('ms-2006-e')?.rotulo.desde).toEqual([26, null]);
  });

  it('se niegan a dibujar un hito sin rótulo', () => {
    const sinUno = new Map([...TEXTOS].filter(([id]) => id !== 'ms-2004-c'));
    expect(() => modeloDelCorte(entrada, sinUno, medir, medidas)).toThrow(
      new RangeError('Falta el rótulo de ms-2004-c'),
    );
  });
});

describe('el eje de los años', () => {
  it('elige primero la década del centro, después los extremos y luego va partiendo los huecos', () => {
    expect(ordenDelEje([1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020])).toEqual([
      1980, 1940, 2020, 1960, 2000, 1950, 1970, 1990, 2010,
    ]);
    expect(ordenDelEje([2000, 2010])).toEqual([2000, 2010]);
    expect(ordenDelEje([])).toEqual([]);
  });

  it('marca las décadas que caen dentro de la historia, centradas en su año', () => {
    expect(modelo.eje.map(({ anio, x, ancho }) => [anio, x, ancho])).toEqual([
      [2000, 0, 2],
      [2010, 1, 2],
    ]);
    // Los dos años necesitan 2 + 0,5 rem en diez años: k ≥ 0,25, que cabe en cualquier marco.
    expect(modelo.eje.map(({ desde }) => desde)).toEqual([
      [16, 0],
      [16, 0],
    ]);
  });
});
