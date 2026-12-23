import { describe, expect, it } from 'vitest';
import {
  comprobar,
  conTurno,
  dekker,
  dosCerrojos,
  esperarAviso,
  filosofos,
  giratorio,
  mcs,
  mutexConFutex,
  panaderia,
  peterson,
} from './algoritmos.ts';
import {
  cerrojosDe,
  cumple,
  escribirLinea,
  escribirOperacion,
  esDeUnoEnUno,
  evaluar,
  lugaresDe,
  ordenDe,
  registrosDe,
  resolver,
  seCumple,
  type Algoritmo,
} from './programa.ts';

/** Las líneas de un hilo, como las lee el lector. */
const escritas = ({ hilos }: Algoritmo, hilo = 1, conOrden = false): readonly string[] =>
  (hilos[hilo - 1] ?? []).map((linea) => escribirLinea(linea, conOrden));

describe('cada algoritmo, escrito en C++', () => {
  it('mirar y después cerrar', () => {
    expect(escritas(comprobar)).toEqual([
      'while (echado.load() != 0) {}',
      'echado.store(1);',
      '// dentro',
      'echado.store(0);',
    ]);
  });

  it('giratorio', () => {
    expect(escritas(giratorio(2), 2)).toEqual([
      'while (echado.exchange(1) != 0) {}',
      '// dentro',
      'echado.store(0);',
    ]);
  });

  it('Peterson, con su orden de memoria escrito entero', () => {
    expect(escritas(peterson('acq_rel'), 2, true)).toEqual([
      'quiere[2].store(1, memory_order_release);',
      'turno.store(1, memory_order_release);',
      'while (quiere[1].load(memory_order_acquire) != 0 && turno.load(memory_order_acquire) != 2) {}',
      '// dentro',
      'quiere[2].store(0, memory_order_release);',
    ]);
    expect(escritas(peterson(), 1, true)[2]).toBe(
      'while (quiere[2].load(memory_order_seq_cst) != 0 && turno.load(memory_order_seq_cst) != 1) {}',
    );
  });

  it('Dekker', () => {
    expect(escritas(dekker())).toEqual([
      'quiere[1].store(1);',
      'r1 = quiere[2].load();',
      'if (r1 == 1) r2 = turno.load();',
      'if (r1 == 1 && r2 == 2) quiere[1].store(0);',
      'if (r1 == 1 && r2 == 2) while (turno.load() != 1) {}',
      'if (r1 == 1 && r2 == 2) quiere[1].store(1);',
      'if (r1 == 1) while (quiere[2].load() != 0) {}',
      '// dentro',
      'turno.store(2);',
      'quiere[1].store(0);',
    ]);
  });

  it('la panadería, con el empate a favor del hilo de número menor', () => {
    expect(escritas(panaderia(3), 2)).toEqual([
      'eligiendo[2].store(1);',
      'r2 = numero[1].load();',
      'r3 = numero[3].load();',
      'numero[2].store(max(r2, r3) + 1);',
      'eligiendo[2].store(0);',
      'r1 = numero[2].load();',
      'while (eligiendo[1].load() != 0) {}',
      'while (numero[1].load() != 0 && numero[1].load() <= r1) {}',
      'while (eligiendo[3].load() != 0) {}',
      'while (numero[3].load() != 0 && numero[3].load() < r1) {}',
      '// dentro',
      'numero[2].store(0);',
    ]);
  });

  it('con turno', () => {
    expect(escritas(conTurno(2), 1, true)).toEqual([
      'r1 = siguiente.fetch_add(1, memory_order_relaxed);',
      'while (atendiendo.load(memory_order_acquire) != r1) {}',
      '// dentro',
      'atendiendo.store(r1 + 1, memory_order_release);',
    ]);
  });

  it('MCS', () => {
    expect(escritas(mcs(3), 3, true)).toEqual([
      'detras[3].store(0, memory_order_relaxed);',
      'r1 = cola.exchange(3, memory_order_acq_rel);',
      'if (r1 != 0) espera[3].store(1, memory_order_relaxed);',
      'if (r1 != 0) detras[r1].store(3, memory_order_release);',
      'if (r1 != 0) while (espera[3].load(memory_order_acquire) != 0) {}',
      '// dentro',
      'r2 = detras[3].load(memory_order_acquire);',
      'if (r2 == 0) r3 = cas(cola, 3, 0, memory_order_acq_rel);',
      'if (r2 == 0 && r3 != 3) while ((r2 = detras[3].load(memory_order_acquire)) == 0) {}',
      'if (r2 != 0) espera[r2].store(0, memory_order_release);',
    ]);
  });

  it('el `mutex` sobre `futex`', () => {
    expect(escritas(mutexConFutex(2))).toEqual([
      'r1 = cas(val, 0, 1);',
      'if (r1 == 1) r1 = val.exchange(2);',
      'if (r1 != 0) futex_wait(val, 2);',
      'if (r1 != 0) r1 = val.exchange(2);',
      '// dentro',
      'r2 = val.fetch_sub(1);',
      'if (r2 != 1) val.store(0);',
      'if (r2 != 1) val.notify_one();',
    ]);
  });

  it('la variable de condición', () => {
    expect(escritas(esperarAviso(true))).toEqual([
      'm.lock();',
      'r1 = listo.load();',
      'if (r1 == 0) cv.wait(m);',
      'if (r1 == 0) m.lock();',
      'm.unlock();',
    ]);
    expect(escritas(esperarAviso(true), 2)).toEqual([
      'm.lock();',
      'listo.store(1);',
      'cv.notify_one();',
      'm.unlock();',
    ]);
    expect(escritas(esperarAviso(false), 2)).toEqual(['listo.store(1);', 'cv.notify_one();']);
  });

  it('los cerrojos cogidos en cruz, y el filósofo que empieza al revés', () => {
    expect(escritas(dosCerrojos(false), 2).slice(0, 2)).toEqual(['b.lock();', 'a.lock();']);
    expect(escritas(dosCerrojos(true), 2).slice(0, 2)).toEqual(['a.lock();', 'b.lock();']);
    const ultimos = (alReves: boolean): readonly string[] => escritas(filosofos(3, alReves), 3);
    expect(ultimos(false)).toEqual([
      'tenedor3.lock();',
      'tenedor1.lock();',
      '// dentro',
      'tenedor1.unlock();',
      'tenedor3.unlock();',
    ]);
    expect(ultimos(true).slice(0, 2)).toEqual(['tenedor1.lock();', 'tenedor3.lock();']);
    expect(escritas(filosofos(3, true), 2)).toEqual(escritas(filosofos(3, false), 2));
  });

  it('una valla y dormirse sin soltar nada', () => {
    expect(escribirOperacion({ tipo: 'valla' })).toBe('atomic_thread_fence(memory_order_seq_cst);');
    expect(escribirOperacion({ tipo: 'dormir', en: 'cv' })).toBe('cv.wait();');
  });
});

