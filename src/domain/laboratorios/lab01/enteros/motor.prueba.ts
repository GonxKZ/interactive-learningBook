import { describe, expect, it } from 'vitest';
import { historiaPropia, partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeEnteros } from './mesa.ts';
import { motorDeEnteros, type ConfiguracionDeEnteros } from './motor.ts';

function ejecutarHastaElFinal(configuracion: ConfiguracionDeEnteros, limite = 80) {
  let estado = motorDeEnteros.iniciar(configuracion);
  let pasos = 0;
  let accion = motorDeEnteros.siguiente(estado);
  while (accion !== null && pasos < limite) {
    estado = motorDeEnteros.reducir(estado, accion).estado;
    pasos += 1;
    accion = motorDeEnteros.siguiente(estado);
  }
  return { estado, pasos };
}

describe('el motor de la mesa `enteros`', () => {
  it('suma bit a bit con acarreo y cruza la costura con signo en 127 + 1 (8 bits)', () => {
    const inicio = motorDeEnteros.iniciar({
      anchura: 8,
      operacion: 'add',
      a: 0x7fn,
      b: 1n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    });
    expect(inicio.fase).toBe('sumando-bits');
    expect(inicio.bitActual).toBe(0);

    const paso1 = motorDeEnteros.reducir(inicio, { tipo: 'paso' });
    expect(paso1.estado.bitActual).toBe(1);
    expect(paso1.estado.acarreoActual).toBe(1);
    expect(paso1.estado.sumaParcial).toBe(0n);
    expect(paso1.sucesos[0]?.tipo).toBe('sumar-bit');

    const { estado, pasos } = ejecutarHastaElFinal({
      anchura: 8,
      operacion: 'add',
      a: 0x7fn,
      b: 1n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    });
    expect(pasos).toBe(8);
    expect(estado.fase).toBe('terminado');
    expect(estado.resultado).toBe(0x80n);
    expect(estado.banderas).toEqual({ cf: 0, of: 1, sf: 1, zf: 0 });
    expect(estado.veredictoC.veredicto).toBe('definida');
    expect(estado.veredictoC.tipoResultado).toBe('int');
    expect(estado.veredictoC.valor).toBe(128n);
  });

  it('resta invirtiendo el sustraendo y sumando con acarreo inicial 1', () => {
    const config: ConfiguracionDeEnteros = {
      anchura: 8,
      operacion: 'sub',
      a: 3n,
      b: 5n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    };
    const inicio = motorDeEnteros.iniciar(config);
    expect(inicio.fase).toBe('preparado');

    const paso1 = motorDeEnteros.reducir(inicio, { tipo: 'paso' });
    expect(paso1.estado.fase).toBe('sumando-bits');
    expect(paso1.estado.acarreoActual).toBe(1);
    expect(paso1.sucesos[0]?.tipo).toBe('invertir-complemento');

    const { estado, pasos } = ejecutarHastaElFinal(config);
    expect(pasos).toBe(9);
    expect(estado.resultado).toBe(0xfen);
    expect(estado.banderas).toEqual({ cf: 1, of: 0, sf: 1, zf: 0 });
  });

  it('completar de un golpe deja el mismo estado que ir bit a bit', () => {
    const config: ConfiguracionDeEnteros = {
      anchura: 8,
      operacion: 'sub',
      a: 0x80n,
      b: 1n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    };
    const pasoAPaso = ejecutarHastaElFinal(config).estado;
    const deGolpe = motorDeEnteros.reducir(motorDeEnteros.iniciar(config), { tipo: 'completar' }).estado;
    expect(deGolpe).toEqual(pasoAPaso);
    expect(deGolpe.resultado).toBe(0x7fn);
    expect(deGolpe.banderas).toEqual({ cf: 0, of: 1, sf: 0, zf: 0 });
  });

  it('detecta comportamiento indefinido en C al desbordar `int` o negar `INT_MIN`', () => {
    const sumaInt = ejecutarHastaElFinal({
      anchura: 32,
      operacion: 'add',
      a: 0x7fff_ffffn,
      b: 1n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    }).estado;
    expect(sumaInt.resultado).toBe(0x8000_0000n);
    expect(sumaInt.banderas).toEqual({ cf: 0, of: 1, sf: 1, zf: 0 });
    expect(sumaInt.veredictoC.veredicto).toBe('indefinida');

    const negIntMin = ejecutarHastaElFinal({
      anchura: 32,
      operacion: 'neg',
      a: 0x8000_0000n,
      b: 0n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    }).estado;
    expect(negIntMin.resultado).toBe(0x8000_0000n);
    expect(negIntMin.banderas).toEqual({ cf: 1, of: 1, sf: 1, zf: 0 });
    expect(negIntMin.veredictoC.veredicto).toBe('indefinida');
  });

  it('ejecuta multiplicar, dividir con #DE, desplazar paso a paso, rotar, extender y truncar', () => {
    const mul = ejecutarHastaElFinal({
      anchura: 8,
      operacion: 'mul',
      a: 0xf0n,
      b: 2n,
      signoA: 'sin-signo',
      signoB: 'sin-signo',
    }).estado;
    expect(mul.resultado).toBe(0xe0n);
    expect(mul.alto).toBe(0x01n);
    expect(mul.banderas.cf).toBe(1);

    const divCero = ejecutarHastaElFinal({
      anchura: 8,
      operacion: 'div',
      a: 10n,
      b: 0n,
      signoA: 'sin-signo',
      signoB: 'sin-signo',
    }).estado;
    expect(divCero.excepcion).toBe(true);
    expect(divCero.resultado).toBeNull();

    const sar = ejecutarHastaElFinal({
      anchura: 8,
      operacion: 'sar',
      a: 0x80n,
      b: 2n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    });
    expect(sar.pasos).toBe(2);
    expect(sar.estado.resultado).toBe(0xe0n);
    expect(sar.estado.veredictoC.veredicto).toBe('implementacion');

    const rol = ejecutarHastaElFinal({
      anchura: 8,
      operacion: 'rol',
      a: 0x81n,
      b: 2n,
      signoA: 'sin-signo',
      signoB: 'sin-signo',
    });
    expect(rol.pasos).toBe(2);
    expect(rol.estado.resultado).toBe(0x06n);

    const movsx = ejecutarHastaElFinal({
      anchura: 8,
      hasta: 32,
      operacion: 'movsx',
      a: 0xfbn,
      b: 0n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    }).estado;
    expect(movsx.resultado).toBe(0xffff_fffbn);
    expect(movsx.anchuraResultado).toBe(32);

    const truncar = ejecutarHastaElFinal({
      anchura: 16,
      hasta: 8,
      operacion: 'truncar',
      a: 0x01fbn,
      b: 0n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    }).estado;
    expect(truncar.resultado).toBe(0xfbn);
    expect(truncar.anchuraResultado).toBe(8);
    expect(truncar.veredictoC.veredicto).toBe('implementacion');
  });

  it('permite alternar bits, escribir literales y cambiar signos y rechaza entradas fuera de rango sin romper el estado', () => {
    const inicio = motorDeEnteros.iniciar({
      anchura: 8,
      operacion: 'add',
      a: 0x7fn,
      b: 1n,
      signoA: 'con-signo',
      signoB: 'con-signo',
    });

    const alternado = motorDeEnteros.reducir(inicio, { tipo: 'alternar-bit', operando: 'a', posicion: 7 });
    expect(alternado.estado.a).toBe(0xffn);

    const fueraDeRango = motorDeEnteros.reducir(inicio, { tipo: 'alternar-bit', operando: 'a', posicion: 8 });
    expect(fueraDeRango.estado).toBe(inicio);
    expect(fueraDeRango.sucesos[0]?.tipo).toBe('accion-no-procede');

    const escrito = motorDeEnteros.reducir(inicio, { tipo: 'escribir', operando: 'b', texto: '-1' });
    expect(escrito.estado.b).toBe(0xffn);

    const invalido = motorDeEnteros.reducir(inicio, { tipo: 'escribir', operando: 'b', texto: 'abc' });
    expect(invalido.estado).toBe(inicio);
    expect(invalido.sucesos[0]?.tipo).toBe('accion-no-procede');

    const cambiado = motorDeEnteros.reducir(inicio, {
      tipo: 'cambiar-signo',
      operando: 'a',
      signo: 'sin-signo',
    });
    expect(cambiado.estado.signoA).toBe('sin-signo');
  });

  it('incluye todas las escenas mínimas exigidas y sus predicciones se contestan solas', () => {
    const ids = mesaDeEnteros.escenarios.map(({ id }) => id);
    expect(ids).toEqual([
      'uno-mas-que-el-maximo',
      'menos-uno-frente-a-cero',
      'restar-es-girar',
      'al-ensanchar',
      'multiplicar-sin-sitio',
      'menos-el-minimo',
      'libre',
    ]);

    for (const escenario of mesaDeEnteros.escenarios) {
      const respuesta = responderEscena(motorDeEnteros, escenario);
      if (escenario.prediccion !== undefined) {
        expect(respuesta?.clase).toBe('respondida');
      }
      const partida = partidaDe(motorDeEnteros, escenario);
      expect(motorDeEnteros.piezas(partida).length).toBeGreaterThan(0);
      const historia = historiaPropia(motorDeEnteros, escenario, 100);
      expect(historia?.terminada).toBe(true);
    }
  });

  it('cubre operaciones bit a bit, divisiones, desplazamientos, rotaciones, reinicio y piezas inexistentes', () => {
    const casos: readonly [ConfiguracionDeEnteros, bigint | null, string][] = [
      [
        { anchura: 8, operacion: 'not', a: 0x0fn, b: 0n, signoA: 'sin-signo', signoB: 'sin-signo' },
        0xf0n,
        'definida',
      ],
      [
        { anchura: 8, operacion: 'and', a: 0xf0n, b: 0x3cn, signoA: 'sin-signo', signoB: 'sin-signo' },
        0x30n,
        'definida',
      ],
      [
        { anchura: 8, operacion: 'or', a: 0x80n, b: 0x01n, signoA: 'sin-signo', signoB: 'sin-signo' },
        0x81n,
        'definida',
      ],
      [
        { anchura: 8, operacion: 'xor', a: 0xffn, b: 0xffn, signoA: 'sin-signo', signoB: 'sin-signo' },
        0n,
        'definida',
      ],
      [
        {
          anchura: 32,
          operacion: 'idiv',
          a: 0x8000_0000n,
          b: 0xffff_ffffn,
          signoA: 'con-signo',
          signoB: 'con-signo',
        },
        null,
        'indefinida',
      ],
      [
        { anchura: 32, operacion: 'idiv', a: 0xffff_fff9n, b: 2n, signoA: 'con-signo', signoB: 'con-signo' },
        0xffff_fffdn,
        'definida',
      ],
      [
        { anchura: 32, operacion: 'shl', a: 1n, b: 32n, signoA: 'sin-signo', signoB: 'sin-signo' },
        1n,
        'indefinida',
      ],
      [
        { anchura: 32, operacion: 'shl', a: 0xffff_ffffn, b: 1n, signoA: 'con-signo', signoB: 'con-signo' },
        0xffff_fffen,
        'indefinida',
      ],
      [
        { anchura: 32, operacion: 'shl', a: 1n, b: 31n, signoA: 'con-signo', signoB: 'con-signo' },
        0x8000_0000n,
        'indefinida',
      ],
      [
        { anchura: 32, operacion: 'shr', a: 8n, b: 2n, signoA: 'sin-signo', signoB: 'sin-signo' },
        2n,
        'definida',
      ],
      [
        { anchura: 8, operacion: 'ror', a: 0x03n, b: 2n, signoA: 'sin-signo', signoB: 'sin-signo' },
        0xc0n,
        'sin-operador',
      ],
      [
        {
          anchura: 16,
          hasta: 8,
          operacion: 'truncar',
          a: 0x0123n,
          b: 0n,
          signoA: 'sin-signo',
          signoB: 'sin-signo',
        },
        0x23n,
        'definida',
      ],
      [
        {
          anchura: 16,
          hasta: 8,
          operacion: 'truncar',
          a: 0x0023n,
          b: 0n,
          signoA: 'con-signo',
          signoB: 'con-signo',
        },
        0x23n,
        'definida',
      ],
    ];
    for (const [config, esperado, veredicto] of casos) {
      const { estado } = ejecutarHastaElFinal(config);
      expect(estado.resultado).toBe(esperado);
      expect(estado.veredictoC.veredicto).toBe(veredicto);
      for (const id of motorDeEnteros.piezas(estado)) {
        const pieza = motorDeEnteros.examinar(estado, id);
        expect(pieza).not.toBeNull();
        for (const parte of pieza?.partes ?? []) {
          expect(motorDeEnteros.examinar(estado, parte)).not.toBeNull();
        }
      }
      const otraVez = motorDeEnteros.reducir(estado, { tipo: 'paso' });
      expect(otraVez.sucesos[0]?.tipo).toBe('accion-no-procede');
      const completarOtraVez = motorDeEnteros.reducir(estado, { tipo: 'completar' });
      expect(completarOtraVez.sucesos[0]?.tipo).toBe('accion-no-procede');
      const reinicio = motorDeEnteros.reducir(estado, { tipo: 'reiniciar' });
      expect(reinicio.sucesos[0]?.tipo).toBe('reiniciado');
      expect(
        motorDeEnteros.narrar(reinicio.sucesos[0] ?? { tipo: 'reiniciado', operacion: 'add' }).texto,
      ).toContain('reinicia');
    }

    const estado64 = motorDeEnteros.iniciar({
      anchura: 64,
      operacion: 'add',
      a: 1n,
      b: 2n,
      signoA: 'sin-signo',
      signoB: 'sin-signo',
    });
    const noCabeEnsanchar = motorDeEnteros.reducir(estado64, {
      tipo: 'cambiar-operacion',
      operacion: 'movsx',
    });
    expect(noCabeEnsanchar.sucesos[0]?.tipo).toBe('accion-no-procede');
    const vacio = motorDeEnteros.reducir(estado64, { tipo: 'escribir', operando: 'a', texto: '   ' });
    expect(vacio.sucesos[0]?.tipo).toBe('accion-no-procede');
    expect(motorDeEnteros.describir({ tipo: 'escribir', operando: 'a', texto: '   ' }, estado64)).toContain(
      'vacío',
    );
    expect(motorDeEnteros.examinar(estado64, 'operando-a/bit-99')).toBeNull();
    expect(motorDeEnteros.examinar(estado64, 'resultado/bit-99')).toBeNull();
    expect(motorDeEnteros.examinar(estado64, 'no-existe')).toBeNull();
  });
});
