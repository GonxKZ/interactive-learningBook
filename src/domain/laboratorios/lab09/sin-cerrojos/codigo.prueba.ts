import { describe, expect, it } from 'vitest';
import { codigoDelPaso, escribirOperacion, llamada } from './codigo.ts';
import type { Configuracion, Operacion } from './tipos.ts';

const SACAR: Operacion = { tipo: 'sacar' };
const LEER: Operacion = { tipo: 'leer' };
const METER: Operacion = { tipo: 'meter', valor: 4 };
const PUBLICAR: Operacion = { tipo: 'publicar', valor: 2 };

const con = (
  estructura: Configuracion['estructura'],
  recuperacion: Configuracion['recuperacion'],
  sinMirar = false,
): Configuracion => ({
  estructura,
  recuperacion,
  hilos: [],
  inicial: [],
  turnos: [],
  ...(sinMirar ? { sinMirar: true } : {}),
});

const listado = (configuracion: Configuracion, operacion: Operacion): readonly string[] =>
  escribirOperacion(configuracion, operacion).flatMap(({ codigo }) => codigo);

it('cada operación se llama con lo que mete', () => {
  expect([METER, SACAR, LEER, PUBLICAR].map(llamada)).toEqual([
    'meter(4)',
    'sacar()',
    'leer()',
    'publicar(2)',
  ]);
});

describe('la pila', () => {
  it('se mete preparando el nodo aparte y cambiando la cabeza de una vez', () => {
    expect(listado(con('pila', 'nunca'), METER)).toEqual([
      'nuevo = new nodo{4};',
      'viejo = cabeza.load();',
      'nuevo->sig = viejo;',
      'while (!cas(cabeza, viejo, nuevo))',
      '  nuevo->sig = viejo;',
    ]);
    expect(listado(con('pila', 'nunca', true), METER).at(-1)).toBe('cabeza.store(nuevo);');
  });

  it('se saca de la misma manera, y lo que cambia es qué se hace con el nodo', () => {
    expect(listado(con('pila', 'inmediata'), SACAR)).toEqual([
      'viejo = cabeza.load();',
      'if (!viejo) return vacia;',
      'sig = viejo->sig.load();',
      'if (!cas(cabeza, viejo, sig)) goto otra;',
      'v = viejo->valor;',
      'delete viejo;',
      'return v;',
    ]);
    expect(listado(con('pila', 'nunca'), SACAR).at(-2)).toBe('/* viejo se queda sin liberar */');
  });

  it('con contador, cada puntero lleva un número al lado', () => {
    expect(listado(con('pila', 'contador'), METER)).toEqual([
      'nuevo = new nodo{4};',
      'viejo = cabeza.load();',
      'nuevo->sig = viejo.p;',
      'while (!cas(cabeza, viejo, {nuevo, viejo.n + 1}))',
      '  nuevo->sig = viejo.p;',
    ]);
    expect(listado(con('pila', 'contador'), SACAR)).toEqual([
      'viejo = cabeza.load();',
      'if (!viejo.p) return vacia;',
      'sig = viejo.p->sig.load();',
      'if (!cas(cabeza, viejo, {sig.p, viejo.n + 1})) goto otra;',
      'v = viejo.p->valor;',
      'cajon.push(viejo.p);',
      'return v;',
    ]);
  });

  it('con punteros de peligro se anota, se comprueba y al acabar se borra', () => {
    expect(listado(con('pila', 'peligro'), SACAR)).toEqual([
      'viejo = cabeza.load();',
      'if (!viejo) { peligro[yo] = nullptr; return vacia; }',
      'peligro[yo] = viejo;',
      'if (cabeza.load() != viejo) goto otra;',
      'sig = viejo->sig.load();',
      'if (!cas(cabeza, viejo, sig)) goto otra;',
      'v = viejo->valor;',
      'peligro[yo] = nullptr;',
      'retirar(viejo);',
      'return v;',
    ]);
  });

  it('con épocas y con RCU se sale siempre, haya algo o no', () => {
    expect(listado(con('pila', 'epocas'), SACAR)).toEqual([
      'entrar(epoca.load());',
      'viejo = cabeza.load();',
      'if (!viejo) goto fuera;',
      'sig = viejo->sig.load();',
      'if (!cas(cabeza, viejo, sig)) goto otra;',
      'v = viejo->valor;',
      'retirar(viejo, epoca.load());',
      'salir();',
      'return v;',
    ]);
    const conRcu = listado(con('pila', 'rcu'), SACAR);
    expect([conRcu[0], ...conRcu.slice(-3)]).toEqual([
      'rcu_read_lock();',
      'call_rcu(viejo);',
      'rcu_read_unlock();',
      'return v;',
    ]);
  });
});

