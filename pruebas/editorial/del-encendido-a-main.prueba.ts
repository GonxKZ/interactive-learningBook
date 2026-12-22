import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-del-encendido-a-main/lamina.ts';
import {
  EN_LA_FLASH,
  estadoDelPaso,
  montaje,
  PASOS,
} from '#contenido/laminas/lam-del-encendido-a-main/montaje.ts';
import type { EstadoDelArranque } from '#contenido/laminas/lam-del-encendido-a-main/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const [AL_PRINCIPIO] = PASOS;
const enMain = PASOS.at(-1);
if (AL_PRINCIPIO === undefined || enMain === undefined) throw new Error('El recorrido no tiene pasos');

const solido = (estado: EstadoDelArranque, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const encendidas = (estado: EstadoDelArranque, id: string): number =>
  [...(solido(estado, id)?.copias?.luces ?? [])].filter((luz) => luz > 0).length;

describe('las cantidades', () => {
  it('en la flash hay 65 palabras, que son los 260 bytes del programa', () => {
    expect(EN_LA_FLASH.reduce((suma, { cuantas }) => suma + cuantas, 0) * 4).toBe(260);
    EN_LA_FLASH.reduce((siguiente, { desde, cuantas }) => {
      expect(desde).toBe(siguiente);
      return desde + cuantas;
    }, 0);
  });

  it('en la SRAM hay 2048 casillas, que son 8 KiB', () => {
    const { cuantas } = solido(enMain, 'sram-sin-usar')?.copias ?? { cuantas: [0, 0, 0] };
    expect(cuantas[0] * cuantas[1] * cuantas[2] * 4).toBe(8192);
  });
});

describe('los pasos', () => {
  it('lee dos palabras, copia ocho, pone a cero dos y llama a main', () => {
    expect(PASOS).toHaveLength(14);
    expect(PASOS.map((estado) => encendidas(estado, 'caja-0'))).toEqual([
      0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8,
    ]);
    expect(PASOS.map((estado) => encendidas(estado, 'ceros-0')).slice(-4)).toEqual([0, 1, 2, 2]);
  });

  it('cada paso que se cuenta tiene su estado, y acaba en `main`', () => {
    const [recorrido] = lamina.recorridos;
    if (recorrido === undefined) throw new Error('La lámina no tiene recorrido');
    const contados = [...recorrido.pasos.keys()].map((paso) => estadoDelPaso(recorrido.id, paso));
    expect(contados.map(({ leidas, copiadas, borradas }) => [leidas, copiadas, borradas].join(' '))).toEqual([
      '0 0 0',
      '0 0 0',
      '1 0 0',
      '2 0 0',
      '2 0 0',
      '2 1 0',
      '2 8 0',
      '2 8 2',
      '2 8 2',
    ]);
    expect(contados.at(-1)).toEqual(enMain);
    expect(() => estadoDelPaso(recorrido.id, 9)).toThrow('no tiene el paso 9');
    expect(() => estadoDelPaso('otro', 0)).toThrow('de «otro»');
  });

  it('los registros enseñan 0x20002000 y 0x0800008C, y al llamar a main, 0x0800005C', () => {
    expect(encendidas(AL_PRINCIPIO, 'puntero-de-pila')).toBe(0);
    expect(encendidas(enMain, 'puntero-de-pila')).toBe(2);
    expect(PASOS.map((estado) => solido(estado, 'contador')?.copias?.edicion)).toEqual([
      0,
      0,
      ...Array.from({ length: 11 }, () => 0x0800008c),
      0x0800005c,
    ]);
    expect(encendidas(enMain, 'contador')).toBe(5);
  });

  it('cada palabra de la caja viaja de la flash a la SRAM y la copia de la flash se queda', () => {
    const antes = solido(AL_PRINCIPIO, 'palabra-3')?.en ?? [0, 0, 0];
    const despues = solido(enMain, 'palabra-3')?.en ?? [0, 0, 0];
    // La flash está delante y la SRAM, detrás.
    expect(despues[2]).toBe(solido(enMain, 'caja-0')?.en[2]);
    expect(antes[2]).toBeGreaterThan(despues[2]);
    expect(solido(enMain, 'copia-0')).toEqual(solido(AL_PRINCIPIO, 'copia-0'));
  });

  it('al despiezar, cada palabra sube con la casilla en la que está', () => {
    const comoSube = (estado: EstadoDelArranque, id: string) => {
      const { aparte, turno } = solido(estado, id) ?? {};
      return [aparte, turno];
    };
    expect(comoSube(AL_PRINCIPIO, 'palabra-3')).toEqual(comoSube(AL_PRINCIPIO, 'copia-0'));
    expect(comoSube(enMain, 'palabra-3')).toEqual(comoSube(enMain, 'caja-0'));
    expect(comoSube(enMain, 'palabra-3')).not.toEqual(comoSube(AL_PRINCIPIO, 'palabra-3'));
  });
});

/** Las esquinas de lo que ocupa un sólido, con la lámina armada (0) o abierta del todo (1). */
function esquinas(uno: Solido, abierta: 0 | 1): readonly V3[] {
  const { en, copias, aparte = [0, 0, 0] } = uno;
  const lejos = (eje: 0 | 1 | 2): number =>
    copias === undefined ? 0 : (copias.cuantas[eje] - 1) * copias.paso[eje];
  if (uno.forma === 'hilo') return [en, uno.hasta];
  const [ancho, alto, fondo] = 'mide' in uno ? uno.mide : [0, 0, 0];
  const [x, y, z] = [en[0] + aparte[0] * abierta, en[1] + aparte[1] * abierta, en[2] + aparte[2] * abierta];
  return [x - ancho / 2, x + ancho / 2 + lejos(0)].flatMap((aLoAncho) =>
    [y, y + alto + lejos(1)].flatMap((aLoAlto) =>
      [z - fondo / 2, z + fondo / 2 + lejos(2)].map((aLoHondo): V3 => [aLoAncho, aLoAlto, aLoHondo]),
    ),
  );
}

/** Lo que se difumina el borde del marco. */
const BORDE = 0.04;

describe('el montaje', () => {
  it.each([0, 1] as const)('cabe entero en el marco, con el despiece a %i', (abierta) => {
    for (const estado of PASOS) {
      const { pose, solidos } = montaje(estado);
      const camara = camaraDe(pose, { ancho: 4, alto: 3 });
      const fuera = solidos.filter((suelto) =>
        esquinas(suelto, abierta)
          .map((punto) => proyectar(camara, punto))
          .some(({ x, y }) => Math.min(x, y) < BORDE || Math.max(x, y) > 1 - BORDE),
      );
      expect(fuera.map(({ id }) => id)).toEqual([]);
    }
  });

  it('al encender, el puntero de pila no apunta a nada, y al leerlo llega al final de la SRAM', () => {
    const [, trasLaPrimera] = PASOS;
    if (trasLaPrimera === undefined) throw new Error('Falta la primera lectura');
    const [x, , z] = solido(trasLaPrimera, 'pila-0')?.en ?? [0, 0, 0];
    // La pila son las dos últimas casillas, y el hilo va a la segunda.
    expect(solido(trasLaPrimera, 'hilo-de-la-pila')).toHaveProperty('hasta', [x + 1, expect.any(Number), z]);
    expect(solido(AL_PRINCIPIO, 'hilo-de-la-pila')).toHaveProperty('hasta.2', 12.4);
  });

  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(enMain).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('conserva los mismos sólidos en todos los pasos y no repite nombres', () => {
    const nombres = (estado: EstadoDelArranque) => montaje(estado).solidos.map(({ id }) => id);
    expect(new Set(nombres(enMain)).size).toBe(nombres(enMain).length);
    for (const estado of PASOS) expect(nombres(estado)).toEqual(nombres(enMain));
  });
});
