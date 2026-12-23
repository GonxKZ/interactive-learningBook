import { describe, expect, it } from 'vitest';
import { avanzarBufer, crearBufer, particulasDelBufer } from './bufer.ts';
import type { Bufer } from './bufer.ts';
import { avanzarJuntando, darLaVuelta, fmaf } from './contraida.ts';
import { crearEstadoInicial, huellaCanonico } from './modelo.ts';
import type { Particula } from './modelo.ts';

const SEMILLA = 2026;

function tras(cuantas: number, pasos: number, avanzar: (bufer: Bufer) => void): readonly Particula[] {
  const bufer = crearBufer(crearEstadoInicial(cuantas, SEMILLA));
  for (let k = 0; k < pasos; k += 1) avanzar(bufer);
  return particulasDelBufer(bufer).toSorted((a, b) => a.id - b.id);
}

const distintas = (unas: readonly Particula[], otras: readonly Particula[]): number =>
  unas.filter((una, i) => JSON.stringify(una) !== JSON.stringify(otras[i])).length;

describe('la caja con las FMA del compilador', () => {
  // La escriben ejemplos/particulas/gpu, sin `--fmad=false`, y particulas.c con `-ffp-contract=fast`.
  it('4096 partículas y 100 pasos dan la huella de la GPU sin --fmad=false', () => {
    expect(huellaCanonico(tras(4096, 100, avanzarJuntando))).toBe(
      '0d29c14e7972b9c9af7b86d17eff9bd7db98867c14b20656459931404c71fb70',
    );
  });

  // Las dos cifras las cuenta ejemplos/particulas-en-gpu/caja, pasos `un-paso` y `al-reves`.
  it('en el primer paso cambian las mismas que en la GPU', () => {
    const exacta = tras(16_384, 1, avanzarBufer);
    expect(distintas(exacta, tras(16_384, 1, avanzarJuntando))).toBe(11_918);
    const alReves = (bufer: Bufer): void => {
      darLaVuelta(bufer);
      avanzarBufer(bufer);
    };
    expect(distintas(exacta, tras(16_384, 1, alReves))).toBe(10_701);
  });
});

describe('fmaf', () => {
  it('redondea una vez donde a * b + c redondea dos', () => {
    // La cuenta de redondeos.c, en ejemplos/particulas-en-gpu/fma.
    const [dx, dy] = [Math.fround(0.6), Math.fround(0.2)];
    const suma = fmaf(dx, dx, Math.fround(dy * dy));
    expect(suma.toFixed(10)).toBe('0.4000000358');
    expect(Math.fround(Math.fround(dx * dx) + Math.fround(dy * dy)).toFixed(10)).toBe('0.4000000060');
  });

  it('acierta cuando la suma en double cae justo entre dos float', () => {
    // 1 + 2⁻²⁴ está a la misma distancia de 1 y del siguiente. Con algo más, por poco que sea, gana el siguiente.
    const algoMas = 1 + 2 ** -23;
    expect(fmaf(2 ** -24, 1, 1)).toBe(1);
    expect(fmaf(2 ** -24, algoMas, 1)).toBe(1 + 2 ** -23);
    expect(fmaf(-(2 ** -24), algoMas, 1 + 2 ** -23)).toBe(1);
    expect(fmaf(2 ** -75, algoMas, 2 ** -50 + 2 ** -73)).toBe(2 ** -50 + 2 ** -73);
  });

  it('deja pasar los infinitos', () => {
    expect(fmaf(3e38, 3e38, 0)).toBe(Infinity);
    expect(fmaf(3e38, 3e38, -Infinity)).toBe(-Infinity);
    expect(fmaf(Infinity, 0, 1)).toBeNaN();
  });
});