describe('la cola', () => {
  it('se mete enlazando el nodo y moviendo después el final', () => {
    expect(listado(con('cola', 'nunca'), METER)).toEqual([
      'nuevo = new nodo{4};',
      'ultimo = final.load();',
      'sig = ultimo->sig.load();',
      'if (final.load() != ultimo) goto otra;',
      'if (sig) { cas(final, ultimo, sig); goto otra; }',
      'if (!cas(ultimo->sig, sig, nuevo)) goto otra;',
      'cas(final, ultimo, nuevo);',
    ]);
  });

  it('se saca leyendo el valor antes de mover la cabeza', () => {
    expect(listado(con('cola', 'contador'), SACAR)).toEqual([
      'viejo = cabeza.load();',
      'ultimo = final.load();',
      'sig = viejo.p->sig.load();',
      'if (cabeza.load() != viejo) goto otra;',
      'if (!sig.p) return vacia;',
      'if (viejo.p == ultimo.p) { cas(final, ultimo, {sig.p, ultimo.n + 1}); goto otra; }',
      'v = sig.p->valor;',
      'if (!cas(cabeza, viejo, {sig.p, viejo.n + 1})) goto otra;',
      'cajon.push(viejo.p);',
      'return v;',
    ]);
  });

  it('con punteros de peligro hacen falta dos para sacar y uno para meter', () => {
    expect(listado(con('cola', 'peligro'), SACAR)).toEqual([
      'viejo = cabeza.load();',
      'peligro[yo] = viejo;',
      'if (cabeza.load() != viejo) goto otra;',
      'ultimo = final.load();',
      'sig = viejo->sig.load();',
      'peligro2[yo] = sig;',
      'if (cabeza.load() != viejo) goto otra;',
      'if (!sig) { peligro[yo] = peligro2[yo] = nullptr; return vacia; }',
      'if (viejo == ultimo) { cas(final, ultimo, sig); goto otra; }',
      'v = sig->valor;',
      'if (!cas(cabeza, viejo, sig)) goto otra;',
      'peligro[yo] = peligro2[yo] = nullptr;',
      'retirar(viejo);',
      'return v;',
    ]);
    expect(listado(con('cola', 'peligro'), METER)).toEqual([
      'nuevo = new nodo{4};',
      'ultimo = final.load();',
      'peligro[yo] = ultimo;',
      'if (final.load() != ultimo) goto otra;',
      'sig = ultimo->sig.load();',
      'if (sig) { cas(final, ultimo, sig); goto otra; }',
      'if (!cas(ultimo->sig, sig, nuevo)) goto otra;',
      'cas(final, ultimo, nuevo);',
      'peligro[yo] = nullptr;',
    ]);
  });

  it('con contador, enlazar y mover el final suman uno cada uno a lo suyo', () => {
    expect(listado(con('cola', 'contador'), METER).slice(-3)).toEqual([
      'if (sig.p) { cas(final, ultimo, {sig.p, ultimo.n + 1}); goto otra; }',
      'if (!cas(ultimo.p->sig, sig, {nuevo, sig.n + 1})) goto otra;',
      'cas(final, ultimo, {nuevo, ultimo.n + 1});',
    ]);
  });

  it('con épocas, la salida de meter no devuelve nada', () => {
    expect(listado(con('cola', 'epocas'), METER).at(-1)).toBe('salir();');
    expect(listado(con('cola', 'epocas'), SACAR)).toContain('if (!sig) goto fuera;');
  });
});

describe('el puntero publicado', () => {
  it('se cambia entero, sin comparar', () => {
    expect(listado(con('publicado', 'rcu'), PUBLICAR)).toEqual([
      'nuevo = new nodo{2};',
      'viejo = actual.exchange(nuevo);',
      'call_rcu(viejo);',
    ]);
    expect(listado(con('publicado', 'peligro'), PUBLICAR).at(-1)).toBe('retirar(viejo);');
    expect(listado(con('publicado', 'peligro'), PUBLICAR)).toHaveLength(3);
  });

  it('se lee sin escribir nada, salvo que haya que anotarlo', () => {
    expect(listado(con('publicado', 'inmediata'), LEER)).toEqual([
      'viejo = actual.load();',
      'v = viejo->valor;',
      'return v;',
    ]);
    expect(listado(con('publicado', 'rcu'), LEER)).toEqual([
      'rcu_read_lock();',
      'viejo = actual.load();',
      'v = viejo->valor;',
      'rcu_read_unlock();',
      'return v;',
    ]);
    expect(listado(con('publicado', 'peligro'), LEER)).toEqual([
      'viejo = actual.load();',
      'peligro[yo] = viejo;',
      'if (actual.load() != viejo) goto otra;',
      'v = viejo->valor;',
      'peligro[yo] = nullptr;',
      'return v;',
    ]);
  });
});

it('un paso de varios renglones cabe en uno', () => {
  expect(codigoDelPaso(con('pila', 'nunca'), METER, 'cambiar')).toBe(
    'while (!cas(cabeza, viejo, nuevo)) nuevo->sig = viejo;',
  );
});
