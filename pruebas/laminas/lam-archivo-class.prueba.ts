/** El archivo dibujado, contra lo que leen de `Suma.class` los programas del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-archivo-class/lamina.ts';
import {
  BYTES,
  CONSTANTES,
  estadoDelPaso,
  montaje,
  PIEZA_DEL_BYTE,
  REPOSO,
} from '#contenido/laminas/lam-archivo-class/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-archivo-class/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const salida = readFileSync('ejemplos/jvm/suma/resultados.json', 'utf8').replaceAll('\\n', '\n');
const enHex = (byte = -1): string => byte.toString(16).padStart(2, '0');

const los = (empieza: string, estado: Estado): readonly Solido[] =>
  montaje(estado).solidos.filter(({ id }) => id.startsWith(empieza));
const textos = (solidos: readonly Solido[]): readonly string[] =>
  solidos.flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));
/** Los bytes de una pieza y de sus partes. */
const bytesDe = (pieza: string): readonly number[] =>
  PIEZA_DEL_BYTE.flatMap((suya, i) => (suya === pieza || suya.startsWith(`${pieza}/`) ? [i] : []));
const seguidos = (desde: number, hasta: number): readonly number[] =>
  Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

describe('los bytes', () => {
  it('son 498, y los que retoca el capítulo están donde él dice', () => {
    expect(BYTES).toHaveLength(498);
    const retocados = [...salida.matchAll(/byte (\d+) del archivo: ([0-9a-f]{2}) por/gu)];
    expect(retocados.length).toBeGreaterThan(4);
    for (const [, donde, valia] of retocados) expect(enHex(BYTES[Number(donde)]), donde).toBe(valia);
  });

  it('dan la misma tabla de constantes que imprime `clase.py`', () => {
    const impresas = [...salida.matchAll(/^ {2}[ \d]\d ([A-Z]\w+) +(.*)$/gmu)].map(
      ([, clase, datos = '']) => {
        const [, numeros] = /^((?:\d+ )*\d+) {2,}/u.exec(datos) ?? [];
        return `${String(clase)} ${numeros ?? datos}`;
      },
    );
    expect(CONSTANTES).toHaveLength(31);
    expect(
      CONSTANTES.map(({ clase, datos }) => `${clase} ${typeof datos === 'string' ? datos : datos.join(' ')}`),
    ).toEqual(impresas);
  });

  it('se reparten como dice la ficha', () => {
    expect(bytesDe('cabecera/magia')).toEqual(seguidos(0, 3));
    expect(bytesDe('cabecera')).toEqual(seguidos(0, 7));
    expect(bytesDe('constantes')).toEqual(seguidos(8, 303));
    expect(bytesDe('identidad')).toEqual(seguidos(304, 311));
    expect(bytesDe('campos')).toEqual(seguidos(312, 313));
    expect(bytesDe('metodos')).toEqual(seguidos(314, 487));
    expect(bytesDe('atributos')).toEqual(seguidos(488, 497));
    expect(bytesDe('metodos/suma')).toHaveLength(73);
  });
});

describe('en el papel', () => {
  it('está cada byte una vez, y es de la pieza que le toca', () => {
    const dibujados = los('byte/', REPOSO);
    expect(dibujados.map(({ pieza }) => pieza)).toEqual(PIEZA_DEL_BYTE);
  });

  it('las instrucciones de `suma` son las de `javap`', () => {
    // iload_0, iload_1, iadd, istore_2, iload_2, bipush 10, if_icmple +6, iinc 2 -10, iload_2, ireturn.
    expect(textos(los('instruccion/', REPOSO))).toEqual(
      '1a 1b 60 3d 1c 10 0a a4 00 06 84 02 f6 1c ac'.split(' '),
    );
  });

  it('cada hilo va de un número a la constante que tiene ese número', () => {
    const { solidos } = montaje(REPOSO);
    const hilos = solidos.flatMap((solido) =>
      solido.forma === 'hilo' && solido.id.startsWith('va/') ? [solido] : [],
    );
    expect(hilos).toHaveLength(8);
    /** El letrero que está más cerca de un punto. */
    const loQuePone = ([x, y, z]: readonly [number, number, number], quien: string): string | undefined =>
      solidos
        .filter(({ id, impresos = [] }) => id.startsWith(quien) && impresos.length > 0)
        .toSorted((una, otra) => {
          const lejos = ({ en }: Solido): number => Math.hypot(en[0] - x, en[1] - y, en[2] - z);
          return lejos(una) - lejos(otra);
        })[0]?.impresos?.[0]?.texto;
    for (const hilo of hilos) {
      const numero = loQuePone(hilo.hasta, 'numero/');
      const dice = loQuePone(hilo.en, 'dice/');
      expect(dice === '0d' ? '13' : dice, hilo.id).toBe(numero);
    }
  });
});

