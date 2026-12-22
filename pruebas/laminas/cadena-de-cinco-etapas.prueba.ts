import { describe, expect, it } from 'vitest';
import lamina from '../../contenido/laminas/lam-cadena-de-cinco-etapas/lamina.ts';
import {
  cicloDe,
  INICIAL,
  momentoDe,
  montaje,
} from '../../contenido/laminas/lam-cadena-de-cinco-etapas/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-cadena-de-cinco-etapas/montaje.ts';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';

const RECORRIDOS = ['sin-riesgos', 'el-resultado-de-la-anterior', 'carga-y-uso', 'salto-tomado'] as const;
const pasosDe = (recorrido: Estado['recorrido']) =>
  lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
const TODOS: readonly Estado[] = [
  INICIAL,
  ...RECORRIDOS.flatMap((recorrido) => pasosDe(recorrido).map((_, paso): Estado => ({ recorrido, paso }))),
];
/** Qué hay en cada puesto, de IF a WB. */
const puestos = (estado: Estado): readonly string[] => {
  const { instrucciones, burbujas } = momentoDe(estado);
  return [0, 1, 2, 3, 4].map((puesto) =>
    burbujas.includes(puesto)
      ? 'burbuja'
      : (instrucciones.find((instruccion) => instruccion.puesto === puesto)?.texto ?? ''),
  );
};

describe('la lámina', () => {
  it('no tiene piezas sueltas ni relaciones rotas', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('cada recorrido tiene su montaje', () => {
    expect(lamina.recorridos.map(({ id }) => id)).toEqual(RECORRIDOS);
  });

  it('cuando un paso dice en qué ciclo está, el montaje está en ese', () => {
    for (const recorrido of RECORRIDOS) {
      let ciclo = '';
      pasosDe(recorrido).forEach(({ texto }, paso) => {
        ciclo = /^Ciclo (?<cual>\d)\./u.exec(texto)?.groups?.['cual'] ?? ciclo;
        expect(String(cicloDe({ recorrido, paso }))).toBe(ciclo);
      });
    }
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

  it.each(TODOS)('en %j no hay dos cosas en el mismo puesto', (estado) => {
    const { instrucciones, burbujas } = momentoDe(estado);
    const ocupados = [...instrucciones.map(({ puesto }) => puesto), ...burbujas];
    expect(new Set(ocupados).size).toBe(ocupados.length);
  });

  it('la pieza de la que habla cada paso es la que lleva la luz entera', () => {
    for (const recorrido of RECORRIDOS)
      pasosDe(recorrido).forEach(({ pieza }, paso) => {
        const encendidas = montaje({ recorrido, paso }).solidos.filter(({ luz }) => luz === 1);
        expect(new Set(encendidas.map((encendido) => encendido.pieza))).toEqual(new Set([pieza]));
      });
  });

  it('el banco tiene los 32 registros', () => {
    const casillas = montaje(INICIAL).solidos.filter(({ id }) => id.startsWith('registro-'));
    expect(casillas).toHaveLength(32);
  });
});

describe('lo que hay en cada puesto', () => {
  it('en el ciclo 5 están las cinco instrucciones, una en cada etapa', () => {
    expect(puestos(INICIAL)).toEqual([
      'addi t4, a5, 1',
      'lw t3, 8(a4)',
      'xor t2, a0, a2',
      'sub t1, a2, a3',
      'add t0, a0, a1',
    ]);
    expect(momentoDe(INICIAL)).toMatchObject({ pc: 116, escrito: 't0', leidos: ['a4'] });
  });

  it('la suma lleva sus operandos en EX, y la cuenta hecha después', () => {
    const lleva = (paso: number) => momentoDe({ recorrido: 'sin-riesgos', paso }).instrucciones[0]?.equipaje;
    expect([0, 2, 5, 7, 8].map(lleva)).toEqual([
      undefined,
      undefined,
      'a0, a1 → t0',
      'a0 + a1 → t0',
      'a0 + a1 → t0',
    ]);
  });

  it('la resta coge su primer operando del atajo de detrás de la ALU', () => {
    const estado: Estado = { recorrido: 'el-resultado-de-la-anterior', paso: 5 };
    expect(momentoDe(estado).entradas).toEqual(['EX', null]);
    const conLuz = montaje(estado).solidos.filter(
      ({ id, luz }) => id.startsWith('atajo-') && (luz ?? 0) > 0.5,
    );
    expect(conLuz.map(({ id }) => id)).toEqual(['atajo-ex-0']);
  });

  it('entre la carga y la suma que la usa va una burbuja, y el dato llega por el otro atajo', () => {
    const en = (paso: number): Estado => ({ recorrido: 'carga-y-uso', paso });
    expect(puestos(en(0))).toEqual(['', 'add t1, t0, a1', 'lw t0, 8(a0)', '', '']);
    expect(puestos(en(2))).toEqual(['', 'add t1, t0, a1', 'burbuja', 'lw t0, 8(a0)', '']);
    expect(puestos(en(4))).toEqual(['', '', 'add t1, t0, a1', 'burbuja', 'lw t0, 8(a0)']);
    expect(momentoDe(en(4)).entradas).toEqual(['MEM', null]);
    expect(momentoDe(en(4)).instrucciones[0]?.equipaje).toBe('[a0 + 8] → t0');
    expect(momentoDe(en(3)).instrucciones[0]?.equipaje).toBe('a0 + 8 → t0');
  });

  it('un salto que se toma tira las dos instrucciones que iban detrás', () => {
    const en = (paso: number): Estado => ({ recorrido: 'salto-tomado', paso });
    expect(puestos(en(1))).toEqual(['sub t3, a2, a3', 'add t2, a0, a1', 'beq t0, t1, iguales', '', '']);
    expect(puestos(en(4))).toEqual(['xor t2, a0, a1', 'burbuja', 'burbuja', 'beq t0, t1, iguales', '']);
    expect([0, 1, 4].map((paso) => momentoDe(en(paso)).pc)).toEqual([104, 108, 140]);
    expect([0, 2, 3].map((paso) => momentoDe(en(paso)).salta)).toEqual([false, true, false]);
  });
});
