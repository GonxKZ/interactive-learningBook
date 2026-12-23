import { describe, expect, it } from 'vitest';
import { BIBLIOTECA } from '#dominio/circuitos/biblioteca.ts';
import { bitDe, comoEsta } from '#dominio/circuitos/conduccion.ts';
import { GND, VDD } from '#dominio/circuitos/red.ts';
import { redDe } from '#dominio/instrumentos/ins-mesa-de-puertas/circuito.ts';
import { mesaDePuertas } from '#dominio/instrumentos/ins-mesa-de-puertas/instrumento.ts';
import { salidasPorLlegar } from '#dominio/instrumentos/ins-mesa-de-puertas/piezas.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import { corrientes, llegadas, luce } from './corriente.ts';
import { mirar } from './mirada.ts';

const { motor, escenarios } = mesaDePuertas;
const hacer = (estado: Estado, accion: Accion): Estado => motor.reducir(estado, accion).estado;

/** Todos los estados por los que pasa una escena, del primero al último. */
function pasosDe(escena: string, cual: 0 | 1 = 0): readonly Estado[] {
  const una = escenarios.find(({ id }) => id === escena);
  const suya = una === undefined ? null : cual === 0 ? una : escenaComparada(una);
  if (suya === null) throw new Error(`No hay escena «${escena}»`);
  let estado = (suya.preparacion ?? []).reduce(hacer, motor.iniciar(suya.configuracion));
  const pasos = [estado];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    estado = hacer(estado, accion);
    pasos.push(estado);
  }
  return pasos;
}

const todas = escenarios.flatMap((escena) => [
  [escena.id, pasosDe(escena.id)] as const,
  ...(escena.comparar === undefined ? [] : [[`${escena.id} (la otra)`, pasosDe(escena.id, 1)] as const]),
]);

describe.each(todas)('en cada paso de %s', (_, pasos) => {
  it('solo pasa corriente por lo que conduce y une dos hilos que ya tienen su tensión', () => {
    for (const { lecturas, averias, ...circuito } of pasos) {
      const red = redDe(circuito);
      const pasa = corrientes(red, lecturas, averias);
      const porHilo = new Map<string, number>();
      for (const pieza of red.interruptores)
        if (pasa.has(pieza.id)) expect(comoEsta(pieza, lecturas, averias)).toBe('conduce');
      for (const pieza of [...red.interruptores, ...red.resistencias]) {
        const cuanta = pasa.get(pieza.id) ?? 0;
        if (cuanta === 0) continue;
        const [desde, hacia] = cuanta > 0 ? [pieza.arriba, pieza.abajo] : [pieza.abajo, pieza.arriba];
        const cuestaArriba = bitDe(lecturas[desde]) === 0 && bitDe(lecturas[hacia]) === 1;
        expect(cuestaArriba, `por ${pieza.id} la corriente va de un 0 a un 1`).toBe(false);
        porHilo.set(pieza.arriba, (porHilo.get(pieza.arriba) ?? 0) - cuanta);
        porHilo.set(pieza.abajo, (porHilo.get(pieza.abajo) ?? 0) + cuanta);
      }
      for (const [nodo, suma] of porHilo) if (nodo !== VDD && nodo !== GND) expect(suma).toBeCloseTo(0, 6);
    }
  });

  it('la bombilla luce si, y solo si, su salida está a 1', () => {
    for (const { lecturas, ...circuito } of pasos)
      for (const resistencia of redDe(circuito).resistencias)
        if (resistencia.id === 'bombilla')
          expect(luce(resistencia, lecturas)).toBe(bitDe(lecturas[resistencia.arriba]) === 1);
  });

  it('una caja quieta no tiene salidas por llegar', () => {
    for (const estado of pasos)
      if (estado.quieto)
        for (const { ruta } of redDe(estado).cajas) expect(salidasPorLlegar(estado, ruta)).toEqual([]);
  });
});

it('con los interruptores ya movidos y las tensiones de antes, todavía no corre nada', () => {
  const pasos = pasosDe('tres-rellanos');
  const [antes, despues] = [pasos[21], pasos[22]];
  if (antes === undefined || despues === undefined) throw new Error('faltan pasos');
  expect(corrientes(redDe(antes), antes.lecturas, antes.averias).size).toBe(0);
  expect(corrientes(redDe(despues), despues.lecturas, despues.averias).get('bombilla')).toBeGreaterThan(0);
});

it('una NAND con dos unos que aún da 1 dice que lo da todavía', () => {
  const estado = [{ tipo: 'asienta' as const }, { tipo: 'fila' as const, numero: 3 }].reduce(
    hacer,
    motor.iniciar({
      tablero: BIBLIOTECA.xor.tablero,
      cajas: [],
      entradas: {},
      averias: {},
      guion: [],
      filas: [],
    }),
  );
  expect(salidasPorLlegar(estado, 'nand-1')).toEqual(['s']);
  expect(motor.examinar(estado, 'nand-1')?.valor).toBe('1 1 → todavía 1');
  expect(motor.examinar(hacer(estado, { tipo: 'paso' }), 'nand-1')?.valor).toBe('1 1 → 0');
});

describe('por dónde llega cada tensión', () => {
  const { tablero } = BIBLIOTECA.nand;
  const partida = motor.iniciar({
    tablero,
    cajas: [],
    entradas: { a: 1, b: 1 },
    averias: {},
    guion: [],
    filas: [],
  });
  const quieta = hacer(partida, { tipo: 'paso' });

  it('la salida baja por los dos nMOS, primero el de abajo', () => {
    const red = redDe(quieta);
    const suyas = llegadas(red, { antes: partida.lecturas, ahora: quieta.lecturas }, {});
    expect(suyas.get('n1/abajo')).toEqual({ saltos: 1, por: 'n2' });
    expect(suyas.get('s')).toEqual({ saltos: 2, por: 'n1' });
  });

  it('lo que está más lejos de la pila cambia después', () => {
    const { cambios } = mirar(quieta, partida);
    expect(cambios.get('n1/abajo')?.tramo[1]).toBeCloseTo(cambios.get('s')?.tramo[0] ?? -1);
  });
});
