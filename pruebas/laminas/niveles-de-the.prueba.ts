/** Cada suelo tapa su aparato y deja ver los de los niveles de más arriba, y se van poniendo de uno en uno. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-niveles-de-the/lamina.ts';
import {
  alturaDe,
  APARATOS,
  CABEN,
  estadoDelPaso,
  montaje,
  NIVELES,
  REPOSO,
} from '#contenido/laminas/lam-niveles-de-the/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-niveles-de-the/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const APARATO = ['procesador', 'tambor', 'consola', 'cinta-0'];
const solido = (cual: string, estado = REPOSO): Solido => {
  const suyo = montaje(estado).solidos.find(({ id }) => id === cual);
  if (suyo === undefined) throw new Error(`no hay ningún «${cual}»`);
  return suyo;
};
const suelo = (nivel: number, estado = REPOSO) => {
  const suyo = solido(`suelo-${nivel}`, estado);
  if (suyo.forma !== 'hoja') throw new Error('un suelo es una hoja');
  return suyo;
};
const dentro = (contorno: readonly (readonly [number, number])[], x: number): boolean => {
  const lados = contorno.map(([lado]) => lado);
  return Math.min(...lados) <= x && x <= Math.max(...lados);
};
/** Si ese suelo tapa el aparato: está encima de él y no tiene ventana en su sitio. */
const tapa = (nivel: number, aparato: number): boolean => {
  const { en, hoja } = suelo(nivel);
  const x = solido(APARATO[aparato] ?? '').en[0] - en[0];
  return dentro(hoja.contorno, x) && !(hoja.huecos ?? []).some((hueco) => dentro(hueco, x));
};
const NIVEL = Array.from({ length: NIVELES }, (_, nivel) => nivel);
const pasosDe = (cual: string) => lamina.recorridos.find(({ id }) => id === cual)?.pasos ?? [];

describe('en el papel', () => {
  it('cada nivel tapa su aparato, y ninguno tapa el de otro', () => {
    for (const nivel of NIVEL)
      for (let aparato = 0; aparato < APARATOS; aparato++)
        expect([nivel, aparato, tapa(nivel, aparato)]).toEqual([nivel, aparato, nivel === aparato]);
  });

  it('los aparatos son los que cuenta la lámina, en el mismo orden', () => {
    expect(APARATO.map((cual) => solido(cual).pieza)).toEqual(
      lamina.piezas.flatMap(({ id, padre }) => (padre === 'maquina' ? [id] : [])),
    );
  });

  it('cada suelo lleva escrito su número y está encima del anterior', () => {
    for (const nivel of NIVEL) {
      expect(suelo(nivel).hoja.impresos).toEqual([expect.objectContaining({ texto: String(nivel) })]);
      expect(alturaDe(nivel)).toBeGreaterThan(alturaDe(nivel - 1));
    }
  });
});

