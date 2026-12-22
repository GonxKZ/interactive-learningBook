/** En «Cinco hilos hacia la misma partícula», cada hilo acaba en la casilla que calcula el instrumento. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-cinco-formas-de-llegar/lamina.ts';
import {
  REPOSO,
  estadoDelPaso,
  montaje,
  sitioDelNuevo,
  xDeCasilla,
} from '#contenido/laminas/lam-cinco-formas-de-llegar/montaje.ts';
import { cuaternion, girar, mezclaV, suma } from '#dominio/montaje/algebra.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const solido = (mudanza: number, id: string) => {
  const encontrado = montaje({ mudanza }).solidos.find((uno) => uno.id === id);
  if (encontrado === undefined) throw new Error(`no hay ningún sólido «${id}»`);
  return encontrado;
};
const nudo = (mudanza: number, id: string): readonly number[] => {
  const hilo = solido(mudanza, id);
  return 'hasta' in hilo ? hilo.hasta : [];
};
type Hilo = Extract<Solido, { forma: 'hilo' }>;
/** Los puntos por los que pasa un hilo, con la curva que dibuja el motor. */
const recorrer = ({ en, hasta, arco = 0 }: Hilo, trozos: number): readonly V3[] =>
  Array.from({ length: trozos + 1 }, (_, i) => i / trozos).map((t) =>
    suma(mezclaV(en, hasta, t), [0, 4 * arco * t * (1 - t), 0]),
  );

