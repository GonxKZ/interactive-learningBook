import { describe, expect, it } from 'vitest';
import lamina from '../../contenido/laminas/lam-tres-puertas-al-nucleo/lamina.ts';
import {
  DEL_PROGRAMA,
  estadoDelPaso,
  montaje,
  REPOSO,
} from '../../contenido/laminas/lam-tres-puertas-al-nucleo/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-tres-puertas-al-nucleo/montaje.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ pieza, texto }, paso) => ({ recorrido: id, paso, pieza, texto })),
);
const TODOS: readonly Estado[] = [
  REPOSO,
  ...PASOS.map(({ recorrido, paso }) => estadoDelPaso(recorrido, paso)),
];
const buscar = (estado: Estado, id: string): Solido => {
  const hallado = montaje(estado).solidos.find((solido) => solido.id === id);
  if (hallado === undefined) throw new Error(`No está ${id}`);
  return hallado;
};
const enElPaso = (recorrido: string, paso: number, id: string): Solido =>
  buscar(estadoDelPaso(recorrido, paso - 1), id);
const dice = (solido: Solido): string => (solido.impresos ?? []).map(({ texto }) => texto).join(' ');
/** Lo que se lee en un registro: el papel que está más arriba de los que hay en él. */
const loQuePone = (estado: Estado, registro: string): string => {
  const encima = montaje(estado)
    .solidos.filter(
      ({ pieza, id, impresos }) =>
        pieza === registro && !id.startsWith('registro-de-') && (impresos ?? []).length > 0,
    )
    .toSorted((a, b) => b.en[1] - a.en[1])[0];
  return encima === undefined ? '' : dice(encima);
};
/** El muro está en z = 2. Detrás queda el programa y delante, el núcleo. */
const estaEnElNucleo = ([, , z]: V3): boolean => z > 2;

describe('el montaje de las tres entradas', () => {
  it('conserva los mismos sólidos en todos los pasos, para que se muevan y no aparezcan', () => {
    const [reposo, ...otros] = TODOS.map((estado) => montaje(estado).solidos.map(({ id }) => id));
    expect(new Set(reposo).size).toBe(reposo?.length);
    for (const otro of otros) expect(otro).toEqual(reposo);
  });

  it('en cada paso se ve algo de la pieza de la que se habla', () => {
    for (const { recorrido, paso, pieza } of PASOS) {
      const suyos = montaje(estadoDelPaso(recorrido, paso)).solidos.filter(
        (solido) => solido.pieza === pieza,
      );
      expect(suyos.length, `${recorrido} ${String(paso + 1)}`).toBeGreaterThan(0);
      expect(suyos.some(({ luz }) => (luz ?? 0) >= 0.8)).toBe(true);
    }
  });

  it('en cada paso cambia de sitio, de tamaño o de texto algo más que la luz', () => {
    const sinLuz = (estado: Estado): string =>
      JSON.stringify(montaje(estado).solidos.map(({ luz: _, pieza: __, ...resto }) => resto));
    for (const { id, pasos } of lamina.recorridos)
      pasos.slice(1).forEach((_, i) => {
        expect(sinLuz(estadoDelPaso(id, i + 1)), `${id} ${String(i + 2)}`).not.toBe(
          sinLuz(estadoDelPaso(id, i)),
        );
      });
  });

  it('los 31 registros cruzan el muro cuando los guarda `uservec` y vuelven con `userret`', () => {
    expect(new Set(DEL_PROGRAMA).size).toBe(31);
    for (const { id, pasos } of lamina.recorridos.filter((uno) => uno.id !== 'un-fallo-sin-arreglo')) {
      const guarda = pasos.findIndex(({ pieza }) => pieza === 'uservec');
      const repone = pasos.findIndex(({ pieza }) => pieza === 'userret');
      for (const nombre of DEL_PROGRAMA) {
        const donde = pasos.map((_, paso) =>
          estaEnElNucleo(buscar(estadoDelPaso(id, paso), `registro-${nombre}`).en),
        );
        expect(donde).toEqual(pasos.map((_, paso) => paso >= guarda && paso < repone));
      }
    }
  });

  it('dos registros no comparten casilla', () => {
    for (const estado of TODOS) {
      const sitios = DEL_PROGRAMA.map((nombre) => buscar(estado, `registro-${nombre}`).en.join());
      expect(new Set(sitios).size).toBe(31);
    }
  });

  it('la bola no pasa del muro sin su permiso, y mientras lo tiene lo lleva puesto', () => {
    for (const { recorrido, paso } of PASOS) {
      const estado = estadoDelPaso(recorrido, paso);
      const [bola, permiso] = [buscar(estado, 'bola').en, buscar(estado, 'permiso').en];
      expect(bola[0] === permiso[0] && bola[2] === permiso[2]).toBe(estado.nivel);
      if (estaEnElNucleo(bola)) expect(estado.nivel).toBe(true);
    }
  });
});

