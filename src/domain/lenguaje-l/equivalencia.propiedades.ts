/**
 * Pruebas diferenciales y de propiedades de todo el pipeline de L.
 *
 * Comprueba:
 * 1. Equivalencia exacta entre intérprete de árbol y máquina virtual de pila sobre programas bien
 *    tipados generados al azar (salida, error, línea, columna y presupuesto gastado).
 * 2. Emisión de LLVM IR bien formada y libre de `add nsw` para cada programa generado.
 * 3. Round-trip del impresor canónico: imprimir y volver a leer conserva AST y resultado.
 * 4. Equivalencia del anfitrión de partículas «P» en intérprete y VM.
 * 5. Totalidad frente a cualquier texto arbitrario: nunca lanza excepción de JavaScript ni cuelga.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { arbProgramaBienTipado, arbReglaParticula } from './_pruebas/generador.ts';
import { compilarABytecode } from './compilador-vm.ts';
import { emitirLlvm } from './emisor-llvm.ts';
import { imprimirPrograma } from './impresor.ts';
import { aplicarReglasInterprete, ejecutarInterprete } from './interprete.ts';
import { aplicarReglasVm, ejecutarVm } from './maquina-virtual.ts';
import { analizarPrograma } from './referencia.ts';
import { compararAstSinTramos } from './sintactico.ts';
import type { Particula } from './valores.ts';

describe('propiedades diferenciales y de totalidad de L', () => {
  test.prop([arbProgramaBienTipado], { numRuns: 200 })(
    'intérprete y máquina virtual coinciden en salida, error, sitio y presupuesto, y LLVM emite IR válido',
    (fuente) => {
      const analisis = analizarPrograma(fuente);
      expect(analisis.errores).toEqual([]);

      const resInt = ejecutarInterprete(analisis);
      const resVm = ejecutarVm(compilarABytecode(analisis));
      expect(resVm).toEqual(resInt);

      const { ir } = emitirLlvm(analisis);
      expect(ir).toContain('define void @l_principal()');
      expect(ir).not.toMatch(/\badd nsw\b/u);
    },
  );

  test.prop([arbProgramaBienTipado], { numRuns: 60 })(
    'imprimir y volver a analizar un programa bien tipado da el mismo árbol y la misma salida',
    (fuente) => {
      const a1 = analizarPrograma(fuente);
      expect(a1.errores).toEqual([]);
      const impreso = imprimirPrograma(a1.programa);
      const a2 = analizarPrograma(impreso);
      expect(a2.errores).toEqual([]);
      expect(compararAstSinTramos(a1.programa, a2.programa)).toBe(true);
      const r1 = ejecutarInterprete(a1);
      const r2 = ejecutarInterprete(a2);
      expect(r2.salida).toEqual(r1.salida);
      expect(r2.error?.clase ?? null).toBe(r1.error?.clase ?? null);
      expect(r2.presupuestoGastado).toBe(r1.presupuestoGastado);
    },
  );

  test.prop(
    [
      arbReglaParticula,
      fc.record({
        id: fc.bigInt({ min: 1n, max: 100n }),
        x: fc.double({ min: -50, max: 50, noNaN: true, noDefaultInfinity: true }),
        y: fc.double({ min: -5, max: 20, noNaN: true, noDefaultInfinity: true }),
        vx: fc.double({ min: -10, max: 10, noNaN: true, noDefaultInfinity: true }),
        vy: fc.double({ min: -10, max: 10, noNaN: true, noDefaultInfinity: true }),
        edad: fc.bigInt({ min: 0n, max: 100n }),
      }),
    ],
    { numRuns: 80 },
  )('las reglas de partículas producen exactamente lo mismo en intérprete y máquina virtual', (fuente, p) => {
    const analisis = analizarPrograma(fuente);
    expect(analisis.errores).toEqual([]);
    const particula: Particula = p;
    const rInt = aplicarReglasInterprete(analisis, [particula], 0.1, { radio: 1, lado: 100 });
    const rVm = aplicarReglasVm(compilarABytecode(analisis), [particula], 0.1, { radio: 1, lado: 100 });
    expect(rVm).toEqual(rInt);
  });

  test.prop([fc.string({ maxLength: 160 })], { numRuns: 200 })(
    'cualquier texto acaba en resultado o en errores sin lanzar excepciones de JavaScript',
    (fuente) => {
      const analisis = analizarPrograma(fuente);
      if (analisis.errores.length === 0) {
        const rInt = ejecutarInterprete(analisis, { presupuesto: 2000 });
        const rVm = ejecutarVm(compilarABytecode(analisis), { presupuesto: 2000 });
        expect(rVm).toEqual(rInt);
        emitirLlvm(analisis);
      }
    },
  );
});
