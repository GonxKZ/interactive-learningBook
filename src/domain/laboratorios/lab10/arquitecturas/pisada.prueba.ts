import { describe, expect, it } from 'vitest';
import { NIVELES_ZEN4 } from '../../lab02/comun/cache.ts';
import { disponer } from './disposicion.ts';
import type { Mundo } from './disposicion.ts';
import { mesaDeArquitecturas } from './mesa.ts';
import { BYTES_POR_LINEA, datosQueToca, nivelQueLaGuarda, pisada } from './pisada.ts';

const mundo: Mundo = { cuantas: 1024, semilla: 1, clases: 3, bytesFrios: 0, barajados: false };

describe('las líneas que pisa un fotograma con muchas partículas', () => {
  it('los objetos gastan más de una línea por partícula, y los arrays, menos de media', () => {
    const objetos = pisada('objetos', mundo);
    const campos = pisada('campos', mundo);
    // Un puntero, el puntero a la tabla virtual y los siete números calientes: 44 bytes, y las tres tablas.
    expect(objetos.bytes).toBe(1024 * (8 + 8 + 28) + 3 * 8);
    expect(campos.bytes).toBe(1024 * 28);
    // Los de metralla ocupan 80 bytes con su cabecera, y algunos caen entre dos líneas.
    expect(objetos.lineas).toBeGreaterThan(1024 + 128);
    expect(campos.lineas).toBeLessThan(1024 / 2);
  });

  it('el ECS pasa varias veces por las mismas líneas, y los demás, una', () => {
    const ecs = pisada('ecs', mundo);
    expect(ecs.pedidas).toBeGreaterThan(ecs.lineas * 1.5);
    expect(pisada('tabla', mundo)).toMatchObject({ pedidas: pisada('tabla', mundo).lineas });
  });

  it.each([
    [512, 'L1d'],
    [513, 'L2'],
    [16_384, 'L2'],
    [16_385, 'L3'],
    // La L3 de Zen 4 es exclusiva: lo que ya está en L2 no ocupa sitio en ella.
    [16_384 + 262_144, 'L3'],
    [16_384 + 262_145, 'memoria'],
  ])('%i líneas caben como mucho en %s', (lineas, nivel) => {
    expect(nivelQueLaGuarda(lineas)).toBe(nivel);
  });

  it('la L1 de verdad empieza a echar líneas de los arrays con las partículas que dice la ficha', () => {
    const [L1] = NIVELES_ZEN4;
    const conjuntos = L1.bytes / L1.vias / BYTES_POR_LINEA;
    /** Las líneas que le tocan al conjunto más cargado. */
    const masCargado = (cuantas: number): number => {
      const { fichas, visitas } = disponer('campos', { ...mundo, cuantas });
      const lineas = new Set(
        visitas.flatMap(({ particula, sistema }) => {
          const ficha = fichas[particula];
          return ficha === undefined
            ? []
            : datosQueToca(ficha, sistema).map(({ direccion }) => Math.floor(direccion / BYTES_POR_LINEA));
        }),
      );
      return Math.max(
        ...Array.from(
          { length: conjuntos },
          (_, conjunto) => [...lineas].filter((linea) => linea % conjuntos === conjunto).length,
        ),
      );
    };
    expect([masCargado(1014), masCargado(1015)]).toEqual([L1.vias, L1.vias + 1]);
    expect(mesaDeArquitecturas.ficha.omite.join(' ')).toContain('desde 1015 partículas');
  });
});
