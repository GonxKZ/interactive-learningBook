import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Decisor, Programa } from './decisores.ts';
import { contrariaDe } from './decisores.ts';
import type { Estado } from './motor.ts';
import { motor } from './motor.ts';

const limite = (pasos: number): Decisor => ({ tipo: 'limite', pasos });
const SI: Decisor = { tipo: 'siempre-si' };
const NO: Decisor = { tipo: 'siempre-no' };
const REPETICION: Decisor = { tipo: 'repeticion' };
const DE_DIEZ = limite(10);

const tras = (vistos: number, decisor: Decisor, programa: Programa): Estado =>
  Array.from({ length: vistos }).reduce<Estado>(
    (estado) => motor.reducir(estado, { tipo: 'seguir' }).estado,
    motor.iniciar({ decisor, programa }),
  );
function pieza(estado: Estado, id: string): PiezaViva {
  const viva = motor.examinar(estado, id);
  if (viva === null) throw new Error(`no existe ${id}`);
  return viva;
}
const dice = (estado: Estado, id: string): string => pieza(estado, id).explicacion;
const hacia = (estado: Estado, id: string): readonly string[] =>
  pieza(estado, id).relaciones.map((una) => una.hacia);

describe('el programa', () => {
  it('su contraria le pregunta a este decisor, la de otro a este no y los demás a nadie', () => {
    const suya = tras(0, DE_DIEZ, contrariaDe(DE_DIEZ));
    expect(dice(suya, 'programa')).toBe(
      'Le pregunta a este mismo decisor qué hará ella, y hace lo contrario.',
    );
    expect(hacia(suya, 'programa')).toEqual(['decisor']);
    const deOtro = tras(0, SI, contrariaDe(DE_DIEZ));
    expect(dice(deOtro, 'programa')).toBe(
      'Es la contraria de otro decisor, el que espera 10 pasos. A este no le pregunta nada.',
    );
    expect(hacia(deOtro, 'programa')).toEqual([]);
    const cuenta = tras(0, DE_DIEZ, { tipo: 'cuenta', hasta: 3 });
    expect(dice(cuenta, 'programa')).toBe('No le pregunta nada al decisor. Hace lo suyo, lo miren o no.');
    expect(hacia(cuenta, 'programa')).toEqual([]);
  });

  /** Lo que se añade a cada línea cuando ya se ha ejecutado: por dónde no ha pasado y dónde se ha quedado. */
  const huellas = (vistos: number, decisor: Decisor, programa: Programa) => {
    const estado = tras(vistos, decisor, programa);
    return pieza(estado, 'programa').partes.map((id) =>
      dice(estado, id).includes('no ha pasado por aquí')
        ? 'saltada'
        : dice(estado, id).includes('se ha quedado')
          ? 'se queda'
          : '',
    );
  };

  it.each<readonly [string, Decisor, Programa, readonly string[]]>([
    ['la contraria que se para se salta el bucle', NO, contrariaDe(NO), ['', '', 'saltada', '']],
    ['la que no se para se queda en él', SI, contrariaDe(SI), ['', '', 'se queda', 'saltada']],
    [
      'la que espera se queda preguntando',
      REPETICION,
      contrariaDe(REPETICION),
      ['', 'se queda', 'saltada', 'saltada'],
    ],
    ['el que cuenta y acaba pasa por todas', DE_DIEZ, { tipo: 'cuenta', hasta: 3 }, ['', '', '', '']],
    ['el que da vueltas no llega al final', DE_DIEZ, { tipo: 'da-vueltas' }, ['', 'se queda', 'saltada']],
  ])('%s', (_, decisor, programa, esperadas) => {
    expect(huellas(2, decisor, programa)).toEqual(esperadas);
    // Antes de ejecutarlo no se adelanta nada.
    expect(huellas(1, decisor, programa)).toEqual(esperadas.map(() => ''));
  });

  it('solo existen sus líneas', () => {
    const estado = tras(0, DE_DIEZ, { tipo: 'da-vueltas' });
    const inventadas = [
      'programa/linea-4',
      'programa/linea-0',
      'programa/linea-1a',
      'el-programa/linea-1',
      'otra',
    ];
    expect(inventadas.map((id) => motor.examinar(estado, id))).toEqual(inventadas.map(() => null));
  });
});

