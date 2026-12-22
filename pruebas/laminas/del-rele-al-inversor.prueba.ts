import { describe, expect, it } from 'vitest';
import * as inversor from '#contenido/laminas/lam-inversor-cmos/montaje.ts';
import laminaInversor from '#contenido/laminas/lam-inversor-cmos/lamina.ts';
import * as rele from '#contenido/laminas/lam-rele-de-shannon/montaje.ts';
import laminaRele from '#contenido/laminas/lam-rele-de-shannon/lamina.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { asentar, comoEsta, sinTension, TENSIONES } from '#dominio/circuitos/conduccion.ts';
import { BIBLIOTECA } from '#dominio/circuitos/biblioteca.ts';
import { aplanar } from '#dominio/circuitos/red.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { seSalen } from './encuadre.ts';

/** Una lámina, con el montaje de reposo y el de cada paso de sus recorridos. */
const preparar = <Estado>(
  lamina: Lamina,
  montaje: (estado: Estado) => Montaje,
  reposo: Estado,
  pasos: Readonly<Record<string, readonly Estado[]>>,
) => ({
  lamina,
  reposo: montaje(reposo),
  pasos: Object.entries(pasos).map(([recorrido, instantes]) => ({
    recorrido,
    montajes: instantes.map(montaje),
  })),
});

const solido = (montaje: Montaje, id: string): Solido => {
  const hallado = montaje.solidos.find((uno) => uno.id === id);
  if (hallado === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return hallado;
};
const luz = (montaje: Montaje, id: string): number => solido(montaje, id).luz ?? 0;

describe.each([
  preparar(laminaRele, rele.montaje, rele.SIN_ACCIONAR, rele.PASOS),
  preparar(laminaInversor, inversor.montaje, inversor.CON_UN_CERO, inversor.PASOS),
])('$lamina.id', ({ lamina, reposo, pasos }) => {
  it('no tiene defectos de anatomía', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('dibuja todas sus piezas y ninguna que no exista', () => {
    const dibujadas = new Set(reposo.solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
    expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('tiene un montaje para cada paso escrito, y ni uno más', () => {
    expect(pasos.map(({ recorrido, montajes }) => [recorrido, montajes.length])).toEqual(
      lamina.recorridos.map((recorrido) => [recorrido.id, recorrido.pasos.length]),
    );
  });

  it('cabe en la pantalla de un móvil en todos los pasos, armado y descompuesto', () => {
    for (const montaje of [reposo, ...pasos.flatMap(({ montajes }) => montajes)])
      expect([...seSalen(montaje, 0), ...seSalen(montaje, 1)]).toEqual([]);
  });

  it('cada sólido conserva su nombre de un paso a otro, y no hay dos con el mismo', () => {
    const nombres = (montaje: Montaje) => montaje.solidos.map(({ id }) => id);
    expect(new Set(nombres(reposo)).size).toBe(reposo.solidos.length);
    for (const { montajes } of pasos)
      for (const montaje of montajes) expect(nombres(montaje)).toEqual(nombres(reposo));
  });

  it('las medidas son positivas y la luz va de 0 a 1', () => {
    for (const montaje of [reposo, ...pasos.flatMap(({ montajes }) => montajes)])
      for (const uno of montaje.solidos) {
        if ('mide' in uno) expect(Math.min(...uno.mide), uno.id).toBeGreaterThan(0);
        expect(uno.luz ?? 0, uno.id).toBeGreaterThanOrEqual(0);
        expect(uno.luz ?? 0, uno.id).toBeLessThanOrEqual(1);
        expect(uno.en.every(Number.isFinite), uno.id).toBe(true);
      }
  });
});

describe('el relé', () => {
  const accionado = { cerrado: true, corriente: true, iman: true, bajada: 1 };

  it('la corriente sale por un contacto o por el otro, y por ninguno mientras la lámina va por el aire', () => {
    const encendidos = (bajada: number) => {
      const montaje = rele.montaje({ ...accionado, bajada });
      return [luz(montaje, 'reposo-gota') > 0, luz(montaje, 'trabajo-gota') > 0, luz(montaje, 'lamina') > 0];
    };
    expect([0, 0.5, 1].map(encendidos)).toEqual([
      [true, false, true],
      [false, false, false],
      [false, true, true],
    ]);
  });

  it('la lámina baja del todo justo hasta el hierro, sin atravesarlo', () => {
    const { en, giro } = solido(rele.montaje(accionado), 'lamina');
    const pendiente = Math.tan(((giro?.[2] ?? 0) * Math.PI) / 180);
    const encimaDelHierro = en[1] - en[0] * pendiente;
    const hierro = solido(rele.montaje(accionado), 'nucleo');
    const cima = hierro.en[1] + ('mide' in hierro ? hierro.mide[1] : 0);
    expect(encimaDelHierro).toBeCloseTo(cima, 1);
    expect(encimaDelHierro).toBeGreaterThanOrEqual(cima - 0.05);
  });

  it('el muelle se estira cuando el imán tira de la lámina', () => {
    const largo = (bajada: number): number => {
      const { solidos } = rele.montaje({ ...accionado, bajada });
      const espiras = solidos.filter(({ id }) => id.startsWith('muelle-'));
      return Math.max(...espiras.map(({ en }) => en[1])) - Math.min(...espiras.map(({ en }) => en[1]));
    };
    expect(largo(1)).toBeGreaterThan(largo(0));
  });

  it('al terminar de soltarlo está como al principio', () => {
    expect(rele.PASOS['soltar']?.at(-1)).toEqual(rele.SIN_ACCIONAR);
  });
});

describe('el inversor', () => {
  it.each([
    ['entra-un-uno', 1],
    ['entra-un-cero', 0],
  ] as const)(
    'al final de «%s» conducen los transistores que dice la mesa de puertas',
    (recorrido, entrada) => {
      const red = aplanar(BIBLIOTECA.no.tablero, BIBLIOTECA);
      const tension = { a: entrada === 1 ? TENSIONES.vdd : 0 };
      const { lecturas } = asentar(red, tension, sinTension(red, tension), 10);
      const conduce = (clase: 'pmos' | 'nmos'): number =>
        red.interruptores.some((uno) => uno.clase === clase && comoEsta(uno, lecturas) === 'conduce') ? 1 : 0;
      expect(inversor.PASOS[recorrido]?.at(-1)).toEqual({
        entrada,
        canalP: conduce('pmos'),
        canalN: conduce('nmos'),
        salida: (lecturas['s']?.mv ?? 0) / TENSIONES.vdd,
      });
    },
  );

  it('nunca hay dos canales a la vez con un nivel entero en la entrada', () => {
    for (const { canalP, canalN } of Object.values(inversor.PASOS).flat())
      expect(canalP + canalN).toBeLessThan(2);
  });
});