describe('de la llamada al método', () => {
  const CAMINO = 'de-la-llamada-al-metodo';
  const seLee = (paso: number): readonly string[] =>
    textos(
      montaje(estadoDelPaso(CAMINO, paso)).solidos.filter(({ id }) => /^(?:dice|numero|letras)\//u.test(id)),
    );

  it('las constantes se abren una detrás de otra', () => {
    expect(seLee(0)).toEqual(['b8', '00', '0d']);
    expect(seLee(1)).toEqual(['b8', '00', '0d', '13', '14', '15']);
    expect(seLee(2)).toEqual([...seLee(1), '14', '16']);
    expect(seLee(3)).toEqual([...seLee(2), '15', '17', '18']);
    expect(seLee(4)).toEqual([...seLee(3), '16', 'Suma', '17', 'suma', '18', '(II)I']);
    expect(seLee(5)).toEqual([...seLee(4), '17', '18']);
  });

  it('en cada paso de los dos recorridos se enciende la pieza de la que se habla', () => {
    for (const { id, pasos } of lamina.recorridos)
      pasos.forEach(({ pieza }, paso) => {
        const { solidos } = montaje(estadoDelPaso(id, paso));
        const encendidas = new Set(solidos.filter(({ luz = 0 }) => luz > 0.6).map((solido) => solido.pieza));
        expect(encendidas.size, `${id}, ${String(paso)}`).toBeGreaterThan(0);
        for (const una of encendidas)
          expect(una === pieza || una?.startsWith(`${pieza}/`), String(una)).toBe(true);
      });
  });
});

describe('los rótulos', () => {
  /** Los bytes que quedan detrás de un rótulo en cuesta, desde la cámara de la lámina. */
  const tapados = (id: string): readonly number[] => {
    const { pose, solidos } = montaje(REPOSO);
    const rotulo = solidos.find((uno) => uno.id === id);
    if (rotulo === undefined || !('mide' in rotulo)) throw new RangeError(`No hay «${id}»`);
    const [ancho, , alto] = rotulo.mide;
    const rad = (grados: number): number => (grados * Math.PI) / 180;
    const [sube, entra] = [Math.sin(rad(35)), Math.cos(rad(35))];
    const [g, h] = [rad(pose.grados), rad(pose.altura)];
    const [dx, dy, dz] = [Math.sin(g) * Math.cos(h), Math.sin(h), Math.cos(g) * Math.cos(h)];
    // La esquina de delante, que es de donde sale la cuesta.
    const [x, y, z] = [
      rotulo.en[0],
      rotulo.en[1] - (alto / 2) * sube + 0.25,
      rotulo.en[2] + (alto / 2) * entra,
    ];
    return solidos.flatMap((uno) => {
      const cual = /^byte\/(\d+)$/u.exec(uno.id)?.[1];
      if (cual === undefined || !('mide' in uno)) return [];
      const [haciaY, haciaZ] = [y - uno.en[1] - uno.mide[1], z - uno.en[2]];
      const det = dy * entra + dz * sube;
      const lejos = (haciaY * entra + haciaZ * sube) / det;
      const cuesta = (dy * haciaZ - dz * haciaY) / det;
      const donde = uno.en[0] + lejos * dx;
      return lejos > 0 && cuesta > 0 && cuesta < alto && Math.abs(donde - x) < ancho / 2
        ? [Number(cual)]
        : [];
    });
  };

  it.each(['constantes', 'metodos'])('el de %s no tapa ningún byte de los que se abren', (cual) => {
    const suyos = tapados(`rotulo/${cual}`);
    expect(suyos.length).toBeGreaterThan(10);
    const sinNombre = new Set(['constantes', 'metodos']);
    expect(suyos.filter((i) => !sinNombre.has(PIEZA_DEL_BYTE[i] ?? ''))).toEqual([]);
  });
});
