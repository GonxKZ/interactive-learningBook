import { describe, expect, it } from 'vitest';
import { camaraDeEstampa } from '../grabado/geometria.ts';
import type { Montaje, Solido, V3 } from '../montaje/montaje.ts';
import { conSuMontaje, esPlano } from './con-su-montaje.ts';
import type { MontajeLeido } from '../montaje/contrato.ts';
import { PAPELES } from './estampas.ts';
import type { Tamano } from './estampas.ts';
import { altoDeLetra, letrerosDe } from './legible.ts';
import { esquinasDe, miradaDe } from './llamadas.ts';
import { planoDe } from './plano.ts';
import { yendoA } from './recorrido.ts';
import type { Parada } from './recorrido.ts';

const caja = (pieza: string, en: V3, mide: V3, mas: Partial<Pick<Solido, 'aparte'>> = {}): Solido => ({
  id: pieza,
  pieza,
  forma: 'caja',
  en,
  mide,
  material: 'resina',
  ...mas,
});
const FUERA: readonly Solido[] = [
  caja('placa', [0, 0, 0], [40, 1, 12]),
  caja('chip', [-10, 1, 0], [8, 2, 8], { aparte: [0, 12, 0] }),
  caja('cristal', [10, 1, 0], [3, 1, 3], { aparte: [0, 5, 0] }),
];
const DENTRO: readonly Solido[] = [caja('celda', [2, 0, 1], [1, 3, 1])];
const montaje: Montaje = {
  metros: 0.001,
  solidos: FUERA,
  pose: { mira: [0, 0, 0], distancia: 90, grados: -20, altura: 40 },
  dentro: {
    pieza: 'chip',
    en: [-10, 1, 0],
    montaje: {
      metros: 1e-6,
      solidos: [caja('suelo', [0, -1, 0], [30, 1, 30]), ...DENTRO],
      pose: { mira: [0, 0, 0], distancia: 60, grados: 10, altura: 30 },
    },
  },
};
const otro: Montaje = { ...montaje, metros: 0.002 };
const dibujo: MontajeLeido = {
  enReposo: montaje,
  enElPaso: (_, paso) => (paso === 0 ? montaje : otro),
};
const pieza = (id: string, padre: string | null, nombre = id) => ({ id, padre, nombre });
const lamina = {
  piezas: [
    pieza('placa', null),
    pieza('chip', 'placa'),
    pieza('celda', 'chip'),
    pieza('cristal', 'placa'),
    pieza('nota', 'chip'),
    pieza('aparte-de-todo', null),
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'Leer',
      pasos: [
        { pieza: 'chip', texto: '' },
        { pieza: 'celda', texto: '' },
      ],
    },
  ],
} as const;
const plano = planoDe(lamina, dibujo);
const parada = (id: string) => plano.paradas.find((una) => una.pieza === id);

/** La caja que ocupan unos puntos, en partes del papel. */
function enElPapel(puntos: readonly V3[], pose: Montaje['pose'], tamano: Tamano) {
  const { ancho, alto } = PAPELES[tamano];
  const { proyector } = miradaDe(camaraDeEstampa(pose, ancho, alto));
  const vistos = puntos.map(proyector);
  return {
    izquierda: Math.min(...vistos.map(({ x }) => x)) / ancho,
    derecha: Math.max(...vistos.map(({ x }) => x)) / ancho,
    arriba: Math.min(...vistos.map(({ y }) => y)) / alto,
    abajo: Math.max(...vistos.map(({ y }) => y)) / alto,
  };
}
const puntosDe = (solidos: readonly Solido[], despiece: number, cual?: string): readonly V3[] =>
  esquinasDe(solidos, despiece).flatMap(({ solido, puntos }) =>
    cual === undefined || solido.pieza === cual ? puntos : [],
  );

