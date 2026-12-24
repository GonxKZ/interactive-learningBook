/** Cada suelo tapa su aparato y deja ver los de los niveles de más arriba, y se van poniendo de uno en uno. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-niveles-de-the/lamina.ts';
import {
  alturaDe,
  APARATOS,
  estadoDelPaso,
  montaje,
  NIVELES,
  puestos,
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
      expect(enSuSitio).toEqual(NIVEL.slice(0, puestos(estado)));
      expect(pieza).toBe(paso === 0 ? 'maquina' : `nivel-${puestos(estado) - 1}`);
    }
  });

  it('el aviso va por el escalón del nivel del que se habla, con algo encendido', () => {
    for (const [paso, { pieza }] of pasosDe('el-operador-teclea').entries()) {
      const estado = enElPaso('el-operador-teclea', paso);
      const [x, y] = solido('aviso', estado).en;
      const encima = NIVEL.filter((nivel) => dentro(suelo(nivel).hoja.contorno, x - suelo(nivel).en[0]));
      // La consola asoma por encima del suelo del nivel 1, que es el que hay debajo del que la tapa.
      const suyo = pieza.startsWith('maquina') ? 1 : Number(pieza.split('/')[0]?.slice('nivel-'.length));
      expect([paso, encima.findLast((nivel) => alturaDe(nivel) <= y)]).toEqual([paso, suyo]);
      const { solidos } = montaje(estado);
      expect(solidos.filter(({ id, luz = 0 }) => id !== 'aviso' && luz > 0.35)).not.toEqual([]);
    }
    expect(montaje(REPOSO).solidos.some(({ id }) => id === 'aviso')).toBe(false);
  });
});