describe('lo que contesta y lo que pasa', () => {
  const VUELTAS: Programa = { tipo: 'da-vueltas' };
  const SIN_FIN: Programa = { tipo: 'cuenta-sin-fin' };

  it('la respuesta, cuando se ha preguntado', () => {
    const [antes, despues] = [tras(0, DE_DIEZ, VUELTAS), tras(1, DE_DIEZ, VUELTAS)];
    expect([pieza(antes, 'respuesta').valor, dice(antes, 'respuesta')]).toEqual([
      'todavía nada',
      'No se le ha preguntado todavía.',
    ]);
    expect([pieza(despues, 'respuesta').valor, dice(despues, 'respuesta')]).toEqual([
      'no se para',
      'Lo ha dicho después de 10 pasos.',
    ]);
    expect(hacia(despues, 'respuesta')).toEqual(['decisor']);
  });

  it('también si no llega ninguna', () => {
    const callado = tras(3, REPETICION, SIN_FIN);
    expect([pieza(callado, 'respuesta').valor, dice(callado, 'respuesta')]).toEqual([
      'nada',
      'Sigue ejecutando la copia del programa, y no sabe si parará de hacerlo.',
    ]);
    expect(dice(callado, 'veredicto')).toBe(
      'Un decisor tiene que contestar siempre. Este se queda esperando algo que no llega.',
    );
  });

  it('la ejecución dice cómo ha acabado o por qué se sabe que no acabará', () => {
    const contar = (vistos: number, programa: Programa) => {
      const { valor, explicacion } = pieza(tras(vistos, DE_DIEZ, programa), 'ejecucion');
      return [valor, explicacion];
    };
    expect(contar(1, VUELTAS)).toEqual([
      'sin ejecutar',
      'Se ejecuta el programa y se cuentan sus pasos. Si pregunta al decisor, los de la respuesta también.',
    ]);
    expect(contar(2, { tipo: 'cuenta', hasta: 3 })).toEqual([
      'se para en 4 pasos',
      'Ha llegado a la última línea.',
    ]);
    expect(contar(2, VUELTAS)).toEqual([
      'no se para',
      'Ha vuelto a un estado por el que ya había pasado, así que hará siempre lo mismo.',
    ]);
    expect(contar(2, SIN_FIN)).toEqual([
      'no se para',
      'No se ha parado ni ha repetido ningún estado en todo el rato que se le ha mirado. Que no se parará se sabe leyendo su texto.',
    ]);
    expect(hacia(tras(2, DE_DIEZ, VUELTAS), 'ejecucion')).toEqual(['programa']);
  });
});

describe('la comparación', () => {
  it.each<readonly [Decisor, Programa, string]>([
    [
      SI,
      contrariaDe(SI),
      'El programa hace justo lo contrario de lo que conteste el decisor. Si hubiera dicho que no se para, se habría parado.',
    ],
    [
      NO,
      contrariaDe(NO),
      'El programa hace justo lo contrario de lo que conteste el decisor. Si hubiera dicho que se para, no se habría parado.',
    ],
    [DE_DIEZ, { tipo: 'cuenta', hasta: 3 }, 'Con este programa, sí. Tendría que acertar con todos.'],
    [
      DE_DIEZ,
      { tipo: 'cuenta', hasta: 10 },
      'Se cansó de esperar antes de tiempo. El programa solo tardaba.',
    ],
    [NO, { tipo: 'cuenta', hasta: 3 }, 'Contesta sin mirar el programa, y con alguno tenía que fallar.'],
    [SI, { tipo: 'da-vueltas' }, 'Contesta sin mirar el programa, y con alguno tenía que fallar.'],
  ])('%j con %j', (decisor, programa, texto) => {
    expect(dice(tras(3, decisor, programa), 'veredicto')).toBe(texto);
    expect(dice(tras(2, decisor, programa), 'veredicto')).toBe(
      'Se compara lo que ha dicho el decisor con lo que ha hecho el programa.',
    );
  });

  it('sale de las otras dos', () => {
    expect(hacia(tras(3, SI, contrariaDe(SI)), 'veredicto')).toEqual(['respuesta', 'ejecucion']);
  });
});