describe('planoDe', () => {
  it.each(['ancho', 'estrecho'] as const)('la lámina entera cabe en el papel %s', (tamano) => {
    const caja = enElPapel(puntosDe(FUERA, 0), plano.reposo[tamano], tamano);
    expect(Math.min(caja.izquierda, caja.arriba)).toBeGreaterThan(0);
    expect(Math.max(caja.derecha, caja.abajo)).toBeLessThan(1);
    // Y lo aprovecha: llega al borde de lo que se le deja, a lo ancho o a lo alto.
    expect(Math.max(caja.derecha - caja.izquierda, caja.abajo - caja.arriba)).toBeGreaterThan(0.6);
  });

  it('en una página estrecha se gira lo que es mucho más largo que alto', () => {
    const giroDe = (mide: V3): readonly [number, number] => {
      const solo: Montaje = { metros: 1, pose: montaje.pose, solidos: [caja('placa', [0, 0, 0], mide)] };
      const { ancho, estrecho } = planoDe(lamina, { ...dibujo, enReposo: solo }).reposo;
      return [ancho.grados, estrecho.grados];
    };
    expect(giroDe([90, 1, 6])).toEqual([-20, -52]);
    expect(giroDe([9, 9, 9])).toEqual([-20, -20]);
  });

  it('empieza por la lámina entera y sin separar, y después las separa', () => {
    expect(plano.paradas[0]).toMatchObject({ pieza: 'placa', nivel: 0, despiece: 0 });
    expect(plano.paradas[0]?.pose).toBeUndefined();
    expect(parada('chip')).toMatchObject({ nivel: 0, despiece: 1 });
  });

  it('hay una parada para cada pieza que se explica, en su orden', () => {
    expect(plano.paradas.map((una) => una.pieza)).toEqual(lamina.piezas.map(({ id }) => id));
  });

  it('cada pieza se ve entera al ir a ella, ya apartada de las demás', () => {
    for (const cual of ['chip', 'cristal']) {
      const pose = parada(cual)?.pose;
      if (pose === undefined) throw new Error(`«${cual}» no tiene cámara`);
      const caja = enElPapel(puntosDe(FUERA, 1, cual), pose, 'ancho');
      expect(Math.min(caja.izquierda, caja.arriba)).toBeGreaterThan(0.1);
      expect(Math.max(caja.derecha, caja.abajo)).toBeLessThan(0.9);
      expect(pose.distancia).toBeLessThan(plano.reposo.ancho.distancia);
    }
  });

  it('o se ve la lámina entera o se ve de cerca, dentro de su filete: a medias se cortaría en el aire', () => {
    const paradas = [...plano.paradas, ...(plano.casos['leer'] ?? [])].filter(({ nivel }) => nivel === 0);
    for (const tamano of ['ancho', 'estrecho'] as const)
      for (const { pose, poseEstrecha } of paradas) {
        const suya = tamano === 'ancho' ? pose : poseEstrecha;
        if (suya === undefined) continue;
        const veces = plano.reposo[tamano].distancia / suya.distancia;
        expect(veces <= 1.001 || veces >= 1.999).toBe(true);
      }
  });

  it('a lo que está dentro de otra pieza se baja', () => {
    expect(parada('celda')).toMatchObject({ nivel: 1 });
    expect(parada('celda')?.pose?.grados).toBe(10);
  });

  it('lo que no está dibujado se cuenta mirando lo que lo contiene, sin ponerle nombre a otra cosa', () => {
    const { pose, ancla, suelta } = parada('nota') ?? {};
    expect(pose).toEqual(parada('chip')?.pose);
    expect(ancla).toBeUndefined();
    expect(suelta).toBeUndefined();
    expect(parada('nota')?.enElHilo).toBe(false);
    // Y lo que no está en ninguna parte, con la lámina entera delante.
    expect(parada('aparte-de-todo')).toMatchObject({ nivel: 0, despiece: 1, enElHilo: false });
    expect(parada('aparte-de-todo')?.pose).toBeUndefined();
  });

  it('el nombre cuelga de un punto de la pieza', () => {
    const ancla = parada('cristal')?.ancla;
    expect(ancla?.[1]).toBeCloseTo(1 + 5 + 1, 3);
    expect(ancla?.[0]).toBeGreaterThan(8);
    expect(ancla?.[0]).toBeLessThan(12);
  });

  it('de varias iguales que no se leen todas a la vez, en el hilo se lee una; en un recorrido se ven todas', () => {
    const tarjetas = [-40, -20, 0, 20, 40].map((x, i): Solido => ({
      ...caja('chip', [x, 1, 0], [8, 1, 8]),
      id: `chip-${String(i)}`,
      impresos: [{ texto: `add t${String(i)}`, en: [0, 0], cuerpo: 1.2 }],
    }));
    const solo: Montaje = {
      metros: 1,
      pose: { ...montaje.pose, grados: 0, altura: 60 },
      solidos: [caja('placa', [0, 0, 0], [96, 1, 12]), ...tarjetas],
    };
    const suyo = planoDe(lamina, { enReposo: solo, enElPaso: () => solo });
    const { ancho, alto } = PAPELES.estrecho;
    /** Lo que mide la letra de la tarjeta de en medio, desde lo más cerca que se llega. */
    const letraDesde = ({ poseEstrecha, acercarseEnEstrecho }: Partial<Parada> = {}): number => {
      const pose = acercarseEnEstrecho?.pose ?? poseEstrecha;
      if (pose === undefined) throw new Error('No se acerca');
      const mirada = miradaDe(camaraDeEstampa(pose, ancho, alto));
      return Math.min(...letrerosDe(tarjetas.slice(2, 3)).map((uno) => altoDeLetra(uno, mirada)));
    };
    const enElHilo = letraDesde(suyo.paradas.find((una) => una.pieza === 'chip'));
    // Al tamaño más pequeño, un punto del papel son 0,65 píxeles.
    expect(enElHilo * 0.65).toBeGreaterThan(9);
    expect(letraDesde(suyo.casos['leer']?.[0])).toBeLessThan(enElHilo / 2);
  });

  it.each(['ancho', 'estrecho'] as const)(
    'a una pieza diminuta se llega hasta que se ve bien, aunque lo de alrededor se salga del papel %s',
    (tamano) => {
      const grano = caja('cristal', [15, 1, 3], [0.2, 0.2, 0.2], { aparte: [0, 2, 0] });
      const con = [...FUERA.filter((uno) => uno.pieza !== 'cristal'), grano];
      const { paradas, reposo } = planoDe(lamina, { ...dibujo, enReposo: { ...montaje, solidos: con } });
      const suya = paradas.find((una) => una.pieza === 'cristal');
      const pose = (tamano === 'ancho' ? suya?.pose : suya?.poseEstrecha) ?? montaje.pose;
      const { arriba, abajo, izquierda, derecha } = enElPapel(puntosDe(con, 1, 'cristal'), pose, tamano);
      expect(Math.max(abajo - arriba, derecha - izquierda)).toBeGreaterThan(0.17);
      expect(pose.distancia).toBeLessThan(reposo[tamano].distancia / 4);
    },
  );

  it('de varias iguales que con todas a la vista no se distinguen, se va a la de en medio y las demás asoman', () => {
    const iguales = Array.from({ length: 8 }, (_, i) => ({
      ...caja('cristal', [-17.5 + i * 5, 1, 0], [0.8, 0.8, 0.8], { aparte: [0, 3, 0] }),
      id: `cristal/${String(i)}`,
    }));
    const con = [caja('placa', [0, 0, 0], [40, 1, 12]), ...iguales];
    const { paradas } = planoDe(lamina, { ...dibujo, enReposo: { ...montaje, solidos: con } });
    const suya = paradas.find((una) => una.pieza === 'cristal');
    const pose = suya?.pose ?? montaje.pose;
    const cajas = iguales.map((uno) => enElPapel(puntosDe([uno], 1), pose, 'ancho'));
    const alto = ({ arriba, abajo }: { arriba: number; abajo: number }) => abajo - arriba;
    expect(Math.max(...cajas.map(alto))).toBeGreaterThan(0.17);
    const enMedio = cajas[3];
    expect(((enMedio?.izquierda ?? 0) + (enMedio?.derecha ?? 0)) / 2).toBeCloseTo(0.5, 1);
    const seVen = cajas.filter(({ izquierda, derecha }) => derecha > 0 && izquierda < 1).length;
    expect(seVen).toBeGreaterThan(1);
    expect(seVen).toBeLessThan(8);
    // Y el nombre sale de ella, no de la de al lado.
    expect(Math.abs((suya?.ancla?.[0] ?? 0) - -2.5)).toBeLessThan(1);

    // Si se ha tocado otra, la cámara y el nombre van a esa.
    expect(suya?.iguales).toMatchObject({ una: 'cristal/3', lejos: { 'cristal/3': [0, 0, 0] } });
    const alSitio = paradas.findIndex((una) => una.pieza === 'cristal');
    const otra = yendoA(paradas, alSitio, 'cristal/6')[alSitio];
    const suCaja = enElPapel(puntosDe(iguales.slice(6, 7), 1), otra?.pose ?? montaje.pose, 'ancho');
    expect((suCaja.izquierda + suCaja.derecha) / 2).toBeCloseTo(0.5, 1);
    expect(otra?.ancla?.[0]).toBeCloseTo((suya?.ancla?.[0] ?? 0) + 15, 3);
    expect(yendoA(paradas, alSitio, 'placa')).toEqual(paradas);
  });

  it('una pieza se coge con la mano y se lleva lo que tiene dentro; la lámina entera, no', () => {
    expect(parada('chip')?.suelta).toEqual({ celda: 1, nota: 1 });
    expect(parada('cristal')?.suelta).toEqual({});
    expect(parada('placa')?.suelta).toBeUndefined();
  });

  it('nombra en la estampa lo que se ve de fuera, si el nombre cabe', () => {
    expect(parada('chip')?.enLaEstampa).toBe('siempre');
    expect(parada('celda')?.enLaEstampa).toBeUndefined();
    const largo = 'un nombre que no cabe en ninguna página del libro';
    const conLargo = { ...lamina, piezas: [pieza('placa', null, largo), pieza('chip', 'placa')] };
    const [placa, chip] = planoDe({ ...conLargo, recorridos: [] }, dibujo).paradas;
    expect(placa?.enLaEstampa).toBeUndefined();
    expect(chip?.enLaEstampa).toBe('siempre');
  });

  it('en el hilo no caben todas: van las de fuera, y antes las grandes', () => {
    const muchas = Array.from({ length: 30 }, (_, i) => `letra-${String(i)}`);
    const solidos = [
      ...FUERA,
      ...muchas.map((id, i) => caja(id, [i - 15, 1, 5], [0.5, 0.5, i < 10 ? 2 : 0.5])),
    ];
    const piezas = [...lamina.piezas, ...muchas.map((id) => pieza(id, 'chip'))];
    const suyas = planoDe({ ...lamina, piezas }, { ...dibujo, enReposo: { ...montaje, solidos } }).paradas;
    const delHilo = suyas.filter(({ enElHilo }) => enElHilo !== false).map((una) => una.pieza);
    expect(delHilo).toHaveLength(16);
    expect(delHilo).toEqual(expect.arrayContaining(['placa', 'chip', 'cristal', ...muchas.slice(0, 10)]));
  });

  it('en un recorrido las piezas están juntas y no se cogen', () => {
    expect(plano.casos['leer']).toHaveLength(2);
    expect(plano.casos['leer']?.[0]).toMatchObject({ pieza: 'chip', despiece: 0 });
    expect(plano.casos['leer']?.[0]?.suelta).toBeUndefined();
    expect(plano.casos['leer']?.[1]).toMatchObject({ pieza: 'celda', nivel: 1 });
  });

  describe('lo que hay que ver a la vez', () => {
    /** Dos papeles pequeños, uno en cada punta de la placa. */
    const papeles = [
      caja('placa', [0, 0, 0], [60, 1, 12]),
      caja('chip', [-20, 1, 0], [4, 1, 4]),
      caja('cristal', [20, 1, 0], [4, 1, 4]),
    ];
    const iluminado = (cual: string): Montaje => ({
      ...montaje,
      solidos: papeles.map((solido) => (solido.id === cual ? { ...solido, luz: 1 } : solido)),
    });
    const deDos: MontajeLeido = {
      enReposo: { ...montaje, solidos: papeles },
      enElPaso: (_, paso) => iluminado(paso === 0 ? 'placa' : 'chip'),
    };
    /** Cuánto se ve de una pieza desde una parada, de 0 a 1. */
    const seVe = (una: Parada | undefined, cual: string, tamano: Tamano): number => {
      const pose = tamano === 'ancho' ? una?.pose : una?.poseEstrecha;
      // Sin cámara propia se está viendo la lámina entera.
      if (pose === undefined) return 1;
      const { izquierda, derecha } = enElPapel(puntosDe(papeles, 0, cual), pose, tamano);
      return Math.max(0, Math.min(1, derecha) - Math.max(0, izquierda)) / (derecha - izquierda);
    };
    const enElPaso = (aLaVista?: readonly string[]): Parada | undefined => {
      const paso = { pieza: 'chip', texto: '', ...(aLaVista && { aLaVista }) };
      const recorridos = [{ id: 'x', titulo: 'X', pasos: [{ pieza: 'placa', texto: '' }, paso] }] as const;
      return planoDe({ ...lamina, recorridos }, deDos).casos['x']?.[1];
    };

    it.each(['ancho', 'estrecho'] as const)('un paso puede pedir que se vea otra pieza, en %s', (tamano) => {
      expect(seVe(enElPaso(), 'cristal', tamano)).toBeLessThan(1);
      expect([
        seVe(enElPaso(['cristal']), 'chip', tamano),
        seVe(enElPaso(['cristal']), 'cristal', tamano),
      ]).toEqual([1, 1]);
    });

    it.each(['ancho', 'estrecho'] as const)(
      'si al tocar una cambia otra, se ven las dos, en %s',
      (tamano) => {
        const alTocar = (alMirar?: MontajeLeido['alMirar']) =>
          planoDe(lamina, { ...deDos, ...(alMirar && { alMirar }) }).paradas.find(
            (una) => una.pieza === 'chip',
          );
        expect(seVe(alTocar(), 'cristal', tamano)).toBeLessThan(1);
        const conLaOtra = alTocar(() => iluminado('cristal'));
        expect([seVe(conLaOtra, 'chip', tamano), seVe(conLaOtra, 'cristal', tamano)]).toEqual([1, 1]);
      },
    );
  });

  it('se puede escribir en la página y volver a leer', () => {
    expect(JSON.parse(JSON.stringify(plano))).toEqual(plano);
  });
});