/** Las esquinas de lo que ocupa un sólido, en su sitio o ya apartado. */
function esquinas(uno: Solido, abierto = false): readonly V3[] {
  const en = abierto ? suma(uno.en, uno.aparte ?? [0, 0, 0]) : uno.en;
  if (uno.forma === 'hilo') return recorrer(uno, 10);
  if (uno.forma === 'hoja') {
    return uno.hoja.contorno.map(([x, z]) => suma(en, girar([x, 0, z], cuaternion(uno.giro ?? [0, 0, 0]))));
  }
  if (!('mide' in uno)) return [en];
  const [ancho, alto, fondo] = uno.mide;
  return [-ancho / 2, ancho / 2].flatMap((x) =>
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
const letras = (cual: 'viejo' | 'nuevo'): string =>
  montaje(REPOSO)
    .solidos.filter(({ id }) => id.startsWith(`casilla-${cual}-`))
    .map(({ impresos }) => impresos?.[0]?.texto ?? '.')
    .join('');

describe.each([0, 0.4, 1])('el montaje con la mudanza en %s', (mudanza) => {
  const { solidos } = montaje({ mudanza });

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('levanta todas las piezas de la lámina y ninguna otra', () => {
    const levantadas = new Set(solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('los hilos que siguen a la partícula acaban en el bloque nuevo, y los otros, en el viejo', () => {
    const [, z] = sitioDelNuevo({ mudanza });
    const enLaCasilla = (id: string, fondo: number): void => {
      const [x = 0, , suyo = 0] = nudo(mudanza, id);
      expect(Math.abs(x - xDeCasilla(2))).toBeLessThan(1.35);
      expect(Math.abs(suyo - fondo)).toBeLessThan(1.35);
      // La letra está en el centro y mide 1,7: ningún nudo se le pone encima.
      expect(Math.max(Math.abs(x - xDeCasilla(2)), Math.abs(suyo - fondo))).toBeGreaterThan(0.85);
    };
    for (const id of ['hilo-indice', 'hilo-fila']) enLaCasilla(id, z);
    for (const id of ['hilo-direccion', 'hilo-puntero', 'hilo-referencia']) enLaCasilla(id, 0);
  });

  it('nada se sale del encuadre, ni en su sitio ni apartado', () => {
    const { pose } = montaje({ mudanza });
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

  it('los dos cabos de cada hilo están atados a algo que no se aparta', () => {
    const quietos = solidos.filter(({ forma, aparte }) => forma !== 'hilo' && aparte === undefined);
    const sueltos = solidos.flatMap((uno) =>
      uno.forma === 'hilo'
        ? [uno.en, uno.hasta].filter((cabo) => !quietos.some((otro) => toca(otro, cabo))).map(() => uno.id)
        : [],
    );
    expect(sueltos).toEqual([]);
  });

  it('al soltarla se aparta lo que no lleva ningún hilo', () => {
    const apartados = solidos.filter(({ aparte }) => aparte !== undefined).map(({ id }) => id);
    expect(apartados).toEqual(
      expect.arrayContaining(['casilla-viejo-0', 'casilla-nuevo-4', 'fila-0', 'papelito-generacion']),
    );
    expect(apartados).not.toContain('casilla-viejo-2');
    // Las filas 3 y 4 están delante de la 2: levantadas, la taparían.
    expect(apartados.filter((id) => id.startsWith('fila-'))).toEqual(['fila-0', 'fila-1']);
  });

  it('el hilo de la tabla no tapa lo que pone en la fila', () => {
    const fila = solido(mudanza, 'fila-2');
    const [impreso] = fila.impresos ?? [];
    if (!('mide' in fila) || impreso === undefined) throw new Error('la fila no lleva nada escrito');
    const [cabo = 0] = nudo(mudanza, 'hilo-lugar');
    // La letra de código mide de ancho seis décimas de su alto.
    const principio = fila.en[0] + impreso.en[0] - (0.6 * impreso.cuerpo * impreso.texto.length) / 2;
    expect(principio - cabo).toBeGreaterThan(0.2);
  });
});

it.each([0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1])(
  'con la mudanza en %s, ningún hilo atraviesa el bloque nuevo',
  (mudanza) => {
    const bloque = esquinas(solido(mudanza, 'bloque-nuevo'));
    const dentro = ([0, 1, 2] as const).map((eje) => {
      const lados = bloque.map((esquina) => esquina[eje]);
      return [Math.min(...lados), Math.max(...lados)] as const;
    });
    const atraviesan = montaje({ mudanza }).solidos.filter((uno) => {
      if (uno.forma !== 'hilo') return false;
      return recorrer(uno, 100).some((punto) =>
        dentro.every(([desde, fin], eje) => desde < (punto[eje] ?? 0) && (punto[eje] ?? 0) < fin),
      );
    });
    expect(atraviesan.map(({ id }) => id)).toEqual([]);
  },
);

describe('los bloques', () => {
  it('llevan las letras de cada casilla', () => {
    expect([letras('viejo'), letras('nuevo')]).toEqual(['abcd', 'abcde...']);
  });

  it('el nuevo sale de encima del viejo y acaba detrás, a la misma altura', () => {
    const [altura, fondo] = sitioDelNuevo({ mudanza: 0 });
    expect([altura > 1, fondo]).toEqual([true, 0]);
    expect(sitioDelNuevo({ mudanza: 1 })[0]).toBe(0);
    expect(sitioDelNuevo({ mudanza: 1 })[1]).toBeLessThan(-5);
    expect(sitioDelNuevo({ mudanza: 7 })).toEqual(sitioDelNuevo({ mudanza: 1 }));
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

  it('la caja ya se ha mudado cuando se dice que los hilos se han quedado atrás', () => {
    expect(estadoDelPaso('los-que-se-quedan', 0).mudanza).toBeLessThan(1);
    expect(estadoDelPaso('los-que-se-quedan', 4).mudanza).toBe(1);
    expect([1, 2, 3, 4].map((paso) => estadoDelPaso('los-que-la-siguen', paso).mudanza)).toEqual([
      1, 1, 1, 1,
    ]);
  });

  it('el bloque nuevo nunca tapa la casilla en la que se quedaron los tres hilos', () => {
    const tapada = [0, 1, 2, 3, 4].filter((paso) => {
      const { pose, solidos } = montaje(estadoDelPaso('los-que-se-quedan', paso));
      const casilla = solidos.find(({ id }) => id === 'casilla-viejo-2');
      const encima = solidos.filter(({ id }) => id === 'bloque-nuevo' || id.startsWith('casilla-nuevo-'));
      if (casilla === undefined) throw new Error('no está la casilla vieja');
      const { ojo } = camaraDe(pose, { ancho: 1200, alto: 900 });
      return esquinas(casilla).some((esquina) =>
        Array.from({ length: 200 }, (_, i) => mezclaV(ojo, esquina, i / 200)).some((punto) =>
          encima.some((otro) => toca(otro, punto)),
        ),
      );
    });
    expect(tapada).toEqual([]);
  });
});
