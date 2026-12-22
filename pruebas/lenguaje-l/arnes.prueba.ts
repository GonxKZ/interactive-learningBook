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
import {
  NOMBRES_DE_PASES,
  PROGRAMAS_DE_EJEMPLO,
  motorDeFlujo,
  motorDeOptimizador,
  motorDeRegistros,
  motorDeSsa,
  motorDeX86,
} from '../../src/domain/lenguaje-l/intermedio/index.ts';
import type { Motor } from '../../src/domain/laboratorios/nucleo/motor.ts';

/** El arnés de los laboratorios sobre un motor de L, como si ya tuviera su mesa. */
const defectosDe = <Estado, Accion, Suceso>(
  motor: Motor<{ readonly fuente: string }, Estado, Accion, Suceso>,
  fuente: string,
): readonly unknown[] => defectosCon(motor, { fuente });

function defectosCon<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  configuracion: Configuracion,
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
        configuracion,
        horizonte: 2000,
        fotogramas: [0, 3],
      },
    ],
  });
}

const { CON_HUECOS, IMPORTA_EL_ORDEN, PHI_DE_SOBRA } = PROGRAMAS_DE_EJEMPLO;
/** Con un texto que tiene marcas y un `si` dentro de un `para`. */
const DISTANCIA = `${IMPORTA_EL_ORDEN}fn otra(b: Bool) { para i en 0..3 { si b { escribe("*[_"); } } }`;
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
    ['SSA de Cytron', defectosCon(motorDeSsa, { fuente: PHI_DE_SOBRA, funcion: 'reparte', forma: 'minima' })],
    ['SSA de Braun', defectosCon(motorDeSsa, { fuente: PHI_DE_SOBRA, funcion: 'reparte', metodo: 'braun' })],
    ['flujo de datos', defectosCon(motorDeFlujo, { fuente: DISTANCIA, analisis: 'constantes', enSsa: true })],
    ['optimizador', defectosCon(motorDeOptimizador, { fuente: IMPORTA_EL_ORDEN, pases: NOMBRES_DE_PASES })],
    [
      'registros',
      defectosCon(motorDeRegistros, {
        fuente: CON_HUECOS,
        funcion: 'elige',
        metodo: 'barrido',
        registros: 4,
      }),
    ],
    ['x86-64', defectosCon(motorDeX86, { fuente: DISTANCIA, funcion: 'distancia', pases: ['copias'] })],
  ])('%s', (_, defectos) => {
    expect(defectos).toEqual([]);
  });
});