describe('conSuMontaje', () => {
  const guion = conSuMontaje(plano, dibujo);

  it('entre piezas no cambia nada, y en un recorrido cambia a mitad de camino', () => {
    expect(guion.montajeEn(3.4)).toBe(montaje);
    const leer = guion.casos['leer'];
    expect(leer?.aSaltos).toBe(true);
    expect([0, 0.4, 0.6, 1].map((avance) => leer?.montajeEn(avance))).toEqual([montaje, montaje, otro, otro]);
    expect(leer?.montajeEn(-1)).toBe(montaje);
    expect(leer?.montajeEn(9)).toBe(otro);
  });

  it('si al tocar una pieza cambia el dibujo, el del papel sigue siendo el de antes', () => {
    const alTocar = conSuMontaje(plano, { ...dibujo, alMirar: (cual) => (cual === 'chip' ? otro : montaje) });
    const suya = plano.paradas.findIndex((una) => una.pieza === 'chip');
    expect(alTocar.enElPapel).toBe(montaje);
    expect([suya - 1, suya, suya + 1].map(alTocar.montajeEn)).toEqual([montaje, otro, montaje]);
    expect(alTocar.aSaltos).toBe(true);
  });

  it('un caso se cuenta con otros números desde las cámaras del libro', () => {
    const pasos = ['chip', 'celda', 'chip', 'cristal'].map((cual) => ({
      pieza: cual,
      texto: `Mira ${cual}`,
    }));
    const { contar } = conSuMontaje(plano, {
      ...dibujo,
      contar: {
        leer: ({ n }) => ({
          titulo: `Con ${String(n)}`,
          pasos,
          enElPaso: (paso) => (paso < 2 ? montaje : otro),
        }),
      },
    });
    const con = contar?.['leer']?.({ n: 7 });
    expect([con?.titulo, con?.pasos]).toEqual(['Con 7', pasos]);
    const [chip, celda] = plano.casos['leer'] ?? [];
    expect(con?.paradas).toEqual([chip, celda, chip, parada('cristal')]);
    expect([0, 1.4, 1.6, 9].map((avance) => con?.montajeEn(avance))).toEqual([montaje, montaje, otro, otro]);
  });

  it('reconoce un plano leído de la página', () => {
    expect(esPlano(plano)).toBe(true);
    for (const malo of [null, 3, {}, { reposo: {}, paradas: 1, casos: {} }, { reposo: {}, paradas: [] }])
      expect(esPlano(malo)).toBe(false);
  });
});
