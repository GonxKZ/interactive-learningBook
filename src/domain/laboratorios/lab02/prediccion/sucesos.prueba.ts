import { describe, expect, it } from 'vitest';
import {
  APOSTAR,
  RESOLVER,
  SALTO,
  configurar,
  decidir,
  programa,
  tras,
  varios,
} from './_pruebas/predictor.ts';
import { motorDePrediccion } from './motor.ts';
import type { AccionDePrediccion, EstadoDePrediccion, SucesoDePrediccion } from './tipos.ts';

const { reducir, siguiente } = motorDePrediccion;

const sucesosDe = (estado: EstadoDePrediccion, accion: AccionDePrediccion): readonly SucesoDePrediccion[] =>
  reducir(estado, accion).sucesos;
const piezasDe = (
  estado: EstadoDePrediccion,
  accion: AccionDePrediccion,
): readonly (readonly [string, readonly string[]])[] =>
  sucesosDe(estado, accion).map(({ tipo, piezas }) => [tipo, piezas]);

describe('cada suceso señala las piezas que ha cambiado, y ninguna más', () => {
  it('la apuesta y su resultado, con el contador que ha decidido', () => {
    const tira = configurar('SNS');
    expect(piezasDe(tras(tira), APOSTAR)).toEqual([['apuesta', ['apuesta', 'contador-0']]]);
    expect(piezasDe(tras(tira, APOSTAR), RESOLVER)).toEqual([
      ['resultado', ['salto-1', 'apuesta', 'contador-0', 'sitio-0', 'cuentas']],
    ]);
    expect(piezasDe(tras(tira, SALTO, SALTO), SALTO)).toEqual([
      ['apuesta', ['apuesta', 'contador-0']],
      ['resultado', ['salto-3', 'apuesta', 'contador-0', 'sitio-0', 'cuentas']],
      ['fin', ['cuentas']],
    ]);
  });

  it('una regla fija no consulta ningún contador', () => {
    const tira = configurar('SS', { tipo: 'se-toma' });
    expect(piezasDe(tras(tira), SALTO)).toEqual([
      ['apuesta', ['apuesta']],
      ['resultado', ['salto-1', 'apuesta', 'sitio-0', 'cuentas']],
    ]);
  });

  it('con gshare también cambia la historia', () => {
    const [, resultado] = piezasDe(tras(configurar('SNS', { tipo: 'gshare' })), SALTO);
    expect(resultado).toEqual([
      'resultado',
      ['salto-1', 'apuesta', 'contador-0', 'historia', 'sitio-0', 'cuentas'],
    ]);
  });

  it('una llamada cambia la pila, y la vuelta también los destinos', () => {
    const ida = configurar(programa('jal a', 'jal a', 'j fin', 'a:', 'ret', 'fin:'));
    expect(piezasDe(tras(ida), SALTO)).toEqual([['llamada', ['salto-1', 'pila']]]);
    expect(piezasDe(tras(ida, SALTO), SALTO)).toEqual([
      ['apuesta', ['apuesta']],
      ['resultado', ['salto-2', 'apuesta', 'pila', 'destinos', 'sitio-2', 'cuentas']],
    ]);
  });

  it('una llamada por registro cambia los destinos y también la pila', () => {
    const puntero = configurar(programa('li a0, 0x100c', 'jalr a0', 'nop', 'nop'));
    expect(piezasDe(tras(puntero), SALTO)).toEqual([
      ['apuesta', ['apuesta']],
      ['resultado', ['salto-1', 'apuesta', 'destinos', 'sitio-0', 'cuentas']],
      ['llamada', ['pila']],
      ['fin', ['cuentas']],
    ]);
  });

  it('TAGE señala la entrada que estrena y su tabla', () => {
    const tira = configurar('SN\nNS', { tipo: 'tage' });
    expect(piezasDe(tras(tira), SALTO).at(-1)).toEqual(['estrena', ['tabla-1/0', 'tabla-1']]);
  });

  it('cuando no hay sitio, TAGE solo señala las entradas a las que quita un punto', () => {
    let estado = tras(
      configurar(
        { tipo: 'escrita', filas: 'SNNSNNSN\nNNSSS', repeticiones: 20 },
        { tipo: 'tage', entradasPorTabla: 2, historias: [1, 3], bitsDeEtiqueta: 4 },
      ),
    );
    const vistas: number[] = [];
    while (siguiente(estado) !== null) {
      const paso = reducir(estado, SALTO);
      for (const suceso of paso.sucesos)
        if (suceso.tipo === 'sin-sitio') {
          expect(suceso.piezas.map((pieza) => pieza.replace(/\/\d+$/u, ''))).toEqual(
            suceso.tablas.map((tabla) => `tabla-${String(tabla)}`),
          );
          vistas.push(suceso.tablas.length);
        }
      estado = paso.estado;
    }
    // Ha pasado con las dos tablas y con una sola.
    expect(new Set(vistas)).toEqual(new Set([1, 2]));
  });

  it('varios saltos de golpe señalan todo lo que ha cambiado entre el primero y el último', () => {
    expect(piezasDe(tras(configurar('SNS')), varios(2))).toEqual([['lote', ['tira', 'sitio-0', 'cuentas']]]);
    expect(piezasDe(tras(configurar('SS\nNN', { tipo: 'gshare' })), varios(4))).toEqual([
      ['lote', ['tira', 'sitio-0', 'sitio-1', 'historia', 'cuentas']],
      ['fin', ['cuentas']],
    ]);
    const ida = configurar(programa('jal a', 'j fin', 'a:', 'ret', 'fin:'));
    expect(piezasDe(tras(ida, SALTO), varios(1))[0]).toEqual([
      'lote',
      ['tira', 'sitio-1', 'pila', 'destinos', 'cuentas'],
    ]);
    // Con una tabla grande solo se ven los contadores usados, y al usar uno nuevo cambia la tabla.
    const grande = configurar('SS', { contadores: 128 });
    expect(piezasDe(tras(grande), varios(1))[0]?.[1]).toContain('contadores');
  });

  it('lo que no hace nada no señala nada', () => {
    expect(piezasDe(tras(configurar('X')), SALTO)).toEqual([['con-errores', []]]);
    expect(piezasDe(tras(configurar('S'), SALTO), SALTO)).toEqual([['ya-termino', []]]);
    expect(piezasDe(tras(configurar('S')), decidir(true))).toEqual([['no-decides', []]]);
  });
});

