import { describe, expect, it } from 'vitest';
import { historiaPropia } from '../laboratorios/nucleo/historias.ts';
import { emitirLlvm, motorEmisorLlvm } from './emisor-llvm.ts';
import {
  PROGRAMA_CONTADOR,
  PROGRAMA_DESBORDA,
  PROGRAMA_HOLA,
  PROGRAMA_MUESTRA,
  PROGRAMA_PRESUPUESTO_AGOTADO,
  PROGRAMA_REGLAS,
  analizarPrograma,
} from './referencia.ts';

function emitir(fuente: string) {
  const analisis = analizarPrograma(fuente);
  expect(analisis.errores).toEqual([]);
  return emitirLlvm(analisis);
}

describe('emisor de LLVM IR de L', () => {
  it('emite intrínsecas con desbordamiento (nunca add nsw), presupuesto y alloca en el bloque de entrada', () => {
    const { ir } = emitir(PROGRAMA_HOLA);
    expect(ir).toContain('@llvm.sadd.with.overflow.i64');
    expect(ir).toContain('@llvm.smul.with.overflow.i64');
    expect(ir).toContain('@llvm.sqrt.f64');
    expect(ir).toContain('@l.presupuesto');
    expect(ir).toContain('@l_error');
    expect(ir).toContain('alloca i64');
    expect(ir).not.toMatch(/\badd nsw\b/u);
    expect(ir).not.toMatch(/\bsub nsw\b/u);
    expect(ir).not.toMatch(/\bmul nsw\b/u);
    expect(ir).not.toMatch(/\bfast\b/u);
  });

  it('baja clausuras con entorno en la arena, estructuras como %r.Nombre y reglas con %r.Particula', () => {
    const cont = emitir(PROGRAMA_CONTADOR);
    expect(cont.ir).toContain('%l.Clausura = type { ptr, ptr }');
    expect(cont.ir).toContain('@l_reserva');
    expect(cont.ir).toContain('insertvalue %l.Clausura');

    const reglas = emitir(PROGRAMA_REGLAS);
    expect(reglas.ir).toContain('%r.Particula = type { i64, double, double, double, double, i64 }');
    expect(reglas.ir).toContain('define i32 @l_num_reglas()');
    expect(reglas.ir).toContain('fsub double');
    expect(reglas.ir).toContain('fmul double');
    expect(reglas.ir).toContain('fcmp olt double');
  });

  it('baja y/o con saltos y phi, / y % con protección de cero y mínimo/-1, y todos los programas de referencia', () => {
    const logico = emitir(`
      fn principal() {
        sea a = (1 < 2) y (3 > 1) o falso;
        sea b = 7 / -2;
        sea c = 7 % -2;
        escribe(texto(a) ++ texto(b) ++ texto(c));
      }
    `);
    expect(logico.ir).toContain('phi i1');
    expect(logico.ir).toContain('sdiv i64');
    expect(logico.ir).toContain('srem i64');
    expect(logico.ir).toContain('-9223372036854775808');

    expect(emitir(PROGRAMA_MUESTRA).ir).toContain('define void @l_principal()');
    expect(emitir(PROGRAMA_DESBORDA).ir).toContain('call void @l_error(i32 1, i32 4, i32 11)');
    expect(emitir(PROGRAMA_PRESUPUESTO_AGOTADO).ir).toContain('call void @l_error(i32 4, i32 4, i32 9)');
  });

  it('recorre la bajada paso a paso con el contrato Motor', () => {
    const historia = historiaPropia(motorEmisorLlvm, {
      id: 'emisor-hola',
      titulo: 'Bajada de hola.l',
      invitacion: 'Observa qué fila de la tabla genera cada instrucción.',
      configuracion: { fuente: PROGRAMA_HOLA },
      horizonte: 500,
      fotogramas: [0],
    });
    expect(historia.terminada).toBe(true);
    expect(historia.estado.ir.length).toBeGreaterThan(100);
    expect(historia.estado.pasos.length).toBeGreaterThan(0);
    expect(JSON.stringify(historia.estado)).toBeTypeOf('string');
    for (const inv of motorEmisorLlvm.invariantes) expect(inv.seCumple(historia.estado)).toBe(true);
    for (const id of motorEmisorLlvm.piezas(historia.estado)) {
      expect(motorEmisorLlvm.examinar(historia.estado, id)).not.toBeNull();
    }
  });
});
