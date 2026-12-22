import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-un-periferico-por-dentro/lamina.ts';
import {
  REPOSO,
  ENCENDER,
  escribir,
  estadoDelPaso,
  etapa,
  GPIOC,
  leer,
  luce,
  montaje,
  RCC_APB2ENR,
} from '#contenido/laminas/lam-un-periferico-por-dentro/montaje.ts';
import type { EstadoDelPuerto } from '#contenido/laminas/lam-un-periferico-por-dentro/montaje.ts';
import { camaraDe } from '#dominio/montaje/camara.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const CRH = GPIOC + 0x04;
const BSRR = GPIOC + 0x10;
const BRR = GPIOC + 0x14;
const encendida = ENCENDER.at(-1) ?? REPOSO;

const solidosDe = (estado: EstadoDelPuerto): readonly Solido[] =>
  niveles(montaje(estado)).flatMap(({ solidos }) => solidos);
const solido = (estado: EstadoDelPuerto, id: string): Solido | undefined =>
  solidosDe(estado).find((uno) => uno.id === id);

/** Si una caja recta corta la línea que va de un punto a otro. */
function seInterpone(caja: Solido | undefined, desde: V3, hasta: V3): boolean {
  if (caja?.forma !== 'caja') return false;
  const [[x, y, z], [ancho, alto, fondo]] = [caja.en, caja.mide];
  const [minimo, maximo] = [
    [x - ancho / 2, y, z - fondo / 2],
    [x + ancho / 2, y + alto, z + fondo / 2],
  ] as const;
  const tramos = ([0, 1, 2] as const).map((k) => {
    const cortes = [minimo[k], maximo[k]].map((borde) => (borde - desde[k]) / (hasta[k] - desde[k] || 1e-9));
    return [Math.min(...cortes), Math.max(...cortes)] as const;
  });
  return Math.max(0, ...tramos.map(([entra]) => entra)) < Math.min(1, ...tramos.map(([, sale]) => sale));
}

