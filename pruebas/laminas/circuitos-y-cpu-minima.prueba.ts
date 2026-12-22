import { describe, expect, it } from 'vitest';
import * as sr from '#contenido/laminas/lam-biestable-sr-con-nand/montaje.ts';
import laminaSr from '#contenido/laminas/lam-biestable-sr-con-nand/lamina.ts';
import * as sram from '#contenido/laminas/lam-celda-sram-de-seis-transistores/montaje.ts';
import laminaSram from '#contenido/laminas/lam-celda-sram-de-seis-transistores/lamina.ts';
import * as cpu from '#contenido/laminas/lam-cpu-minima/montaje.ts';
import laminaCpu from '#contenido/laminas/lam-cpu-minima/lamina.ts';
import * as estados from '#contenido/laminas/lam-maquina-de-estados-en-hardware/montaje.ts';
import laminaEstados from '#contenido/laminas/lam-maquina-de-estados-en-hardware/lamina.ts';
import * as edvac from '#contenido/laminas/lam-organos-del-edvac/montaje.ts';
import laminaEdvac from '#contenido/laminas/lam-organos-del-edvac/lamina.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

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

const TODAS = [
  preparar(laminaSr, sr.montaje, sr.GUARDA_UN_CERO, sr.PASOS),
  preparar(laminaSram, sram.montaje, sram.GUARDA_UN_UNO, sram.PASOS),
  preparar(laminaEstados, estados.montaje, estados.DOS_COCHES, estados.PASOS),
  preparar(laminaCpu, cpu.montaje, cpu.ENCENDIDA, cpu.PASOS),
  preparar(laminaEdvac, edvac.montaje, edvac.VACIA, edvac.PASOS),
];

const todos = (montaje: Montaje): readonly Solido[] => niveles(montaje).flatMap(({ solidos }) => solidos);
const luzDe = (montaje: Montaje, id: string): number | undefined =>
  todos(montaje).find((solido) => solido.id === id)?.luz;

it('las láminas solo remiten a otras que existen', () => {
  expect(defectosDeLaminas(TODAS.map(({ lamina }) => lamina))).toEqual([]);
});

