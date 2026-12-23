import { describe, expect, it } from 'vitest';
import {
  SIN_HORA,
  buscarMensaje,
  cableDe,
  cablesDe,
  cablesEntre,
  cortar,
  duplicar,
  enviar,
  hayCable,
  redVacia,
  reparar,
  retirar,
  retrasar,
  sePierde,
} from './red.ts';
import type { CondicionesDeRed, Red } from './red.ts';

type Nodo = 'a' | 'b' | 'c';
const NODOS: readonly Nodo[] = ['a', 'b', 'c'];
const CON_RELOJ: CondicionesDeRed = { semilla: 7, viaje: { minimo: 4, maximo: 10 }, perdida: 0 };
const SIN_RELOJ: CondicionesDeRed = { semilla: 7, viaje: null, perdida: 0 };

const mandar = (
  red: Red<Nodo, string>,
  de: Nodo,
  a: Nodo,
  ahora: number,
  condiciones = CON_RELOJ,
): Red<Nodo, string> => enviar(red, { de, a, carga: `${de}${a}` }, ahora, condiciones).red;

const vacia = redVacia<Nodo, string>();

describe('enviar', () => {
  it('numera los mensajes de cada sentido por separado', () => {
    const red = mandar(mandar(mandar(vacia, 'a', 'b', 0), 'b', 'a', 1), 'a', 'b', 2);
    expect(red.mensajes.map(({ id }) => id).toSorted()).toEqual(['a-b-1', 'a-b-2', 'b-a-1']);
    expect(red.enviados).toEqual({ 'a-b': 2, 'b-a': 1 });
  });

  it('pone la hora de llegada dentro de lo que tarda un viaje', () => {
    let red = vacia;
    for (let vez = 0; vez < 200; vez += 1) red = mandar(red, 'a', 'b', 100);
    const viajes = red.mensajes.map(({ salida, llegada }) => llegada - salida);
    expect(Math.min(...viajes)).toBe(4);
    expect(Math.max(...viajes)).toBe(10);
    expect(red.mensajes.every(({ salida }) => salida === 100)).toBe(true);
  });

  it('sin reloj, el mensaje no tiene horas', () => {
    const [mensaje] = mandar(vacia, 'a', 'b', 5, SIN_RELOJ).mensajes;
    expect(mensaje).toEqual({
      id: 'a-b-1',
      de: 'a',
      a: 'b',
      salida: SIN_HORA,
      llegada: SIN_HORA,
      carga: 'ab',
    });
  });

  it('no deja salir nada por un cable cortado, en ninguno de los dos sentidos', () => {
    const { red } = cortar(vacia, ['a-b']);
    expect(enviar(red, { de: 'a', a: 'b', carga: '' }, 0, CON_RELOJ)).toEqual({ red, mensaje: null });
    expect(enviar(red, { de: 'b', a: 'a', carga: '' }, 0, CON_RELOJ)).toEqual({ red, mensaje: null });
    expect(enviar(red, { de: 'a', a: 'c', carga: '' }, 0, CON_RELOJ).mensaje?.id).toBe('a-c-1');
  });

  it('el retraso de un mensaje no depende de lo que se haya mandado por otros cables', () => {
    const solo = buscarMensaje(mandar(vacia, 'a', 'b', 0), 'a-b-1');
    const despues = buscarMensaje(mandar(mandar(vacia, 'c', 'b', 0), 'a', 'b', 0), 'a-b-1');
    expect(despues).toEqual(solo);
  });
});

describe('el orden de los mensajes', () => {
  it('es el de llegada', () => {
    let red = vacia;
    for (let vez = 0; vez < 30; vez += 1) red = mandar(red, vez % 2 === 0 ? 'a' : 'c', 'b', vez);
    const llegadas = red.mensajes.map(({ llegada }) => llegada);
    expect(llegadas).toEqual(llegadas.toSorted((uno, otro) => uno - otro));
  });

  it('sin horas, es el mismo se manden como se manden', () => {
    const uno = mandar(mandar(vacia, 'a', 'b', 0, SIN_RELOJ), 'c', 'b', 0, SIN_RELOJ);
    const otro = mandar(mandar(vacia, 'c', 'b', 0, SIN_RELOJ), 'a', 'b', 0, SIN_RELOJ);
    expect(uno).toEqual(otro);
  });
});