describe('al contarlo', () => {
  const enElPaso = (recorrido: string, paso: number): Estado => estadoDelPaso(recorrido, paso);

  it('al llegar a un nivel, su suelo ya está puesto y el siguiente sigue en el aire', () => {
    for (const [paso, { pieza }] of pasosDe('lo-que-desaparece').entries()) {
      const estado = enElPaso('lo-que-desaparece', paso);
      const enSuSitio = NIVEL.filter((nivel) => suelo(nivel, estado).en[1] === suelo(nivel).en[1]);
      expect(enSuSitio).toEqual(NIVEL.slice(0, estado.suelos));
      expect(pieza).toBe(paso === 0 ? 'maquina' : `nivel-${estado.suelos - 1}`);
    }
  });

  /** Todos los pasos de todos los casos, con cómo queda cada uno. */
  const TODOS = lamina.recorridos.flatMap(({ id, pasos }) =>
    pasos.map(({ pieza, texto }, paso) => ({ caso: id, paso, pieza, texto, estado: enElPaso(id, paso) })),
  );

  it.each(TODOS.filter(({ estado }) => estado.aviso !== undefined))(
    '$caso, paso $paso: el aviso va por el escalón de lo que se cuenta, con algo encendido',
    ({ estado, pieza }) => {
      const [x, y] = solido('aviso', estado).en;
      const encima = NIVEL.filter((nivel) => dentro(suelo(nivel).hoja.contorno, x - suelo(nivel).en[0]));
      // Un aparato asoma por encima del suelo que hay debajo del que lo tapa.
      const aparato = lamina.piezas
        .filter(({ padre }) => padre === 'maquina')
        .findIndex(({ id }) => id === pieza);
      const suyo = aparato >= 0 ? aparato - 1 : Number(pieza.split('/')[0]?.slice('nivel-'.length));
      expect(encima.findLast((nivel) => alturaDe(nivel) <= y)).toBe(suyo);
      const { solidos } = montaje(estado);
      expect(solidos.filter(({ id, luz = 0 }) => id !== 'aviso' && luz > 0.35)).not.toEqual([]);
    },
  );

  it('en reposo no hay ningún aviso, ni procesos de prueba, ni letreros', () => {
    const ids = montaje(REPOSO).solidos.map(({ id }) => id);
    expect(ids.filter((id) => /^(?:aviso|prueba-|averia|sin-cinta)/u.test(id))).toEqual([]);
  });

  it.each(TODOS.filter(({ pieza }) => pieza.startsWith('maquina/')))(
    '$caso, paso $paso: cuando se habla de un aparato, el suelo que lo tapa está levantado',
    ({ estado, pieza }) => {
      const cual = lamina.piezas
        .filter(({ padre }) => padre === 'maquina')
        .findIndex(({ id }) => id === pieza);
      expect(estado.suelos).toBeLessThanOrEqual(cual);
    },
  );

  it.each(TODOS.filter(({ estado }) => estado.prueban !== undefined))(
    '$caso, paso $paso: los procesos de prueba están encima del último suelo puesto',
    ({ estado }) => {
      expect(estado.prueban).toBe(estado.suelos - 1);
      expect(solido('prueba-0', estado).en[1]).toBeCloseTo(alturaDe(estado.suelos - 1), 9);
    },
  );

  it('en las bandejas del nivel 3 caben cuatro letras, sin salirse', () => {
    const bandeja = solido('bandeja-0');
    const letras = montaje({ ...REPOSO, entran: CABEN }).solidos.filter(({ id }) =>
      id.startsWith('letra-0-'),
    );
    expect(letras).toHaveLength(CABEN);
    for (const una of letras) {
      if (una.forma !== 'caja' || bandeja.forma !== 'caja') throw new Error('no son cajas');
      expect(Math.abs(una.en[0] - bandeja.en[0]) + una.mide[0] / 2).toBeLessThan(bandeja.mide[0] / 2);
      expect(una.en[1]).toBeCloseTo(bandeja.en[1] + bandeja.mide[1], 9);
    }
    const vacia = montaje(enElPaso('la-lectora-se-adelanta', 3)).solidos;
    expect(vacia.some(({ id }) => id.startsWith('letra-0-'))).toBe(false);
  });

  it('el segmento que falta está encima del tambor, y su sitio, vacío', () => {
    for (const paso of [0, 1, 2, 3]) {
      const estado = enElPaso('falta-un-segmento', paso);
      const [tambor, segmento] = [solido('tambor', estado), solido('segmento-c', estado)];
      expect(segmento.en[0]).toBeCloseTo(tambor.en[0], 9);
      expect(Math.abs(segmento.en[1] - tambor.en[1])).toBeLessThan(1.5);
      expect(solido('sitio-de-c', estado).pieza).toBe('nivel-1');
    }
    expect(solido('segmento-c', enElPaso('falta-un-segmento', 4)).en[1]).toBeCloseTo(alturaDe(1), 9);
  });
});