describe.each(TODAS)('$lamina.id', ({ lamina, reposo, pasos }) => {
  it('no tiene defectos de anatomía', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('dibuja todas sus piezas y ninguna que no exista', () => {
    const dibujadas = new Set(todos(reposo).flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
    expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('tiene un montaje para cada paso escrito, y ni uno más', () => {
    expect(pasos.map(({ recorrido, montajes }) => [recorrido, montajes.length])).toEqual(
      lamina.recorridos.map((recorrido) => [recorrido.id, recorrido.pasos.length]),
    );
  });

  it('cada sólido conserva su nombre de un paso a otro, y no hay dos con el mismo', () => {
    const nombres = (montaje: Montaje) => niveles(montaje).map(({ solidos }) => solidos.map(({ id }) => id));
    for (const nivel of nombres(reposo)) expect(new Set(nivel).size).toBe(nivel.length);
    for (const { montajes } of pasos)
      for (const montaje of montajes) expect(nombres(montaje)).toEqual(nombres(reposo));
  });

  it('las medidas son positivas y la luz va de 0 a 1', () => {
    for (const montaje of [reposo, ...pasos.flatMap(({ montajes }) => montajes)])
      for (const solido of todos(montaje)) {
        if ('mide' in solido) expect(Math.min(...solido.mide), solido.id).toBeGreaterThan(0);
        expect(solido.luz ?? 0, solido.id).toBeGreaterThanOrEqual(0);
        expect(solido.luz ?? 0, solido.id).toBeLessThanOrEqual(1);
        expect(solido.en.every(Number.isFinite), solido.id).toBe(true);
      }
  });
});

describe('el biestable de dos NAND', () => {
  const finales = (recorrido: string) => sr.PASOS[recorrido]?.at(-1);

  it('al soltar los mandos se queda con lo último que se le mandó', () => {
    expect(finales('poner')).toEqual({ pone: 1, quita: 1, q: 1, qBarra: 0 });
    expect(finales('quitar')).toEqual({ pone: 1, quita: 1, q: 0, qBarra: 1 });
  });

  it('una vez suelto y decidido, deja pasar el tiempo sin cambiar', () => {
    for (const recorrido of ['poner', 'quitar']) {
      const final = finales(recorrido) ?? sr.GUARDA_UN_CERO;
      expect(sr.unaPuertaDespues(final)).toEqual(final);
    }
  });

  it('si se sueltan los dos a la vez, no dice quién gana', () => {
    expect(finales('soltar-los-dos')).toMatchObject({ q: 0.5, qBarra: 0.5 });
  });

  it('la tecla se hunde al empujar, que es con un 0', () => {
    const altura = (pone: number): number =>
      sr.montaje({ ...sr.GUARDA_UN_CERO, pone }).solidos.find(({ id }) => id === 'poner-tecla')?.en[1] ?? 0;
    expect(altura(0)).toBeLessThan(altura(1));
  });
});

describe('la celda de seis transistores', () => {
  const abiertos = (estado: sram.Estado): readonly string[] =>
    sram.TRANSISTORES.filter((cual) => sram.conduce(cual, estado) === 1).map(({ id }) => id);

  it('aislada, conducen dos transistores y ninguno es de los de acceso', () => {
    expect(abiertos(sram.GUARDA_UN_UNO)).toEqual(['m1', 'm4']);
    expect(abiertos({ ...sram.GUARDA_UN_UNO, q: 0, qBarra: 1 })).toEqual(['m2', 'm3']);
  });

  it('al subir la línea de palabra se abren los dos accesos', () => {
    expect(abiertos({ ...sram.GUARDA_UN_UNO, palabra: 1 })).toEqual(['m5', 'm1', 'm4', 'm6']);
  });

  it('leer deja el bit como estaba, y escribir le da la vuelta', () => {
    expect(sram.PASOS['leer']?.at(-1)).toMatchObject({ palabra: 0, q: 1, qBarra: 0 });
    expect(sram.PASOS['escribir']?.at(-1)).toMatchObject({ palabra: 0, q: 0, qBarra: 1 });
  });

  it('las líneas de bit quedan por encima del silicio y la de palabra, por encima de ellas', () => {
    const altura = (pieza: string): number =>
      sram.montaje(sram.GUARDA_UN_UNO).solidos.find(({ id }) => id === pieza)?.en[1] ?? 0;
    expect(altura('m1-canal')).toBeLessThan(altura('m1-puerta'));
    expect(altura('m1-puerta')).toBeLessThan(altura('linea-de-bit'));
    expect(altura('linea-de-bit')).toBeLessThan(altura('linea-de-palabra'));
  });
});

describe('el contador del aparcamiento', () => {
  it('nunca pasa de 3 ni baja de 0, y si entra uno y sale otro se queda igual', () => {
    for (const coches of [0, 1, 2, 3])
      for (const sube of [0, 1] as const)
        for (const baja of [0, 1] as const) {
          const { siguiente } = estados.logica({ coches, sube, baja });
          const pedido = sube === baja ? coches : coches + sube - baja;
          expect(siguiente).toBe(Math.min(3, Math.max(0, pedido)));
        }
  });

  it('la barrera se levanta antes de que lo sepa la cuenta, y «completo» se enciende después del flanco', () => {
    const vistos = (estados.PASOS['entra-un-coche'] ?? []).map((estado) => {
      const { abierta, mas, siguiente, completo } = estados.sePuedeLeer(estado);
      return [abierta, mas, siguiente, estado.ahora.coches, completo];
    });
    expect(vistos).toEqual([
      [0, 0, 2, 2, 0],
      [0, 0, 2, 2, 0],
      [1, 0, 2, 2, 0],
      [1, 1, 2, 2, 0],
      [1, 1, 3, 2, 0],
      [1, 1, 3, 2, 0],
      [1, 1, 3, 3, 0],
      [0, 0, 3, 3, 1],
    ]);
  });

  it('con los dos a la vez el registro copia lo que tenía', () => {
    expect((estados.PASOS['dos-a-la-vez'] ?? []).map(({ ahora }) => ahora.coches)).toEqual([2, 2, 2, 2]);
  });
});

describe('la CPU mínima', () => {
  const instante = (recorrido: string, paso: number): Montaje =>
    cpu.montaje(cpu.PASOS[recorrido]?.[paso] ?? cpu.ENCENDIDA);
  const abiertos = (montaje: Montaje): readonly string[] =>
    montaje.solidos.filter(({ id, luz = 0 }) => /^cajon-\d+$/.test(id) && luz > 0).map(({ id }) => id);

  it('abre el cajón de la orden y después el del dato', () => {
    expect(abiertos(instante('un-load', 0))).toEqual([]);
    expect(abiertos(instante('un-load', 1))).toEqual(['cajon-0']);
    expect(abiertos(instante('un-load', 4))).toEqual(['cajon-10']);
  });

  it('acaba el LOAD con un 5 en el acumulador', () => {
    const { maquina } = cpu.PASOS['un-load']?.at(-1) ?? cpu.ENCENDIDA;
    expect(maquina).toMatchObject({ acumulador: 5, dato: 5, contador: 1, fase: 'buscar' });
  });

  it('salta solo cuando el acumulador vale 0', () => {
    expect(luzDe(instante('un-salto', 2), 'salto-al-contador-0')).toBe(0);
    expect(luzDe(instante('un-salto', 4), 'salto-al-contador-0')).toBe(1);
    expect(luzDe(instante('un-salto', 1), 'cero')).toBe(0);
    expect(luzDe(instante('un-salto', 3), 'cero')).toBe(1);
  });

  it('en la cifra de las unidades de 5 + 3, la primera NAND da un 0 y el acarreo sale', () => {
    const sumando = instante('hasta-las-puertas', 3);
    const puertas = ['n1', 'acarreo', 'suma', 'y'].map((id) => luzDe(sumando, `nand-${id}-burbuja`));
    expect(puertas).toEqual([0, 1, 0, 1]);
    expect(luzDe(sumando, 'alu-acarreo-0')).toBe(1);
    expect(cpu.PASOS['hasta-las-puertas']?.at(-1)?.maquina.acumulador).toBe(8);
  });

  it('la ALU tiene ocho pisos y el de las unidades lleva dentro diez NAND', () => {
    const { solidos, dentro } = cpu.montaje(cpu.ENCENDIDA);
    expect(solidos.filter(({ id }) => /^alu-cifra-\d$/.test(id))).toHaveLength(8);
    expect(dentro?.montaje.solidos.filter(({ forma }) => forma === 'hoja')).toHaveLength(10);
  });
});

describe('los órganos del EDVAC', () => {
  it('la memoria tiene sus 8192 palabras de 32 cifras', () => {
    const { solidos } = edvac.montaje(edvac.VACIA);
    const copias = (id: string) => solidos.find((solido) => solido.id === id)?.copias?.cuantas ?? [0, 0, 0];
    expect(copias('m-palabras').reduce((a, b) => a * b)).toBe(8192);
    expect(copias('m/orden-resto')[0] + 1).toBe(32);
  });

  it('las órdenes empiezan por 1 y los números por 0, y antes de cargar no hay nada', () => {
    const cargada = edvac.montaje({ por: [], cargada: true });
    expect([luzDe(cargada, 'm/orden-primera'), luzDe(cargada, 'm/numero-primera')]).toEqual([1, 0]);
    expect(luzDe(edvac.montaje(edvac.VACIA), 'm/orden-primera')).toBe(0);
  });
});
