/** Lo que se levanta del papel en «Del sitio al valor» tiene las piezas, los bytes y las ventanas de verdad. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-objeto-valor-y-representacion/lamina.ts';
import {
  ANCHO_DE_CASILLA,
  CASILLAS,
  REPOSO,
  estadoDelPaso,
  montaje,
  ventanasSobre,
  xDelBit,
} from '#contenido/laminas/lam-objeto-valor-y-representacion/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-objeto-valor-y-representacion/montaje.ts';
import { papelDelBit, TIPOS } from '#dominio/instrumentos/ins-bytes-de-un-valor/representacion.ts';
import { cuaternion, girar, mezclaV, suma } from '#dominio/montaje/algebra.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Las esquinas de lo que ocupa un sólido, en su sitio o ya apartado. */
function esquinas(uno: Solido, abierto = false): readonly V3[] {
  const mueve: V3 = abierto ? (uno.aparte ?? [0, 0, 0]) : [0, 0, 0];
  const en = suma(uno.en, mueve);
  if (uno.forma === 'hilo') {
    const { hasta, arco = 0 } = uno;
    return Array.from({ length: 11 }, (_, i) => i / 10).map((t) =>
      suma(mezclaV(en, suma(hasta, mueve), t), [0, 4 * arco * t * (1 - t), 0]),
    );
  }
  if (uno.forma === 'hoja') {
    return uno.hoja.contorno.map(([x, z]) => suma(en, girar([x, 0, z], cuaternion(uno.giro ?? [0, 0, 0]))));
  }
  if (!('mide' in uno)) return [en];
  const [ancho, alto, fondo] = uno.mide;
  const largo = ((uno.copias?.cuantas[0] ?? 1) - 1) * (uno.copias?.paso[0] ?? 0);
  return [-ancho / 2, ancho / 2 + largo].flatMap((x) =>
    [0, alto].flatMap((y) => [-fondo / 2, fondo / 2].map((z) => suma(en, [x, y, z]))),
  );
}
const POCO = 0.35;
/** Si un punto está dentro de lo que ocupa un sólido o pegado a su borde. */
const toca = (uno: Solido, punto: V3): boolean =>
  ([0, 1, 2] as const).every((eje) => {
    const lados = esquinas(uno).map((esquina) => esquina[eje]);
    return Math.min(...lados) - POCO <= punto[eje] && punto[eje] <= Math.max(...lados) + POCO;
  });
/** Un teléfono, la proporción más justa y una pantalla ancha. */
const MARCOS = [
  { ancho: 390, alto: 620 },
  { ancho: 1200, alto: 900 },
  { ancho: 1440, alto: 900 },
];

const ESTADOS: readonly Estado[] = [
  REPOSO,
  { ...REPOSO, bajada: 0.5 },
  { ...REPOSO, bajada: 1 },
  { ...REPOSO, negativo: false, bajada: 1 },
  { ...REPOSO, relleno: 0 },
];

