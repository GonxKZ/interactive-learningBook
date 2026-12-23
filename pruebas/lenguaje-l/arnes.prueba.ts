import { describe, expect, it } from 'vitest';
import { revisarMesa } from '../../src/application/laboratorio/revision.ts';
import {
  PROGRAMAS,
  motorDeInterprete,
  motorDeLlvm,
  motorDeMaquina,
  motorDeNombres,
  motorDeTipos,
  motorDescensoRecursivo,
  motorLexico,
  motorPratt,
} from '../../src/domain/lenguaje-l/index.ts';
import type { Motor } from '../../src/domain/laboratorios/nucleo/motor.ts';

/** El arnés de los laboratorios sobre un motor de L, como si ya tuviera su mesa. */
function defectosDe<Estado, Accion, Suceso>(
  motor: Motor<{ readonly fuente: string }, Estado, Accion, Suceso>,
  fuente: string,
): readonly unknown[] {
  return revisarMesa({
    ficha: {
      id: motor.id,
      titulo: 'Una etapa de L',
      resumen: 'Lo que hace una etapa del compilador con un programa.',
      representa: ['El trabajo del analizador, suceso a suceso.'],
      omite: ['Las demás etapas del compilador. Cada una tiene su propio instrumento.'],
      fuentes: [{ recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.1' }],
    },
    motor,
    escenarios: [
      {
        id: 'libre',
        titulo: 'Un programa cualquiera',
        invitacion: 'Mira cómo avanza por el texto y qué deja apuntado.',
        configuracion: { fuente },
        horizonte: 2000,
        fotogramas: [0, 3],
      },
    ],
  });
}

const RARO = 'sea a = "*[`_\\n"; # nota\nsea ñ = 1_000.5e3 * [2] $ `;';
const FALLA = 'fn principal() { sea s = "*[`_"; escribe(s ++ "\\n"); escribe(texto(1 / 0)); }';

describe('los motores de L pasan el arnés de los laboratorios', () => {
  it.each([
    ['léxico', defectosDe(motorLexico, RARO)],
    ['descenso recursivo', defectosDe(motorDescensoRecursivo, `fn f(a: Ent) { a = a * 2; ${RARO} }`)],
    ['Pratt', defectosDe(motorPratt, 'a * -b.c ++ "*" == f(1, `)')],
    ['nombres', defectosDe(motorDeNombres, PROGRAMAS.CONTADOR)],
    ['tipos', defectosDe(motorDeTipos, 'sea a = 1 * 2.0; fn f() -> Texto { devuelve "*" ++ "`"; }')],
    ['intérprete', defectosDe(motorDeInterprete, PROGRAMAS.CONTADOR)],
    ['intérprete que falla', defectosDe(motorDeInterprete, FALLA)],
    ['máquina', defectosDe(motorDeMaquina, PROGRAMAS.CONTADOR)],
    ['máquina que falla', defectosDe(motorDeMaquina, FALLA)],
    ['LLVM', defectosDe(motorDeLlvm, `${PROGRAMAS.CONTADOR}fn otra(b: Bool) { si b { escribe("*[\`_"); } }`)],
  ])('%s', (_, defectos) => {
    expect(defectos).toEqual([]);
  });
});