describe('lo que se le puede hacer a un mensaje', () => {
  const red = mandar(mandar(vacia, 'a', 'b', 0), 'a', 'c', 0);

  it('retirarlo deja los demás', () => {
    expect(retirar(red, 'a-b-1').mensajes.map(({ id }) => id)).toEqual(['a-c-1']);
  });

  it('retrasarlo cambia su llegada y su sitio en la cola', () => {
    const antes = buscarMensaje(red, 'a-b-1')?.llegada ?? 0;
    const tarde = retrasar(red, 'a-b-1', 50);
    expect(buscarMensaje(tarde, 'a-b-1')?.llegada).toBe(antes + 50);
    expect(tarde.mensajes.at(-1)?.id).toBe('a-b-1');
  });

  it('duplicarlo manda otra copia con su propio número', () => {
    const doble = duplicar(red, 'a-b-1', 3, CON_RELOJ);
    expect(doble.mensaje).toMatchObject({ id: 'a-b-2', de: 'a', a: 'b', salida: 3, carga: 'ab' });
    expect(doble.red.mensajes).toHaveLength(3);
    expect(duplicar(red, 'no-existe', 3, CON_RELOJ)).toEqual({ red, mensaje: null });
  });

  it('se pierden más o menos los que dice la probabilidad, y siempre los mismos', () => {
    const conPerdida = { ...CON_RELOJ, perdida: 0.3 };
    let larga = vacia;
    for (let vez = 0; vez < 1000; vez += 1) larga = mandar(larga, 'a', 'b', vez);
    const perdidos = larga.mensajes.filter((mensaje) => sePierde(conPerdida, mensaje));
    // Con 1000 mensajes la desviación típica es 14,5: aquí caben cuatro.
    expect(Math.abs(perdidos.length - 300)).toBeLessThan(58);
    expect(larga.mensajes.some((mensaje) => sePierde(CON_RELOJ, mensaje))).toBe(false);
    expect(larga.mensajes.every((mensaje) => sePierde({ ...CON_RELOJ, perdida: 1 }, mensaje))).toBe(true);
  });
});

describe('los cables', () => {
  it('son los mismos en los dos sentidos', () => {
    expect(cableDe('b', 'a')).toBe('a-b');
    expect(cablesDe(NODOS)).toEqual(['a-b', 'a-c', 'b-c']);
    expect(cablesEntre(NODOS, ['b'])).toEqual(['a-b', 'b-c']);
    expect(cablesEntre(NODOS, NODOS)).toEqual([]);
  });

  it('al cortarse pierden lo que llevaban, y al repararse no lo devuelven', () => {
    const red = mandar(mandar(mandar(vacia, 'a', 'b', 0), 'b', 'a', 0), 'a', 'c', 0);
    const corte = cortar(red, ['a-b']);
    expect(corte.perdidos.map(({ id }) => id).toSorted()).toEqual(['a-b-1', 'b-a-1']);
    expect(corte.red.mensajes.map(({ id }) => id)).toEqual(['a-c-1']);
    expect(hayCable(corte.red, 'b', 'a')).toBe(false);
    const arreglada = reparar(corte.red, ['a-b']);
    expect(hayCable(arreglada, 'b', 'a')).toBe(true);
    expect(arreglada.mensajes).toHaveLength(1);
  });

  it('cortar dos veces el mismo no cambia nada', () => {
    const { red } = cortar(vacia, ['b-c', 'a-b']);
    expect(red.cortados).toEqual(['a-b', 'b-c']);
    expect(cortar(red, ['a-b']).red).toEqual(red);
  });
});