describe.each(ESTADOS)('el montaje con %j', (estado) => {
  const { solidos } = montaje(estado);

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('levanta todas las piezas de la lámina y ninguna otra', () => {
    const levantadas = new Set(solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('nada se sale del encuadre, ni en su sitio ni apartado', () => {
    const { pose } = montaje(estado);
    for (const marco of MARCOS) {
      // El motor acerca la lámina un 5 % al levantarla del papel.
      const camara = camaraDe({ ...pose, distancia: pose.distancia * 0.95 }, marco);
      const fuera = solidos.filter((uno) =>
        [...esquinas(uno), ...esquinas(uno, true)].some((esquina) => {
          const { x, y } = proyectar(camara, esquina);
          return x < 0 || x > 1 || y < 0 || y > 1;
        }),
      );
      expect(fuera.map(({ id }) => id)).toEqual([]);
    }
  });

  it('cada hilo se aparta lo mismo y a la vez que las dos cosas que une', () => {
    const comoSeMueve = ({ aparte = [0, 0, 0], turno = 0 }: Solido): string =>
      aparte.every((cuanto) => cuanto === 0) ? 'quieto' : `${aparte.join(' ')} en ${String(turno)}`;
    const sueltos = solidos.flatMap((uno) =>
      uno.forma === 'hilo'
        ? [uno.en, uno.hasta]
            .filter(
              (cabo) =>
                !solidos.some(
                  (otro) =>
                    otro.forma !== 'hilo' && comoSeMueve(otro) === comoSeMueve(uno) && toca(otro, cabo),
                ),
            )
            .map(() => uno.id)
        : [],
    );
    expect(sueltos).toEqual([]);
  });

  it('el hilo del valor llega al borde de abajo de su tarjeta y no a lo que pone', () => {
    for (const cual of ['valor-de-p', 'valor-de-v']) {
      const hilo = solidos.find(({ id }) => id === `hilo-${cual}`);
      const tarjeta = solidos.find(({ id }) => id === cual);
      expect(hilo?.forma === 'hilo' ? hilo.hasta : null).toEqual(tarjeta?.en);
    }
  });
});

it('al soltarla, los bytes y los bits se levantan de su bandeja, y las plantillas, de los bytes', () => {
  const sube = (id: string): number => montaje(REPOSO).solidos.find((uno) => uno.id === id)?.aparte?.[1] ?? 0;
  const alturas = ['bandeja-v', 'byte-15', 'bits-v-0', 'tipo-de-v'].map(sube);
  expect(alturas).toEqual(alturas.toSorted((una, otra) => una - otra));
  expect(new Set(alturas).size).toBe(4);
});

describe('las casillas', () => {
  it('son las que dice la lámina', () => {
    const tira = lamina.piezas.find(({ id }) => id === 'almacenamiento');
    expect([CASILLAS, tira?.queEs.split(' ')[0]]).toEqual([19, 'Diecinueve']);
  });

  it('las libres son tantas como dice su pieza', () => {
    const libre = lamina.piezas.find(({ id }) => id === 'libre');
    const dibujadas = montaje(REPOSO).solidos.filter(({ pieza }) => pieza === 'libre').length;
    expect([libre?.familia?.cuantas, libre?.queEs.split(' ')[0]]).toEqual([dibujadas, 'Tres']);
  });

  const impreso = (estado: Estado, byte: number): string | undefined => {
    const casilla = montaje(estado).solidos.find(({ id }) => id === `byte-${String(byte)}`);
    return casilla?.impresos?.map(({ texto }) => texto).join('');
  };

  it('llevan escrito lo que guarda cada byte', () => {
    const escritos = Array.from({ length: 16 }, (_, byte) => impreso(REPOSO, byte)).join(' ');
    expect(escritos).toBe('72 aa aa aa 07 00 00 00 00 00 00 00 00 00 00 80');
    expect(impreso(REPOSO, 16)).toBe('');
  });

  it('cambiar el signo solo cambia la última, y el relleno, las tres suyas', () => {
    expect(impreso({ ...REPOSO, negativo: false }, 15)).toBe('00');
    expect([1, 2, 3].map((byte) => impreso({ ...REPOSO, relleno: 0 }, byte))).toEqual(['00', '00', '00']);
    expect(impreso({ ...REPOSO, relleno: 0 }, 0)).toBe('72');
  });
});

describe('los bits', () => {
  /** Dónde está cada bit de los dos objetos y si tiene luz, según el sitio en que se dibuja. */
  const encendidos = (estado: Estado): ReadonlyMap<string, number> => {
    const vistos = new Map<string, number>();
    for (const { id, en, copias } of montaje(estado).solidos) {
      if (!id.startsWith('bits-') || copias === undefined) continue;
      Array.from({ length: copias.cuantas[0] }, (_, copia) => {
        const lugar = Math.round((en[0] + copia * copias.paso[0] - xDelBit(0, 7)) / copias.paso[0]);
        const clave = String(lugar + CASILLAS * (8 / ANCHO_DE_CASILLA));
        expect(vistos.has(clave), clave).toBe(false);
        vistos.set(clave, copias.luces?.[copia] ?? -1);
      });
    }
    return vistos;
  };

  it('están los 128, cada uno una vez, y solo lucen los que valen 1', () => {
    const vistos = encendidos(REPOSO);
    const bytes = [0x72, 0xaa, 0xaa, 0xaa, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0x80];
    const esperados = bytes
      .flatMap((byte) => byte.toString(2).padStart(8, '0').split(''))
      .map((bit) => Number(bit) * 255);
    expect(Array.from({ length: 128 }, (_, lugar) => vistos.get(String(lugar)))).toEqual(esperados);
    expect(vistos.size).toBe(128);
  });
});

describe('las ventanas de cada plantilla', () => {
  it.each(['particula', 'double'] as const)(
    'en %s, se ve cada bit que cuenta y se tapa el relleno',
    (tipo) => {
      const ventanas = ventanasSobre(tipo);
      for (let byte = 0; byte < TIPOS[tipo].mide; byte += 1) {
        for (let bit = 0; bit < 8; bit += 1) {
          const x = xDelBit(byte, bit);
          const encima = ventanas.filter(({ desde, hasta }) => x > desde && x < hasta);
          const papel = papelDelBit(tipo, byte, bit);
          expect(encima.length, `byte ${String(byte)}, bit ${String(bit)}, ${papel}`).toBe(
            papel === 'relleno' ? 0 : 1,
          );
          if (tipo === 'double') expect(encima[0]?.pieza).toBe(papel);
        }
      }
    },
  );

  it('el bit que más pesa de cada byte está a la izquierda', () => {
    expect(xDelBit(0, 7)).toBeLessThan(xDelBit(0, 0));
    expect(xDelBit(1, 7) - xDelBit(0, 7)).toBeCloseTo(ANCHO_DE_CASILLA);
  });

  it('bajan hasta casi tocar los bytes', () => {
    const altura = (bajada: number) =>
      montaje({ ...REPOSO, bajada }).solidos.find(({ id }) => id === 'tipo-de-v')?.en[1] ?? 0;
    expect(altura(0)).toBeGreaterThan(altura(1));
    expect(altura(1)).toBeGreaterThan(1);
  });
});

describe('los recorridos', () => {
  it.each(lamina.recorridos)(
    'en «$titulo» se ve pasar algo, y cada paso tiene su dibujo',
    ({ id, pasos }) => {
      const dibujos = pasos.map((_, paso) => JSON.stringify(montaje(estadoDelPaso(id, paso)).solidos));
      expect(new Set(dibujos).size).toBeGreaterThan(1);
      expect(() => estadoDelPaso(id, pasos.length)).toThrow(RangeError);
    },
  );

  it('uno que no existe es un error', () => {
    expect(() => estadoDelPaso('un-recorrido-que-no-existe', 0)).toThrow(RangeError);
  });

  it('la plantilla está puesta cuando se dice lo que se lee a través de ella, y no antes', () => {
    const bajada = (id: string): readonly number[] =>
      (lamina.recorridos.find((uno) => uno.id === id)?.pasos ?? []).map(
        (_, paso) => estadoDelPaso(id, paso).bajada,
      );
    expect(bajada('leer-la-posicion')).toEqual([0, 0, 0.5, 1, 1, 1]);
    expect(bajada('los-dos-ceros')).toEqual([0, 0, 0, 1, 1, 1]);
  });
});
