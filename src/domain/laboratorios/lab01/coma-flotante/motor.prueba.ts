import { describe, expect, it } from 'vitest';
import { historiaPropia, partidaDe } from '#dominio/laboratorios/nucleo/historias.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { FORMATOS_FLOTANTE, codificarDecimal, decimalExacto } from '../comun/flotante.ts';
import { mesaDeComaFlotante } from './mesa.ts';
import { motorDeComaFlotante, type ConfiguracionDeFlotante } from './motor.ts';

function correrHastaElFinal(config: ConfiguracionDeFlotante, limite = 30) {
  let estado = motorDeComaFlotante.iniciar(config);
  let pasos = 0;
  let accion = motorDeComaFlotante.siguiente(estado);
  while (accion !== null && pasos < limite) {
    estado = motorDeComaFlotante.reducir(estado, accion).estado;
    pasos += 1;
    accion = motorDeComaFlotante.siguiente(estado);
  }
  return { estado, pasos };
}

describe('el motor de la mesa `coma-flotante`', () => {
  it('suma 0,1 + 0,2 en binary64 por etapas y llega al patrón exacto 0x3FD3333333333334', () => {
    const f64 = FORMATOS_FLOTANTE.binary64;
    const config: ConfiguracionDeFlotante = {
      formato: 'binary64',
      modoOperacion: 'aritmetica',
      operacion: 'sumar',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: codificarDecimal(f64, '0.1', 'mas-cercano-par') ?? 0n,
      b: codificarDecimal(f64, '0.2', 'mas-cercano-par') ?? 0n,
      textoOriginalA: '0.1',
      textoOriginalB: '0.2',
    };
    const { estado, pasos } = correrHastaElFinal(config);
    expect(pasos).toBe(6);
    expect(estado.terminado).toBe(true);
    expect(estado.resultado).toBe(0x3fd3_3333_3333_3334n);

    const deGolpe = motorDeComaFlotante.reducir(motorDeComaFlotante.iniciar(config), {
      tipo: 'completar',
    }).estado;
    expect(deGolpe).toEqual(estado);
  });

  it('en secuencia, la suma ingenua pierde los unos junto a 16.777.216 y Kahan los recupera todos', () => {
    const f32 = FORMATOS_FLOTANTE.binary32;
    const grande = codificarDecimal(f32, '16777216', 'mas-cercano-par') ?? 0n;
    const uno = codificarDecimal(f32, '1', 'mas-cercano-par') ?? 0n;
    const sumandos = [grande, uno, uno, uno, uno, uno, uno, uno, uno];

    const ingenua = correrHastaElFinal({
      formato: 'binary32',
      modoOperacion: 'secuencia',
      operacion: 'sumar',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: grande,
      b: uno,
      algoritmo: 'ingenua',
      sumandos,
    }).estado;

    const kahan = correrHastaElFinal({
      formato: 'binary32',
      modoOperacion: 'secuencia',
      operacion: 'sumar',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: grande,
      b: uno,
      algoritmo: 'kahan',
      sumandos,
    }).estado;

    expect(decimalExacto(f32, ingenua.resultado ?? 0n)).toBe('16777216');
    expect(decimalExacto(f32, kahan.resultado ?? 0n)).toBe('16777224');
  });

  it('permite pulsar bits, escribir decimales, cambiar redondeo y formato y saltar a vecinos', () => {
    const inicio = motorDeComaFlotante.iniciar({
      formato: 'binary32',
      modoOperacion: 'aritmetica',
      operacion: 'sumar',
      redondeo: 'mas-cercano-par',
      subnormales: true,
      a: 0x3f80_0000n,
      b: 0x3f80_0000n,
    });

    const negativo = motorDeComaFlotante.reducir(inicio, {
      tipo: 'alternar-bit',
      operando: 'a',
      posicion: 31,
    });
    expect(negativo.estado.a).toBe(0xbf80_0000n);

    const fuera = motorDeComaFlotante.reducir(inicio, { tipo: 'alternar-bit', operando: 'a', posicion: 99 });
    expect(fuera.estado).toBe(inicio);
    expect(fuera.sucesos[0]?.tipo).toBe('accion-no-procede');

    const dec = motorDeComaFlotante.reducir(inicio, {
      tipo: 'escribir-decimal',
      operando: 'a',
      texto: '0,1',
    });
    expect(dec.estado.a).toBe(0x3dcc_cccdn);

    const malo = motorDeComaFlotante.reducir(inicio, {
      tipo: 'escribir-decimal',
      operando: 'a',
      texto: 'xyz',
    });
    expect(malo.estado).toBe(inicio);
    expect(malo.sucesos[0]?.tipo).toBe('accion-no-procede');

    const sig = motorDeComaFlotante.reducir(inicio, { tipo: 'vecino', operando: 'a', direccion: 1 });
    expect(sig.estado.a).toBe(0x3f80_0001n);

    const fmt = motorDeComaFlotante.reducir(inicio, { tipo: 'cambiar-formato', formato: 'ocho-bits' });
    expect(fmt.estado.formato).toBe('ocho-bits');

    const sinSub = motorDeComaFlotante.reducir(inicio, { tipo: 'alternar-subnormales' });
    expect(sinSub.estado.subnormales).toBe(false);
  });

  it('incluye las ocho escenas mínimas exigidas y sus predicciones se contestan solas', () => {
    const ids = mesaDeComaFlotante.escenarios.map(({ id }) => id);
    expect(ids).toEqual([
      'un-decimo',
      'el-hueco',
      'cerca-del-cero',
      'sin-resultado',
      'restar-casi-iguales',
      'sumar-en-otro-orden',
      'todos-los-de-ocho-bits',
      'libre',
    ]);

    for (const escenario of mesaDeComaFlotante.escenarios) {
      const respuesta = responderEscena(motorDeComaFlotante, escenario);
      if (escenario.prediccion !== undefined) {
        expect(respuesta?.clase).toBe('respondida');
      }
      const partida = partidaDe(motorDeComaFlotante, escenario);
      expect(motorDeComaFlotante.piezas(partida).length).toBeGreaterThan(0);
      const historia = historiaPropia(motorDeComaFlotante, escenario, 100);
      expect(historia?.terminada).toBe(true);
    }
  });
});
