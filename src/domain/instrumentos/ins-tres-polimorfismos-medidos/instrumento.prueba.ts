import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { terminar } from '../../laboratorios/nucleo/_pruebas/terminar.ts';
import { MEDIDO, tresPolimorfismos } from './instrumento.ts';
import type { Configuracion, Estado } from './instrumento.ts';
import { DATOS, LINEA, lineasDe, LLEGAN, MANERAS, recorrido, VARIANTE, zonasDe } from './memoria.ts';
import type { Manera, Orden } from './memoria.ts';

const { motor, escenarios } = tresPolimorfismos;
probarMesa(tresPolimorfismos);

const ORDENES = ['desordenadas', 'ordenadas', 'pedidas-en-orden'] as const;
const acabar = (orden: Orden, caben = 4): Estado => terminar(motor, motor.iniciar({ orden, caben }));
const cuentas = (estado: Estado, que: 'viajes' | 'fallos'): readonly number[] =>
  MANERAS.map((manera) => estado.cuentas[manera][que]);

/** Un renglón de una de las tablas que se grabaron al ejecutar los ejemplos. */
function grabado(ejemplo: 'medir' | 'fallos', nombre: string): readonly number[] {
  const texto = readFileSync(
    new URL(`../../../../ejemplos/genericos-o-virtuales/${ejemplo}/resultados.json`, import.meta.url),
    'utf8',
  );
  const [, numeros = ''] = new RegExp(`(?:\\\\n|")${nombre} +([\\d. ]+)\\\\n`, 'u').exec(texto) ?? [];
  return numeros.trim().split(/ +/u).map(Number);
}

describe('dónde está cada cosa', () => {
  test('hay ocho de cada clase, y cambian de clase dos veces de cada tres', () => {
    for (const clase of [0, 1, 2]) expect(LLEGAN.filter((una) => una === clase)).toHaveLength(8);
    expect(LLEGAN.filter((clase, i) => clase !== LLEGAN[i - 1])).toHaveLength(16);
  });

  test.each(ORDENES)('%s: cada manera recorre las veinticuatro, una vez cada una', (orden) => {
    for (const manera of MANERAS) {
      const figuras = recorrido(manera, orden).map((toca) => toca.at(-1)?.figura ?? -1);
      expect([...figuras].sort((a, b) => a - b)).toEqual(LLEGAN.map((_, i) => i));
    }
  });

  test('ninguna cosa pisa a otra', () => {
    for (const manera of MANERAS) {
      const puestos = zonasDe(manera, 'desordenadas').flatMap((zona) => zona.puestos);
      puestos.slice(1).forEach(({ desde }, i) => {
        const antes = puestos[i];
        expect(desde).toBeGreaterThanOrEqual((antes?.desde ?? 0) + (antes?.mide ?? 0));
      });
    }
  });

  test('una figura de 24 bytes puede quedar partida entre dos líneas', () => {
    expect(lineasDe({ desde: 2 * VARIANTE, mide: VARIANTE })).toEqual([0, 1]);
    expect(lineasDe({ desde: LINEA, mide: LINEA })).toEqual([1]);
  });

  test('por figura ocupan lo que midió el ejemplo', () => {
    const datos = (DATOS[0] + DATOS[1] + DATOS[2]) / 3;
    expect(Math.floor(datos)).toBe(13);
    const texto = readFileSync(
      new URL('../../../../ejemplos/genericos-o-virtuales/medir/resultados.json', import.meta.url),
      'utf8',
    );
    // El puntero de la lista, el de la tabla y los datos.
    for (const bytes of [Math.floor(datos), VARIANTE, Math.floor(8 + 8 + datos)]) {
      expect(texto).toContain(`${bytes} bytes por figura`);
    }
  });
});