describe('el puerto C', () => {
  it('hace los cuatro accesos de led.c, el primero de lectura, y la luz se enciende con el último', () => {
    expect(ENCENDER.map(({ acceso }) => acceso)).toEqual([
      null,
      { direccion: RCC_APB2ENR, dato: 0, escribe: false },
      { direccion: RCC_APB2ENR, dato: 1 << 4, escribe: true },
      { direccion: CRH, dato: 0x4444_4411, escribe: true },
      { direccion: BSRR, dato: 1 << 8, escribe: true },
    ]);
    expect(ENCENDER.map((estado) => luce(estado))).toEqual([false, false, false, false, true]);
  });

  it('una lectura da lo que hay y no cambia ningún registro', () => {
    const leidas = [
      [RCC_APB2ENR, 1 << 4],
      [GPIOC, 0x4444_4444],
      [CRH, 0x4444_4411],
      [GPIOC + 0x0c, 1 << 8],
      [BSRR, 0],
    ] as const;
    for (const [direccion, dato] of leidas) {
      const despues = leer(encendida, direccion);
      expect(despues.acceso).toEqual({ direccion, dato, escribe: false });
      expect({ ...despues, acceso: null }).toEqual({ ...encendida, acceso: null, bsrr: 0 });
    }
  });

  it('sin reloj, leer da 0', () => {
    expect(leer(REPOSO, CRH).acceso?.dato).toBe(0);
  });

  it('APB2ENR se acuerda de los demás periféricos y deja a 0 los bits reservados', () => {
    expect(escribir(REPOSO, RCC_APB2ENR, 0x14).apb2enr).toBe(0x14);
    expect(escribir(REPOSO, RCC_APB2ENR, 0x04).apb2enr).toBe(0x04);
    expect(escribir(REPOSO, RCC_APB2ENR, 0xffff_ffff).apb2enr).toBe(0x0007_5bfd);
    expect(escribir(escribir(REPOSO, RCC_APB2ENR, 0x04), BSRR, 1 << 8).odr).toBe(0);
  });

  it.each([
    ['empuja hacia los dos lados', 0x1, ['abajo', 'arriba']],
    ['de drenador abierto', 0x5, ['abajo', 'ninguno']],
    ['de otro periférico, que empuja', 0x9, ['ninguno', 'ninguno']],
    ['de otro periférico, de drenador abierto', 0xd, ['ninguno', 'ninguno']],
    ['de entrada', 0x4, ['ninguno', 'ninguno']],
  ])('una pata %s', (_, cuatro, esperado) => {
    const con = (odr: number) => {
      const lista = escribir(escribir(REPOSO, RCC_APB2ENR, 1 << 4), CRH, 0x4444_4440 + cuatro);
      return escribir(lista, GPIOC + 0x0c, odr);
    };
    expect([con(0), con(1 << 8)].map((estado) => etapa(estado, 8))).toEqual(esperado);
    expect(luce(con(1 << 8))).toBe(esperado[1] === 'arriba');
  });

  it('sin reloj no hace caso', () => {
    expect(escribir(REPOSO, BSRR, 1 << 8).odr).toBe(0);
  });

  it('con BSRR sube y baja patas sueltas, y si se piden las dos cosas gana subir', () => {
    const dos = escribir(encendida, BSRR, 1 << 9);
    expect(dos.odr).toBe(0b11 << 8);
    expect(escribir(dos, BSRR, 1 << 24).odr).toBe(1 << 9);
    expect(escribir(encendida, BSRR, (1 << 24) | (1 << 8)).odr).toBe(1 << 8);
  });

  it('con BRR se apaga', () => {
    expect(luce(escribir(encendida, BRR, 1 << 8))).toBe(false);
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const piezas = new Set(lamina.piezas.map(({ id }) => id));
    const montadas = new Set(
      solidosDe(encendida).flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])),
    );
    expect(montadas).toEqual(piezas);
  });

  it('no repite nombres en un mismo nivel', () => {
    for (const { solidos } of niveles(montaje(encendida)))
      expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('conserva los mismos sólidos en todos los pasos, para que se muevan y no aparezcan', () => {
    const nombres = (estado: EstadoDelPuerto) => solidosDe(estado).map(({ id }) => id);
    for (const estado of ENCENDER) expect(nombres(estado)).toEqual(nombres(REPOSO));
  });

  it('al encender la azul, el cambio llega tramo a tramo hasta la luz', () => {
    const tramos = ['bits-ODR', 'salida-en-el-silicio', 'pata-pc8', 'luz'];
    const luzDe = (estado: EstadoDelPuerto, id: string): number => {
      const { luz = 0, copias } = solido(estado, id) ?? {};
      return copias?.luces === undefined ? luz : (copias.luces[15 - 8] ?? 0) / 255;
    };
    const pasos = [4, 5, 6, 7, 8].map((paso) => estadoDelPaso('encender-la-luz', paso));
    expect(pasos.map((estado) => tramos.map((id) => luzDe(estado, id)))).toEqual([
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [1, 1, 0, 0],
      [1, 1, 1, 0],
      [1, 1, 1, 1],
    ]);
  });

  it('al perder un cambio, la verde se enciende y la apaga quien enciende la azul', () => {
    const luces = [0, 1, 2, 3].map((paso) =>
      ['luz', 'luz-verde'].map((id) => solido(estadoDelPaso('perder-un-cambio', paso), id)?.luz),
    );
    expect(luces).toEqual([
      [0, 0],
      [0, 1],
      [0, 1],
      [1, 0],
    ]);
  });

  it('la tapa del chip no esconde lo que señala ningún paso', () => {
    const escondidos = (de: (id: string, paso: number) => EstadoDelPuerto): readonly string[] =>
      lamina.recorridos.flatMap(({ id, pasos }) =>
        pasos.flatMap(({ pieza }, paso) => {
          const { solidos, pose } = montaje(de(id, paso));
          const { ojo } = camaraDe(pose, { ancho: 1240, alto: 404 });
          const tapa = solidos.find((uno) => uno.id === 'capsula');
          // Lo que está dentro del puerto se mira desde dentro.
          const suyos = solidos.filter((uno) => uno.pieza === pieza && uno !== tapa);
          const seVe = suyos.length === 0 || suyos.some(({ en }) => !seInterpone(tapa, ojo, en));
          return seVe ? [] : [`${id}, paso ${String(paso + 1)}`];
        }),
      );
    expect(escondidos(estadoDelPaso)).toEqual([]);
    expect(escondidos((id, paso) => ({ ...estadoDelPaso(id, paso), destapado: false }))).not.toEqual([]);
  });

  it('da luz al bit 8 de ODR y al LED cuando la pata está alta', () => {
    expect(solido(encendida, 'bits-ODR')?.copias?.luces?.[15 - 8]).toBe(255);
    expect(solido(encendida, 'luz')?.luz).toBe(1);
    expect(solido(REPOSO, 'luz')?.luz).toBe(0);
  });

  it('en IDR deja a media luz las patas que no maneja el puerto', () => {
    const deIdr = (estado: EstadoDelPuerto) => [...(solido(estado, 'bits-IDR')?.copias?.luces ?? [])];
    expect(new Set(deIdr(REPOSO))).toEqual(new Set([128]));
    expect(deIdr(encendida).slice(6, 8)).toEqual([0, 255]);
    expect(new Set([...deIdr(encendida).slice(0, 6), ...deIdr(encendida).slice(8)])).toEqual(new Set([128]));
    expect(solido(encendida, 'bits-IDR')?.copias?.edicion).not.toBe(
      solido(REPOSO, 'bits-IDR')?.copias?.edicion,
    );
  });

  it('enseña en el bus si se lee o se escribe', () => {
    expect(ENCENDER.map((estado) => solido(estado, 'lee-o-escribe')?.luz)).toEqual([0, 0, 1, 1, 1]);
  });

  it('todo lo que se ve es de alguna pieza', () => {
    expect(solidosDe(encendida).filter(({ pieza }) => pieza === undefined)).toEqual([]);
  });

  it('de cada pieza se dice qué pasaría sin ella', () => {
    expect(lamina.piezas.filter(({ sinElla }) => sinElla === undefined)).toEqual([]);
  });

  it('conduce uno solo de los dos transistores, o ninguno si la pata es de entrada', () => {
    const conducen = (estado: EstadoDelPuerto) =>
      ['arriba-canal', 'abajo-canal'].map((id) => solido(estado, id)?.luz);
    expect(conducen(REPOSO)).toEqual([0, 0]);
    expect(conducen(encendida)).toEqual([1, 0]);
    expect(conducen(escribir(encendida, BRR, 1 << 8))).toEqual([0, 1]);
  });
});
