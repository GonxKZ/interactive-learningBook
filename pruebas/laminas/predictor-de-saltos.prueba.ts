import { describe, expect, it } from 'vitest';
import lamina from '../../contenido/laminas/lam-predictor-de-saltos/lamina.ts';
import { INICIAL, momentoDe, montaje } from '../../contenido/laminas/lam-predictor-de-saltos/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-predictor-de-saltos/montaje.ts';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { PREDICTORES } from '#dominio/instrumentos/ins-predictores-en-carrera/predictores.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = ['un-salto-conocido', 'una-llamada-y-su-vuelta', 'un-fallo'] as const;
const pasosDe = (recorrido: Estado['recorrido']) =>
  lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
const TODOS: readonly Estado[] = [
  INICIAL,
  ...RECORRIDOS.flatMap((recorrido) => pasosDe(recorrido).map((_, paso): Estado => ({ recorrido, paso }))),
];
const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((candidato) => candidato.id === id);
const lleno = (estado: Estado, numero: number): number | undefined => {
  const vaso = solido(estado, `contador-${String(numero)}`);
  return vaso?.forma === 'vaso' ? vaso.lleno : undefined;
};

describe('la lámina', () => {
  it('no tiene piezas sueltas ni relaciones rotas', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('cada recorrido tiene su montaje', () => {
    expect(lamina.recorridos.map(({ id }) => id)).toEqual(RECORRIDOS);
  });
});

describe('el montaje', () => {
  it.each(TODOS)('en %j, cada sólido es distinto y es de una pieza que existe', (estado) => {
    const { solidos } = montaje(estado);
    const ids = solidos.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    const { pieza: buscar } = indexarAnatomia(lamina);
    for (const { pieza } of solidos) if (pieza !== undefined) expect(buscar(pieza)).not.toBeNull();
  });

  it.each(TODOS)('en %j se ven todas las piezas', (estado) => {
    const vistas = new Set(montaje(estado).solidos.map(({ pieza }) => pieza));
    expect(lamina.piezas.map(({ id }) => id).filter((id) => !vistas.has(id))).toEqual([]);
  });

  it('la pieza de la que habla cada paso es la que lleva la luz entera', () => {
    for (const recorrido of RECORRIDOS)
      pasosDe(recorrido).forEach(({ pieza }, paso) => {
        const encendidas = montaje({ recorrido, paso }).solidos.filter(({ luz }) => luz === 1);
        expect(new Set(encendidas.map((encendido) => encendido.pieza))).toEqual(new Set([pieza]));
      });
  });

  it('dibuja las entradas que dice AMD', () => {
    const cuantas = (id: string): number => {
      const [x, y, z] = solido(INICIAL, id)?.copias?.cuantas ?? [0, 0, 0];
      return x * y * z;
    };
    expect(cuantas('fichas-de-la-btb')).toBe(1536);
    expect(cuantas('fichas-de-los-indirectos')).toBe(3072);
  });

  it('los contadores guardan lo que aprende un gshare de verdad en un bucle de cuatro vueltas', () => {
    const { alEmpezar, aprender } = PREDICTORES.gshare;
    const tabla = new Map<number, readonly number[]>();
    let historia = [true, true, true, false];
    for (let i = 0; i < 40; i++) {
      const tomado = i % 4 !== 3;
      const numero = historia.reduce((suma, bit) => suma * 2 + Number(bit), 0);
      const entrada = 100 ^ numero;
      tabla.set(entrada, aprender(tabla.get(entrada) ?? alEmpezar, historia, tomado));
      historia = [...historia.slice(1), tomado];
    }
    for (let numero = 96; numero < 112; numero++)
      expect(lleno(INICIAL, numero)).toBeCloseTo(((tabla.get(numero) ?? alEmpezar)[0] ?? 0) / 3);
  });
});

describe('un fallo', () => {
  const en = (paso: number): Estado => ({ recorrido: 'un-fallo', paso });

  it('mete tarjetas que sobran y las quita cuando se descubre', () => {
    expect([0, 1, 2, 3].map((paso) => momentoDe(en(paso)).cola.length)).toEqual([4, 7, 7, 4]);
    expect(
      momentoDe(en(1))
        .cola.slice(4)
        .every(({ sobra }) => sobra === true),
    ).toBe(true);
  });

  it('baja el contador una vez, y sigue apostando que sí', () => {
    expect(lleno(en(3), 111)).toBe(1);
    expect(lleno(en(4), 111)).toBeCloseTo(2 / 3);
  });

  it('acaba buscando en la instrucción de debajo', () => {
    expect(momentoDe(en(6))).toMatchObject({ direccion: 102, historia: '0110', via: 'debajo' });
  });
});

it('una llamada apila su vuelta, y el `ret` la saca', () => {
  const alto = (paso: number): number =>
    montaje({ recorrido: 'una-llamada-y-su-vuelta', paso }).solidos.filter(
      ({ id }) => id.startsWith('vuelta-') && id !== 'vuelta-a-la-direccion',
    ).length;
  expect([0, 1, 3, 4, 5].map(alto)).toEqual([3, 4, 4, 3, 3]);
});