describe('lo que cuesta', () => {
  test.each<[Orden, readonly number[], readonly number[]]>([
    ['desordenadas', [15, 9, 5], [16, 16, 0]],
    ['ordenadas', [22, 9, 5], [3, 3, 0]],
    ['pedidas-en-orden', [15, 9, 5], [3, 3, 0]],
  ])('%s', (orden, viajes, fallos) => {
    const estado = acabar(orden);
    expect(cuentas(estado, 'viajes')).toEqual(viajes);
    expect(cuentas(estado, 'fallos')).toEqual(fallos);
  });

  test('si cabe todo en la caché, ordenar los punteros no cuesta ningún viaje', () => {
    expect(cuentas(acabar('ordenadas', 16), 'viajes')).toEqual([15, 9, 5]);
  });

  test('sube y baja lo mismo que en el procesador simulado del ejemplo', () => {
    const [saltos = 0, memoria = 0] = grabado('fallos', 'virtual');
    const [saltosDespues = 0, memoriaDespues = 0] = grabado('fallos', 'punteros_ordenados');
    expect(saltosDespues).toBeLessThan(saltos / 1000);
    // Allí los viajes suben un 44 %, y aquí, un 47.
    expect(memoriaDespues / memoria).toBeCloseTo(22 / 15, 1);
    expect(grabado('fallos', 'pedidas_en_orden')[1]).toBeCloseTo(memoria, -1);
  });

  test('los tiempos son los que se grabaron', () => {
    const tiempo = (nombre: string) => grabado('medir', nombre)[0];
    expect(MEDIDO.desordenadas).toEqual({
      virtual: tiempo('virtual'),
      variant: tiempo('variant'),
      plantilla: tiempo('plantilla'),
    });
    expect(MEDIDO.ordenadas.virtual).toBe(tiempo('punteros_ordenados'));
    expect(MEDIDO.ordenadas.variant).toBe(tiempo('figuras_ordenadas'));
    expect(MEDIDO['pedidas-en-orden'].virtual).toBe(tiempo('pedidas_en_orden'));
  });

  test('la lista de `variant` es la misma ordenada que pedida en orden', () => {
    expect(recorrido('variant', 'ordenadas')).toEqual(recorrido('variant', 'pedidas-en-orden'));
  });
});

test('cuenta lo que ha hecho cada una', () => {
  const contar = (estado: Estado): string =>
    motor
      .reducir(estado, { tipo: 'avanzar' })
      .sucesos.map((suceso) => motor.narrar(suceso).texto)
      .join();
  const inicial = motor.iniciar({ orden: 'desordenadas', caben: 4 });
  expect(contar(inicial)).toBe(
    'Figura 1 de cada lista. `virtual` trae dos líneas y falla el salto. `variant` trae una línea y falla el salto. La plantilla trae una línea.',
  );
  expect(contar(acabar('desordenadas'))).toBe('Las tres han sumado ya todas las áreas.');
});

test('las respuestas salen de las historias', () => {
  const final = (configuracion: Configuracion) => ({
    estado: terminar(motor, motor.iniciar(configuracion)),
    terminada: true,
  });
  const respuestas = escenarios.flatMap(({ configuracion, comparar, prediccion }) => {
    if (prediccion === undefined) return [];
    const uno = final(configuracion);
    if (prediccion.segun !== 'las-dos-historias') return [prediccion.opciones[prediccion.correcta([uno])]];
    return comparar === undefined
      ? []
      : [prediccion.opciones[prediccion.correcta([uno, final(comparar.configuracion)])]];
  });
  expect(respuestas).toEqual(['El triple', 'Falla menos saltos y hace más viajes']);
});

const porManera = (estado: Estado, manera: Manera): string => motor.examinar(estado, manera)?.valor ?? '';
test('cada línea dice qué lleva y dónde está', () => {
  const estado = acabar('desordenadas');
  expect(porManera(estado, 'virtual')).toBe('15 viajes y 16 saltos fallados');
  const mirar = (id: string): readonly [string, string] => {
    const pieza = motor.examinar(estado, id);
    return [pieza?.explicacion ?? '', pieza?.valor ?? ''];
  };
  expect(mirar('virtual/linea-0')).toEqual([
    'Ocho punteros de la lista, uno detrás de otro.',
    'ya no está en la caché',
  ]);
  expect(mirar('virtual/linea-14')[1]).toBe('en la caché');
  expect(mirar('variant/linea-0')[0]).toBe(
    'Tres figuras seguidas, y alguna a medias, porque 24 bytes no caben justos en 64.',
  );
  expect(mirar('plantilla/linea-0')[0]).toBe('Ocho figuras de la lista de `Circulo`, solo con sus datos.');
  expect(motor.examinar(estado, 'plantilla/linea-5')).toBeNull();
});