describe('las líneas escritas una vez para todos', () => {
  it.each([comprobar, giratorio(3), conTurno(3), mcs(4), mutexConFutex(3)])(
    '$nombre: con el número de cada hilo salen las suyas',
    (algoritmo) => {
      for (const [orden, lineas] of algoritmo.hilos.entries()) {
        const suyas = algoritmo.comun?.map((una) => una.replaceAll(/\byo\b/gu, String(orden + 1)));
        expect(suyas).toEqual(lineas.map((linea) => escribirLinea(linea)));
      }
    },
  );

  it('solo en los que todos hacen lo mismo', () => {
    expect(mcs(2).comun?.[2]).toBe('if (r1 != 0) espera[yo].store(1);');
    expect(peterson().comun).toBeUndefined();
    expect(filosofos(3, false).comun).toBeUndefined();
  });
});

describe('las cuentas con registros', () => {
  const registros = { r1: 3, r2: 5 };

  it('un registro que no se ha escrito vale 0', () => {
    expect(evaluar({}, 'r1')).toBe(0);
    expect(evaluar(registros, 'r2')).toBe(5);
    expect(evaluar(registros, 7)).toBe(7);
  });

  it('el mayor de unos registros, más uno', () => {
    expect(evaluar(registros, { mayorDe: ['r1', 'r2'], mas: 1 })).toBe(6);
    expect(evaluar(registros, { mayorDe: ['r1'], mas: 0 })).toBe(3);
  });

  it('una casilla elegida por un registro', () => {
    expect(resolver(registros, { lista: 'espera', en: 'r1' })).toBe('espera[3]');
    expect(resolver(registros, 'cola')).toBe('cola');
  });

  it.each([
    ['==', [false, true, false]],
    ['!=', [true, false, true]],
    ['<', [true, false, false]],
    ['>', [false, false, true]],
    ['>=', [false, true, true]],
  ] as const)('compara con %s', (es, esperado) => {
    expect([1, 2, 3].map((uno) => seCumple(uno, es, 2))).toEqual(esperado);
  });

  it('una línea sin guardas se ejecuta siempre; con varias, si se cumplen todas', () => {
    expect(cumple({})).toBe(true);
    const una = { registro: 'r1', es: '==', a: 3 } as const;
    const otra = { registro: 'r2', es: '==', a: 0 } as const;
    expect(cumple(registros, [una])).toBe(true);
    expect(cumple(registros, [una, otra])).toBe(false);
  });
});

describe('lo que usa un algoritmo', () => {
  it('sus variables, sus cerrojos y sus registros', () => {
    expect(lugaresDe(peterson())).toEqual(['quiere[1]', 'quiere[2]', 'turno']);
    expect(lugaresDe(mutexConFutex(2))).toEqual(['val']);
    expect(lugaresDe(esperarAviso(true))).toEqual(['listo']);
    expect(lugaresDe({ ...mutexConFutex(2), inicio: {} })).toEqual(['val']);
    expect(lugaresDe({ ...panaderia(2), inicio: {} })).toHaveLength(4);
    expect(lugaresDe(dosCerrojos(true))).toEqual([]);
    expect(cerrojosDe(dosCerrojos(false))).toEqual(['a', 'b']);
    expect(cerrojosDe(peterson())).toEqual([]);
    expect(registrosDe(mcs(3).hilos[0] ?? [])).toEqual(['r1', 'r2', 'r3']);
    expect(registrosDe(esperarAviso(true).hilos[0] ?? [])).toEqual(['r1']);
  });

  it('el orden de memoria, si la línea lo lleva', () => {
    expect(mcs(2).hilos[0]?.map(ordenDe).slice(0, 6)).toEqual([
      'relaxed',
      'acq_rel',
      'relaxed',
      'release',
      'acquire',
      null,
    ]);
  });

  it('si promete que entren de uno en uno', () => {
    expect(esDeUnoEnUno(peterson())).toBe(true);
    expect(esDeUnoEnUno(filosofos(4, true))).toBe(false);
    expect(esDeUnoEnUno(esperarAviso(true))).toBe(false);
  });
});
