import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../laboratorios/nucleo/historias.ts';
import { aplicarReglasInterprete, ejecutarInterprete, motorInterprete } from './interprete.ts';
import {
  PROGRAMA_CONTADOR,
  PROGRAMA_DESBORDA,
  PROGRAMA_HOLA,
  PROGRAMA_MUESTRA,
  PROGRAMA_PRESUPUESTO_AGOTADO,
  PROGRAMA_PRESUPUESTO_LIMITE,
  PROGRAMA_REGLAS,
  analizarPrograma,
} from './referencia.ts';
import { formatearNum, type Particula } from './valores.ts';

function correr(fuente: string) {
  const analisis = analizarPrograma(fuente);
  expect(analisis.errores).toEqual([]);
  return ejecutarInterprete(analisis);
}

describe('intérprete de árbol de L', () => {
  it('ejecuta hola.l con la salida exacta de la sección 13', () => {
    const res = correr(PROGRAMA_HOLA);
    expect(res.error).toBeNull();
    expect(res.salida).toEqual([
      'suma de cuadrados: 385',
      'raíz de 2: 1.4142135623730951',
      '7 / -2 = -3, 7 % -2 = 1',
      '0.1 + 0.2 = 0.30000000000000004',
      '1.0 / 0.0 = inf',
      'cierto',
    ]);
  });

  it('ejecuta contador.l con clausuras independientes y muestra.l con ámbito léxico', () => {
    const cont = correr(PROGRAMA_CONTADOR);
    expect(cont.error).toBeNull();
    expect(cont.salida).toEqual(['a: 3, b: 1']);

    const muestra = correr(PROGRAMA_MUESTRA);
    expect(muestra.error).toBeNull();
    expect(muestra.salida).toEqual(['global', 'global', 'bloque']);
  });

  it('aplica reglas.l sobre partículas «P» con redondeo binary32 exacto y protege ante errores', () => {
    const analisis = analizarPrograma(PROGRAMA_REGLAS);
    expect(analisis.errores).toEqual([]);
    const p0: Particula = { id: 7n, x: 10, y: 1.5, vx: 2, vy: -3, edad: 0n };

    const paso1 = aplicarReglasInterprete(analisis, [p0], 0.1, { radio: 1, lado: 100 });
    expect(paso1.errores).toEqual([]);
    expect(paso1.particulas[0]).toEqual({
      id: 7n,
      x: 10.199999809265137,
      y: 1.1019999980926514,
      vx: 2,
      vy: -3.9800000190734863,
      edad: 1n,
    });

    const paso2 = aplicarReglasInterprete(analisis, paso1.particulas, 0.1, { radio: 1, lado: 100 });
    expect(paso2.errores).toEqual([]);
    expect(paso2.particulas[0]?.y).toBe(1);
    expect(paso2.particulas[0]?.vy).toBe(4.464000225067139);
    expect(paso2.particulas[0]?.edad).toBe(2n);

    // Una regla que cambia `id` falla con `id-cambiado` y deja la partícula intacta
    const cambiaId = analizarPrograma(`
      regla gravedad(p: Particula, dt: Num) -> Particula {
        devuelve p con { vy: p.vy - 9.8 * dt };
      }
      regla rompe(p: Particula, dt: Num) -> Particula {
        devuelve p con { id: p.id + 1 };
      }
    `);
    expect(cambiaId.errores).toEqual([]);
    const rId = aplicarReglasInterprete(cambiaId, [p0], 0.1, { radio: 1, lado: 100 });
    expect(rId.errores).toHaveLength(1);
    expect(rId.errores[0]?.error.clase).toBe('id-cambiado');
    expect(rId.particulas[0]?.id).toBe(7n);
    expect(rId.particulas[0]?.vy).toBe(-3.9800000190734863);

    // Una regla que falla con error de ejecución también preserva la partícula anterior
    const fallaRegla = analizarPrograma(`
      regla explota(p: Particula, dt: Num) -> Particula {
        sea z = 1 / 0;
        devuelve p con { edad: z };
      }
    `);
    expect(fallaRegla.errores).toEqual([]);
    const rFalla = aplicarReglasInterprete(fallaRegla, [p0], 0.1);
    expect(rFalla.errores[0]?.error.clase).toBe('division-por-cero');
    expect(rFalla.particulas[0]?.x).toBe(10);

    // Error al inicializar una global `sea` y programa sin `principal`
    const fallaInit = analizarPrograma('sea x = 1 / 0; fn principal() {}');
    expect(ejecutarInterprete(fallaInit).error?.clase).toBe('division-por-cero');
    expect(aplicarReglasInterprete(fallaInit, [p0], 0.1).errores[0]?.regla).toBe('<inicio>');

    const sinPrincipal = analizarPrograma('sea x = 42;');
    expect(ejecutarInterprete(sinPrincipal)).toEqual({ salida: [], error: null, presupuestoGastado: 0 });
  });

  it('respeta el presupuesto exacto de 1 000 000 unidades y conserva la salida previa a un error', () => {
    const limite = correr(PROGRAMA_PRESUPUESTO_LIMITE);
    expect(limite.error).toBeNull();
    expect(limite.salida).toEqual(['998000']);
    expect(limite.presupuestoGastado).toBe(999_001);

    const agotado = correr(PROGRAMA_PRESUPUESTO_AGOTADO);
    expect(agotado.error).toMatchObject({
      clase: 'presupuesto-agotado',
      linea: 4,
      columna: 9,
    });
    expect(agotado.presupuestoGastado).toBe(1_000_000);

    const desb = correr(PROGRAMA_DESBORDA);
    expect(desb.salida).toEqual(['9223372036854775807']);
    expect(desb.error).toMatchObject({
      clase: 'desbordamiento',
      linea: 4,
      columna: 11,
    });
  });

  it('comprueba aritmética de borde en Ent y Num, cortocircuito, orden de evaluación y formato 7.1', () => {
    // MIN / -1 desborda, MIN % -1 da 0, 1 / 0 y 1 % 0 fallan, abs(MIN) desborda, -MIN desborda
    expect(correr('fn principal() { sea m = -9223372036854775807 - 1; sea x = m / -1; }').error?.clase).toBe(
      'desbordamiento',
    );
    expect(
      correr('fn principal() { sea m = -9223372036854775807 - 1; escribe(texto(m % -1)); }').salida,
    ).toEqual(['0']);
    expect(correr('fn principal() { sea x = 1 / 0; }').error?.clase).toBe('division-por-cero');
    expect(correr('fn principal() { sea x = 1 % 0; }').error?.clase).toBe('division-por-cero');
    expect(correr('fn principal() { sea m = -9223372036854775807 - 1; sea x = -m; }').error?.clase).toBe(
      'desbordamiento',
    );
    expect(correr('fn principal() { sea m = -9223372036854775807 - 1; sea x = abs(m); }').error?.clase).toBe(
      'desbordamiento',
    );

    // ent() de nan, inf y 2^63 falla; ent(-2^63) funciona
    expect(correr('fn principal() { sea x = ent(0.0 / 0.0); }').error?.clase).toBe('conversion-invalida');
    expect(correr('fn principal() { sea x = ent(1.0 / 0.0); }').error?.clase).toBe('conversion-invalida');
    expect(correr('fn principal() { sea x = ent(9223372036854775808.0); }').error?.clase).toBe(
      'conversion-invalida',
    );
    expect(correr('fn principal() { escribe(texto(ent(-9223372036854775808.0))); }').salida).toEqual([
      '-9223372036854775808',
    ]);

    // Cortocircuito: 1/0 nunca se evalúa
    expect(
      correr(
        'fn principal() { escribe(texto(falso y (1 / 0 == 0))); escribe(texto(cierto o (1 / 0 == 0))); }',
      ).salida,
    ).toEqual(['falso', 'cierto']);

    // Orden de evaluación en literales de estructura (en el orden escrito) y nativas de primer orden
    const orden = correr(`
      estructura Par { a: Ent, b: Ent }
      fn di(etiqueta: Texto, v: Ent) -> Ent {
        escribe(etiqueta);
        devuelve v;
      }
      fn aplica(f: fn(Num) -> Num, x: Num) -> Num { devuelve f(x); }
      fn principal() {
        sea p = Par { b: di("primero", 2), a: di("segundo", 1) };
        escribe(texto(p.a) ++ "," ++ texto(p.b));
        escribe(texto(aplica(raiz, 9.0)));
      }
    `);
    expect(orden.error).toBeNull();
    expect(orden.salida).toEqual(['primero', 'segundo', '1,2', '3']);

    // min/max con -0.0 y nan, suelo(-0.0)
    const numBordes = correr(`
      fn principal() {
        sea n0 = -0.0;
        sea nan = 0.0 / 0.0;
        escribe(texto(1.0 / min(n0, 0.0)));
        escribe(texto(1.0 / max(n0, 0.0)));
        escribe(texto(min(nan, 1.0)));
        escribe(texto(max(1.0, nan)));
        escribe(texto(1.0 / suelo(n0)));
        escribe(texto(nan == nan));
        escribe(texto(nan != nan));
      }
    `);
    expect(numBordes.salida).toEqual(['-inf', 'inf', 'nan', 'nan', '-inf', 'falso', 'cierto']);

    // Formato de Num §7.1
    expect(
      [
        1,
        0.1,
        100,
        1e21,
        1.5e-7,
        0.000001,
        1e-7,
        0.1 + 0.2,
        Number.POSITIVE_INFINITY,
        Number.NEGATIVE_INFINITY,
        Number.NaN,
        -0,
        5e-324,
        1.7976931348623157e308,
      ].map(formatearNum),
    ).toEqual([
      '1',
      '0.1',
      '100',
      '1e+21',
      '1.5e-7',
      '0.000001',
      '1e-7',
      '0.30000000000000004',
      'inf',
      '-inf',
      'nan',
      '0',
      '5e-324',
      '1.7976931348623157e+308',
    ]);
  });

  it('recorre la ejecución paso a paso con el contrato Motor', () => {
    const historia = historiaPropia(motorInterprete, {
      id: 'contador',
      titulo: 'Contador',
      invitacion: 'Observa las celdas compartidas.',
      configuracion: { fuente: PROGRAMA_CONTADOR },
      horizonte: 500,
      fotogramas: [0],
    });
    expect(historia.terminada).toBe(true);
    expect(historia.estado.salida).toEqual(['a: 3, b: 1']);
    expect(historia.estado.error).toBeNull();
    expect(JSON.stringify(historia.estado)).toBeTypeOf('string');
    for (const inv of motorInterprete.invariantes) expect(inv.seCumple(historia.estado)).toBe(true);
    for (const id of motorInterprete.piezas(historia.estado)) {
      expect(motorInterprete.examinar(historia.estado, id)).not.toBeNull();
    }
  });
});
