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
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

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

/** Las esquinas de lo que ocupa un sólido, desde su primera copia hasta la última, cerrado o con la lámina abierta. */
function esquinas(solido: Solido, abierta: boolean): readonly V3[] {
  const [dx, dy, dz] = abierta && solido.aparte !== undefined ? solido.aparte : [0, 0, 0];
  const [x, y, z] = [solido.en[0] + dx, solido.en[1] + dy, solido.en[2] + dz];
  if (!('mide' in solido)) return [[x, y, z]];
  const [ancho, alto, fondo] = solido.mide;
  const cuantas = solido.copias?.cuantas ?? [1, 1, 1];
  const paso = solido.copias?.paso ?? [0, 0, 0];
  const hasta = (eje: 0 | 1 | 2): number => (cuantas[eje] - 1) * paso[eje];
  return [x - ancho / 2, x + ancho / 2 + hasta(0)].flatMap((a) =>
    [y, y + alto + hasta(1)].flatMap((b) =>
      [z - fondo / 2, z + fondo / 2 + hasta(2)].map((c): V3 => [a, b, c]),
    ),
  );
}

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

  it.each(TODOS)('en %j cabe entera en el marco más estrecho, cerrada y abierta', (estado) => {
    const { pose, solidos } = montaje(estado);
    // En un marco más estrecho que 4:3 la cámara abre el campo, y en uno más ancho sobra sitio. Al levantarse del
    // papel, el motor acerca la lámina un 5 % (`situar`, en src/ui/motor/motor.ts).
    const cerca = { ...pose, distancia: pose.distancia * 0.95 };
    const camara = camaraDe(cerca, { ancho: 1200, alto: 900 });
    const seSale = (solido: Solido, abierta: boolean): boolean =>
      esquinas(solido, abierta).some((esquina) => {
        const { x, y } = proyectar(camara, esquina);
        return Math.min(x, y) < 0 || Math.max(x, y) > 1;
      });
    for (const abierta of [false, true])
      expect(solidos.filter((solido) => seSale(solido, abierta)).map(({ id }) => id)).toEqual([]);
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

  it('la suma que espera a la carga deja una burbuja delante y para a la que lleva detrás', () => {
    const en = (paso: number): Estado => ({ recorrido: 'carga-y-uso', paso });
    const [carga, suma, resta] = ['lw t0, 8(a0)', 'add t1, t0, a1', 'sub t2, a2, a3'];
    expect(puestos(en(0))).toEqual([resta, suma, carga, '', '']);
    expect(puestos(en(2))).toEqual([resta, suma, 'burbuja', carga, '']);
    expect(puestos(en(5))).toEqual(['xor t3, a4, a5', resta, suma, 'burbuja', carga]);
    expect(puestos(en(7))).toEqual(['addi t4, a3, 1', 'xor t3, a4, a5', resta, suma, 'burbuja']);
    expect([0, 3, 5, 7].map((paso) => momentoDe(en(paso)).pc)).toEqual([108, 108, 112, 116]);
  });

  it('el dato de la carga llega por el atajo de detrás de la memoria', () => {
    const en = (paso: number): Estado => ({ recorrido: 'carga-y-uso', paso });
    expect(momentoDe(en(5)).entradas).toEqual(['MEM', null]);
    expect(momentoDe(en(5)).instrucciones[0]?.equipaje).toBe('[a0 + 8] → t0');
    expect(momentoDe(en(4)).instrucciones[0]?.equipaje).toBe('a0 + 8 → t0');
  });

  it('al abrirse la lámina, los dos extremos de un cable suben lo mismo', () => {
    const { solidos } = montaje(INICIAL);
    const sube = (id: string) => solidos.find((solido) => solido.id === id)?.aparte?.[1] ?? 0;
    for (const [cable, uno, otro] of [
      ['camino-del-salto', 'alu', 'contador-de-programa'],
      ['camino-de-vuelta', 'prensa-de-escribir', 'registro-zero'],
      ['atajo-ex-0', 'ex-mem-dintel', 'selector-0'],
      ['atajo-mem-1', 'mem-wb-dintel', 'selector-1'],
      ['reloj-hasta-if-id', 'reloj', 'if-id-letrero'],
    ] as const)
      expect([sube(uno), sube(otro)]).toEqual([sube(cable), sube(cable)]);
  });

  it('un salto que se toma tira las dos instrucciones que iban detrás', () => {
    const en = (paso: number): Estado => ({ recorrido: 'salto-tomado', paso });
    expect(puestos(en(1))).toEqual(['sub t3, a2, a3', 'add t2, a0, a1', 'beq t0, t1, iguales', '', '']);
    expect(puestos(en(4))).toEqual(['xor t2, a0, a1', 'burbuja', 'burbuja', 'beq t0, t1, iguales', '']);
    expect([0, 1, 4].map((paso) => momentoDe(en(paso)).pc)).toEqual([104, 108, 140]);
    expect([0, 2, 3].map((paso) => momentoDe(en(paso)).salta)).toEqual([false, true, false]);
  });
});
