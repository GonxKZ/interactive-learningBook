/**
 * Pruebas exhaustivas del contrato `Motor` para los siete motores paso a paso de L:
 * `motorLexico`, `motorSintactico`, `motorResolutor`, `motorTipos`, `motorInterprete`,
 * `motorMaquinaVirtual` y `motorEmisorLlvm`.
 */
import { describe, expect, it } from 'vitest';
import type { Motor } from '../laboratorios/nucleo/motor.ts';
import { motorTipos } from './comprobador.ts';
import { motorEmisorLlvm } from './emisor-llvm.ts';
import { motorInterprete } from './interprete.ts';
import { motorLexico } from './lexico.ts';
import { motorMaquinaVirtual } from './maquina-virtual.ts';
import { PROGRAMA_CONTADOR, PROGRAMA_DESBORDA, PROGRAMA_HOLA, PROGRAMA_REGLAS } from './referencia.ts';
import { motorResolutor } from './resolutor.ts';
import { motorSintactico } from './sintactico.ts';

function recorrerCompleto<C, E, A, S>(
  motor: Motor<C, E, A, S>,
  config: C,
  accionExtra: A,
  maxPasos = 1000,
): E {
  let estado = motor.iniciar(config);
  for (const inv of motor.invariantes) expect(inv.seCumple(estado), inv.nombre).toBe(true);
  for (const id of motor.piezas(estado)) {
    expect(motor.examinar(estado, id)).not.toBeNull();
  }
  expect(motor.examinar(estado, 'pieza-que-no-existe')).toBeNull();

  let pasos = 0;
  for (
    let accion = motor.siguiente(estado);
    accion !== null && pasos < maxPasos;
    accion = motor.siguiente(estado)
  ) {
    const trans = motor.reducir(estado, accion);
    estado = trans.estado;
    pasos += 1;
    expect(motor.momento?.(estado)).toBeGreaterThanOrEqual(0);
    for (const s of trans.sucesos) {
      expect(motor.narrar(s).texto.length).toBeGreaterThan(0);
    }
    for (const inv of motor.invariantes) expect(inv.seCumple(estado), inv.nombre).toBe(true);
    if (pasos <= 15) {
      for (const id of motor.piezas(estado)) {
        expect(motor.examinar(estado, id)).not.toBeNull();
      }
    }
  }

  for (const id of motor.piezas(estado)) {
    expect(motor.examinar(estado, id)).not.toBeNull();
  }
  expect(JSON.stringify(estado)).toBeTypeOf('string');

  // Un paso extra tras terminar devuelve el mismo estado y un suceso narrable.
  const trasFin = motor.reducir(estado, accionExtra);
  expect(trasFin.estado).toBe(estado);
  for (const s of trasFin.sucesos) {
    expect(motor.narrar(s).texto.length).toBeGreaterThan(0);
  }
  return estado;
}

