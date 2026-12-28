import { describe, expect, it } from 'vitest';
import { mesaDeLaMemoriaExterna } from '#dominio/instrumentos/ins-memoria-externa/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-memoria-externa/motor.ts';
import { cabeEntera, costes, huecosDe, tablaDe } from './geometria.ts';
import { viajes } from './viajes.ts';

const { motor, escenarios } = mesaDeLaMemoriaExterna;

function configuracionDe(escena: string, cual: 'primera' | 'segunda' = 'primera'): Configuracion {
  const buscada = escenarios.find(({ id }) => id === escena);
  const configuracion = cual === 'primera' ? buscada?.configuracion : buscada?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`No hay escena «${escena}»`);
  return configuracion;
}

function trasLeer(configuracion: Configuracion, lecturas: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < lecturas; i += 1) ({ estado } = motor.reducir(estado, { tipo: 'leer' }));
  return estado;
}

const porFilas = configuracionDe('filas-o-columnas');
const porColumnas = configuracionDe('filas-o-columnas', 'segunda');

describe('lo que cuesta cada dato', () => {
  it('por filas viaja el primero de cada bloque, y por columnas, todos', () => {
    const viajan = (configuracion: Configuracion): readonly number[] =>
      [...costes(motor.iniciar(configuracion))].flatMap(([dato, coste]) => (coste === 'viaje' ? dato : []));
    expect(viajan(porFilas)).toEqual(Array.from({ length: 16 }, (_, bloque) => bloque * 4));
    expect(viajan(porColumnas)).toHaveLength(64);
  });

  it.each([
    ['filas-o-columnas', 40],
    ['barajados', 40],
    ['cuanta-memoria-hace-falta', 200],
  ] as const)('en «%s», lo pintado suma lo mismo que cuenta el motor', (escena, lecturas) => {
    const estado = trasLeer(configuracionDe(escena), lecturas);
    const casillas = tablaDe(estado).flatMap((bloque) => bloque.casillas);
    expect(casillas.filter(({ coste }) => coste === 'viaje')).toHaveLength(estado.viajes);
    expect(casillas.filter(({ coste }) => coste === 'gratis')).toHaveLength(estado.gratis);
    expect(casillas.filter(({ ahora }) => ahora).map(({ dato }) => dato)).toEqual([
      estado.orden[lecturas - 1],
    ]);
  });
});

describe('la tabla', () => {
  it('va cortada en bloques, y marca los que tienen copia cerca', () => {
    const tabla = tablaDe(trasLeer(porFilas, 20));
    expect(tabla).toHaveLength(16);
    expect(tabla[4]).toEqual({
      id: 'lejos/4',
      numero: 4,
      cerca: true,
      casillas: [
        { id: 'lejos/4/16', dato: 16, coste: 'viaje', ahora: false },
        { id: 'lejos/4/17', dato: 17, coste: 'gratis', ahora: false },
        { id: 'lejos/4/18', dato: 18, coste: 'gratis', ahora: false },
        { id: 'lejos/4/19', dato: 19, coste: 'gratis', ahora: true },
      ],
    });
    expect(tabla.filter(({ cerca }) => cerca).map(({ numero }) => numero)).toEqual([1, 2, 3, 4]);
  });

  it('si no sale un número justo de bloques, el último va a medias', () => {
    const tabla = tablaDe(motor.iniciar({ ...porFilas, filas: 3, columnas: 3 }));
    expect(tabla.map(({ casillas }) => casillas.length)).toEqual([4, 4, 1]);
  });

  it('se dibuja entera hasta ocho por ocho', () => {
    expect(cabeEntera(porFilas)).toBe(true);
    expect(cabeEntera({ ...porFilas, filas: 9 })).toBe(false);
    expect(cabeEntera({ ...porFilas, columnas: 9 })).toBe(false);
  });
});

describe('la memoria de cerca', () => {
  it('va del último usado al primero que se olvidará', () => {
    expect(huecosDe(trasLeer(porFilas, 20))).toEqual([
      { bloque: 4, siguienteEnIrse: false, leido: 3 },
      { bloque: 3, siguienteEnIrse: false, leido: null },
      { bloque: 2, siguienteEnIrse: false, leido: null },
      { bloque: 1, siguienteEnIrse: true, leido: null },
    ]);
  });

  it('mientras quedan huecos no señala a ninguno', () => {
    const huecos = huecosDe(trasLeer(porFilas, 5));
    expect(huecos.map(({ bloque }) => bloque)).toEqual([1, 0, null, null]);
    expect(huecos.some(({ siguienteEnIrse }) => siguienteEnIrse)).toBe(false);
  });

  it('el que señala es el que olvida el motor', () => {
    for (let lecturas = 4; lecturas < 63; lecturas += 1) {
      const antes = trasLeer(porColumnas, lecturas);
      const seIra = huecosDe(antes).find(({ siguienteEnIrse }) => siguienteEnIrse)?.bloque;
      const despues = trasLeer(porColumnas, lecturas + 1);
      expect(despues.viajes).toBe(antes.viajes + 1);
      expect(despues.cerca.map(({ bloque }) => bloque)).not.toContain(seIra);
    }
  });
});

describe('lo que viaja', () => {
  it('el bloque entero cuando no está cerca, y nada cuando ya está', () => {
    expect(viajes({ anterior: trasLeer(porFilas, 4), estado: trasLeer(porFilas, 5) })).toEqual([
      { desde: 'lejos/1', hacia: 'cerca/1', que: 'bloque 1', tramo: [0, 1] },
    ]);
    expect(viajes({ anterior: trasLeer(porFilas, 5), estado: trasLeer(porFilas, 6) })).toEqual([]);
  });

  it('al leer una columna de golpe, los que quedan cerca llegan uno detrás de otro', () => {
    const anterior = motor.iniciar(porColumnas);
    const { estado } = motor.reducir(anterior, { tipo: 'linea' });
    const suyos = viajes({ anterior, estado });
    expect(suyos.map(({ que }) => que)).toEqual(['bloque 8', 'bloque 10', 'bloque 12', 'bloque 14']);
    expect(suyos.map(({ tramo }) => tramo)).toEqual([
      [0, 0.25],
      [0.25, 0.5],
      [0.5, 0.75],
      [0.75, 1],
    ]);
  });
});