describe('lo que hay apuntado', () => {
  it('una petición deja un 8 y vuelve a la instrucción de después', () => {
    const en = (paso: number): Estado => estadoDelPaso('una-peticion', paso - 1);
    expect([1, 2, 7, 10].map((paso) => loQuePone(en(paso), 'sepc'))).toEqual([
      '',
      'ecall',
      'ecall',
      'ecall + 4',
    ]);
    expect([2, 3].map((paso) => en(paso).motivo)).toEqual([false, true]);
    expect(dice(buscar(en(3), 'motivo'))).toBe('8');
    expect(dice(buscar(en(8), 'vuelta-guardada'))).toBe('ecall + 4');
    expect([4, 5, 7, 11].map((paso) => loQuePone(en(paso), 'pc'))).toEqual([
      'ecall',
      'uservec',
      'usertrap',
      'ecall + 4',
    ]);
  });

  it('un fallo con arreglo deja un 13, y la lectura se repite con su página puesta', () => {
    const en = (paso: number): Estado => estadoDelPaso('un-fallo-con-arreglo', paso - 1);
    expect(dice(buscar(en(3), 'motivo'))).toBe('13');
    expect(loQuePone(en(7), 'sepc')).toBe('ld');
    expect(loQuePone(en(7), 'pc')).toBe('ld');
    const hueco = buscar(en(7), 'hueco-de-la-pagina').en;
    expect([5, 6, 7].map((paso) => buscar(en(paso), 'pagina-nueva').en[0] === hueco[0])).toEqual([
      false,
      true,
      true,
    ]);
  });

  it('un fallo sin arreglo no vuelve: el programa se queda tapado', () => {
    expect(enElPaso('un-fallo-sin-arreglo', 3, 'tapa').en[2]).toBeGreaterThan(2);
    expect(enElPaso('un-fallo-sin-arreglo', 4, 'tapa').en[2]).toBeLessThan(2);
    expect(dice(enElPaso('un-fallo-sin-arreglo', 4, 'tapa'))).toBe('cerrado');
  });

  it('una interrupción lleva un 5 y el bit a 1, y otro programa pisa `sepc` sin tocar el trapframe', () => {
    const en = (paso: number): Estado => estadoDelPaso('una-interrupcion', paso - 1);
    expect(dice(buscar(en(4), 'motivo'))).toBe('5');
    expect(dice(buscar(en(4), 'bit-de-interrupcion'))).toBe('1');
    expect(dice(buscar(estadoDelPaso('una-peticion', 2), 'bit-de-interrupcion'))).toBe('0');
    expect([7, 8, 9].map((paso) => loQuePone(en(paso), 'sepc'))).toEqual(['add', 'otra', 'add']);
    expect([7, 8, 9].map((paso) => dice(buscar(en(paso), 'vuelta-guardada')))).toEqual(['add', 'add', 'add']);
    expect(loQuePone(en(10), 'pc')).toBe('add');
  });

  it('dentro del núcleo `stvec` lleva a la otra rutina, y al salir vuelve a la puerta', () => {
    const en = (paso: number): string => loQuePone(estadoDelPaso('una-peticion', paso - 1), 'stvec');
    expect([1, 7, 9, 10, 11].map(en)).toEqual(['uservec', 'kernelvec', 'kernelvec', 'uservec', 'uservec']);
  });
});

it('los dos extremos de un hilo suben lo mismo al separarse las piezas', () => {
  const { solidos } = montaje(REPOSO);
  const sube = (id: string): number => solidos.find((solido) => solido.id === id)?.aparte?.[1] ?? 0;
  for (const [cable, uno, otro] of [
    ['hilo-de-pc', 'registro-de-pc', 'bola'],
    ['hilo-de-stvec', 'registro-de-stvec', 'uservec'],
    ['hilo-de-sepc', 'registro-de-sepc', 'instruccion-peticion'],
    ['de-usertrap-a-syscall', 'tarjeta-usertrap', 'tarjeta-syscall'],
    ['lo-que-lee', 'instruccion-fallo', 'hueco-de-la-pagina'],
  ] as const)
    expect([sube(uno), sube(otro)]).toEqual([sube(cable), sube(cable)]);
});