describe('lo que cuenta un suceso además de sus piezas', () => {
  const perdidas = (pila: number): readonly (number | null)[] => {
    const hondo = configurar(programa('jal a', 'a:', 'jal b', 'b:', 'jal c', 'c:', 'nop'), { pila });
    return [[], [SALTO], [SALTO, SALTO]].flatMap((antes) =>
      sucesosDe(tras(hondo, ...antes), SALTO).flatMap((suceso) =>
        suceso.tipo === 'llamada' ? [suceso.perdida] : [],
      ),
    );
  };

  it('una llamada solo pierde una dirección si la pila estaba llena', () => {
    expect(perdidas(3)).toEqual([null, null, null]);
    expect(perdidas(2)).toEqual([null, null, 0x1004]);
    expect(perdidas(1)).toEqual([null, 0x1004, 0x1008]);
    expect(perdidas(0)).toEqual([null, null, null]);
  });

  it.each([
    ['un salto', 'jr t1'],
    ['una llamada', 'jalr ra, t1, 0'],
  ])('%s que cambia de destino en cada vuelta se falla siempre', (_, salto) => {
    // Se turnan dos destinos, que son los dos `nop` de detrás del salto.
    const turnos = programa(
      'li s0, 12',
      'li t1, 0x1018',
      'li t2, 0x101c',
      'bucle:',
      salto,
      'nop',
      'nop',
      'mv t3, t1',
      'mv t1, t2',
      'mv t2, t3',
      'addi s0, s0, -1',
      'bnez s0, bucle',
    );
    const fin = tras(configurar(turnos), varios(100));
    const indirecto = fin.sitios.findIndex(({ clase }) => clase !== 'condicional');
    expect(fin.cuentas[indirecto]).toMatchObject({ veces: 12, fallos: 12 });
  });

  it('el salto del lector va hacia atrás, y la regla de los bucles apuesta a que se toma', () => {
    const [apuesta] = sucesosDe(tras(configurar({ tipo: 'lector' }, { tipo: 'hacia-atras' })), APOSTAR);
    expect(apuesta).toMatchObject({ tipo: 'apuesta', apuesta: { tomado: true, destino: 0x1000 } });
  });
});