describe('contrato completo de los siete motores de L', () => {
  it('motorLexico recorre programas válidos y con errores', () => {
    recorrerCompleto(motorLexico, { fuente: PROGRAMA_HOLA }, 'avanzar');
    recorrerCompleto(motorLexico, { fuente: 'sea x = @ + 1_;' }, 'avanzar');
  });

  it('motorSintactico recorre programas válidos y con errores de sintaxis', () => {
    recorrerCompleto(motorSintactico, { fuente: PROGRAMA_REGLAS }, 'avanzar');
    const conErr = recorrerCompleto(motorSintactico, { fuente: 'sea x = 1 < 2 < 3;' }, 'avanzar');
    expect(conErr.errores.length).toBeGreaterThan(0);
    expect(motorSintactico.examinar(conErr, 'marco-999')).toBeNull();
    expect(motorSintactico.examinar(conErr, 'error-999')).toBeNull();
  });

  it('motorResolutor recorre ámbitos, capturas y errores de nombres', () => {
    recorrerCompleto(motorResolutor, { fuente: PROGRAMA_CONTADOR }, 'avanzar');
    const conErr = recorrerCompleto(motorResolutor, { fuente: 'fn f() -> Ent { devuelve f(); }' }, 'avanzar');
    expect(conErr.errores.length).toBeGreaterThan(0);
    expect(motorResolutor.examinar(conErr, 'ambito-999')).toBeNull();
    expect(motorResolutor.examinar(conErr, 'error-999')).toBeNull();
  });

  it('motorTipos recorre juicios válidos y con errores de tipos', () => {
    recorrerCompleto(motorTipos, { fuente: PROGRAMA_HOLA }, 'avanzar');
    const conErr = recorrerCompleto(motorTipos, { fuente: 'sea x = 1 + 2.0;' }, 'avanzar');
    expect(conErr.errores.length).toBeGreaterThan(0);
    expect(motorTipos.examinar(conErr, 'error-999')).toBeNull();
  });

  it('motorInterprete recorre ejecuciones normales, con error de ejecución y con error estático', () => {
    const ok = recorrerCompleto(motorInterprete, { fuente: PROGRAMA_CONTADOR }, 'avanzar');
    expect(ok.salida).toEqual(['a: 3, b: 1']);
    expect(motorInterprete.examinar(ok, 'celda-999')).toBeNull();

    const conTipos = recorrerCompleto(
      motorInterprete,
      {
        fuente: `
          estructura E { x: Num }
          fn p() {}
          fn principal() {
            sea e = E { x: 1.5 };
            sea b = cierto;
            sea f = raiz;
            p();
            escribe(texto(e.x) ++ texto(b) ++ texto(f(4.0)));
          }
        `,
      },
      'avanzar',
    );
    expect(conTipos.salida).toEqual(['1.5cierto2']);

    const desb = recorrerCompleto(motorInterprete, { fuente: PROGRAMA_DESBORDA }, 'avanzar');
    expect(desb.error?.clase).toBe('desbordamiento');

    const estatico = recorrerCompleto(motorInterprete, { fuente: 'sea x = 1 + 2.0;' }, 'avanzar');
    expect(estatico.erroresAnalisis.length).toBeGreaterThan(0);
  });

  it('motorMaquinaVirtual recorre ejecuciones normales, con error de ejecución y con error estático', () => {
    const ok = recorrerCompleto(motorMaquinaVirtual, { fuente: PROGRAMA_CONTADOR }, 'avanzar');
    expect(ok.salida).toEqual(['a: 3, b: 1']);
    expect(ok.capturasCerradas).toBeGreaterThan(0);

    const conTipos = recorrerCompleto(
      motorMaquinaVirtual,
      {
        fuente: `
          estructura E { x: Num }
          fn principal() {
            sea e = E { x: 1.5 };
            sea b = cierto;
            sea f = raiz;
            escribe(texto(e.x) ++ texto(b) ++ texto(f(4.0)));
          }
        `,
      },
      'avanzar',
    );
    expect(conTipos.salida).toEqual(['1.5cierto2']);

    const desb = recorrerCompleto(motorMaquinaVirtual, { fuente: PROGRAMA_DESBORDA }, 'avanzar');
    expect(desb.error?.clase).toBe('desbordamiento');

    const estatico = recorrerCompleto(motorMaquinaVirtual, { fuente: 'sea x = 1 + 2.0;' }, 'avanzar');
    expect(estatico.erroresAnalisis.length).toBeGreaterThan(0);
  });

  it('motorEmisorLlvm recorre la bajada de programas válidos y con error estático', () => {
    const ok = recorrerCompleto(motorEmisorLlvm, { fuente: PROGRAMA_HOLA }, 'avanzar');
    expect(ok.ir).toContain('define void @l_principal()');

    const estatico = recorrerCompleto(motorEmisorLlvm, { fuente: 'sea x = 1 + 2.0;' }, 'avanzar');
    expect(estatico.erroresAnalisis.length).toBeGreaterThan(0);
  });
});
