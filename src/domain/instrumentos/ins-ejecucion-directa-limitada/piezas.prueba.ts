import { describe, expect, it } from 'vitest';
import { dar, iniciar, pulsarTecla } from './maquina.ts';
import type { Configuracion, Estado } from './maquina.ts';
import { PRIMER_NIVEL, TODAS, examinar } from './piezas.ts';
import { contarHecho, describirPaso } from './textos.ts';

const TODO: Configuracion = {
  modos: true,
  puertas: true,
  reloj: true,
  turno: 'alternos',
  programaDeA: 'bucle',
};

function tras(cambio: Partial<Configuracion>, pasos: number): Estado {
  let estado = iniciar({ ...TODO, ...cambio });
  for (let paso = 0; paso < pasos; paso += 1) ({ estado } = dar(estado));
  return estado;
}

const valor = (estado: Estado, id: string): string | undefined => examinar(estado, id)?.valor;

/** Cada pieza en una línea: de quién cuelga, qué vale y con quién se relaciona. */
const resumir = (estado: Estado): readonly string[] =>
  TODAS.flatMap((id) => {
    const pieza = examinar(estado, id);
    if (pieza === null) return [];
    const lazos = pieza.relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`).join(', ');
    return [`${pieza.padre ?? '·'} > ${pieza.id}: ${pieza.valor}${lazos === '' ? '' : ` (${lazos})`}`];
  });

describe('el tablero', () => {
  it('recién encendido', () => {
    expect(resumir(tras({}, 0))).toEqual([
      '· > procesador: ejecuta el núcleo',
      '· > nucleo: el núcleo apunta por dónde se entra en él',
      '· > programa-a: esperando (espera procesador)',
      '· > programa-b: esperando (espera procesador)',
      'procesador > procesador/nivel: 0, el del núcleo (protege procesador/interrupciones)',
      'procesador > procesador/interrupciones: apagadas (controla procesador/reloj)',
      'procesador > procesador/reloj: sin poner',
      'nucleo > nucleo/puertas: fijas (protege nucleo/rutinas)',
      'nucleo > nucleo/turno: sin decidir',
      'nucleo > nucleo/rutinas: nadie ha entrado sin permiso',
      'programa-a > programa-a/codigo: va por `otra: jmp otra`',
      'programa-b > programa-b/codigo: va por `otra: incq cuenta`',
      'programa-a > registros-a: guardados en la memoria (describe programa-a/codigo)',
      'programa-b > registros-b: guardados en la memoria (describe programa-b/codigo)',
    ]);
  });

  it('con B corriendo', () => {
    expect(resumir(tras({}, 13))).toEqual([
      '· > procesador: ejecuta B',
      '· > nucleo: parado',
      '· > programa-a: esperando (espera procesador)',
      '· > programa-b: corriendo',
      'procesador > procesador/nivel: 3, el de los programas (protege procesador/interrupciones)',
      'procesador > procesador/interrupciones: encendidas (controla procesador/reloj)',
      'procesador > procesador/reloj: faltan 3 instrucciones',
      'nucleo > nucleo/puertas: fijas (protege nucleo/rutinas)',
      'nucleo > nucleo/turno: de B (controla programa-b)',
      'nucleo > nucleo/rutinas: nadie ha entrado sin permiso',
      'programa-a > programa-a/codigo: va por `otra: jmp otra`',
      'programa-b > programa-b/codigo: va por `jmp otra`',
      'programa-a > registros-a: guardados en la memoria (describe programa-a/codigo)',
      'procesador > registros-b: en el procesador (describe programa-b/codigo)',
    ]);
  });

  it('cada pieza cuelga de quien la tiene entre sus partes', () => {
    for (const pasos of [0, 5, 9, 10, 14]) {
      const estado = tras({}, pasos);
      for (const id of PRIMER_NIVEL)
        for (const parte of examinar(estado, id)?.partes ?? [])
          expect(examinar(estado, parte)?.padre).toBe(id);
    }
  });

  it('el reloj dice cuánto falta, si salta y si nadie lo oye', () => {
    expect([7, 8].map((pasos) => valor(tras({}, pasos), 'procesador/reloj'))).toEqual([
      'falta 1 instrucción',
      'a punto de saltar',
    ]);
    expect(valor(tras({ reloj: false }, 9), 'procesador/reloj')).toBe('no hay');
    expect(valor(tras({ modos: false, programaDeA: 'cli' }, 12), 'procesador/reloj')).toBe(
      'ha saltado y nadie lo oye',
    );
  });

  it('sin una de las piezas lo dice en su sitio', () => {
    const libre = tras({ puertas: false, programaDeA: 'leer' }, 5);
    expect(valor(libre, 'nucleo/puertas')).toBe('libres para los programas');
    expect(valor(libre, 'nucleo/rutinas')).toBe('A ha entrado en una');
    expect(examinar(libre, 'nucleo/puertas')?.explicacion).toContain('elige en qué línea');
    expect(examinar(tras({ modos: false }, 5), 'procesador/nivel')?.explicacion).toContain('mismo permiso');
    expect(examinar(tras({}, 5), 'procesador/nivel')?.explicacion).toContain('se niega');
    expect(examinar(tras({ turno: 'siempre-a' }, 5), 'nucleo/turno')?.explicacion).toContain('siempre');
    expect(examinar(tras({}, 5), 'nucleo/turno')?.explicacion).toContain('una vez a cada uno');
  });

  it('cuenta las instrucciones de cada programa y enseña su código', () => {
    const estado = tras({ programaDeA: 'cli', modos: false }, 7);
    expect(examinar(estado, 'programa-a')?.cifras?.[0]?.valor).toBe('3');
    expect(examinar(estado, 'programa-a/codigo')?.explicacion).toContain('`cli` y `otra: jmp otra`');
    expect(examinar(estado, 'programa-b/codigo')?.explicacion).toContain('`otra: incq cuenta` y `jmp otra`');
  });
});

describe('lo que se anuncia antes de cada paso', () => {
  it('dice a quién le toca y qué va a hacer', () => {
    const anuncios = (cambio: Partial<Configuracion>, pasos: readonly number[]): readonly string[] =>
      pasos.map((paso) => describirPaso(tras(cambio, paso)));
    expect(anuncios({}, [0, 1, 2, 3, 4, 8, 9])).toEqual([
      'El núcleo apunta por dónde se entra en él',
      'El núcleo pone en marcha el reloj',
      'El núcleo elige quién sigue',
      'El núcleo suelta el procesador',
      'A ejecuta `otra: jmp otra`',
      'Salta el reloj',
      'El núcleo guarda los registros del programa',
    ]);
    expect(anuncios({ programaDeA: 'cli' }, [4, 5])).toEqual([
      'A ejecuta `cli`',
      'El núcleo decide qué hace con A',
    ]);
    expect(anuncios({ puertas: false, programaDeA: 'leer' }, [4, 5, 6])).toEqual([
      'A ejecuta `call leer_sin_mirar`',
      'La rutina del núcleo hace su trabajo',
      'La rutina del núcleo termina',
    ]);
  });
});

it('nadie sube al nivel 0 si ya estaba en él', () => {
  for (const programaDeA of ['bucle', 'cli', 'leer', 'apagar'] as const) {
    let estado = iniciar({ ...TODO, modos: false, programaDeA });
    for (let paso = 0; paso < 30; paso += 1) {
      const siguiente = dar(estado);
      expect(contarHecho(siguiente.hecho)).not.toContain('sube al nivel 0');
      const tecla = pulsarTecla(siguiente.estado);
      expect(contarHecho(tecla.hecho)).not.toContain('sube al nivel 0');
      ({ estado } = siguiente);
    }
  }
});

it('la tecla que espera se ve en el bit y se anuncia en cuanto puede entrar', () => {
  const pulsada = pulsarTecla(tras({}, 3)).estado;
  expect(valor(pulsada, 'procesador/interrupciones')).toBe('apagadas, y una tecla espera');
  const suelta = dar(pulsada).estado;
  expect(valor(suelta, 'procesador/interrupciones')).toBe('encendidas');
  expect(describirPaso(suelta)).toBe('Entra la tecla que estaba esperando');
});

it('el núcleo se nombra a mitad de frase sin perder la mayúscula de A', () => {
  expect(valor(tras({ programaDeA: 'cli' }, 5), 'nucleo')).toBe('el núcleo decide qué hace con A');
});

it('un programa de una sola instrucción la nombra en singular', () => {
  expect(examinar(tras({}, 5), 'programa-a/codigo')?.explicacion).toBe(
    'Su única instrucción es `otra: jmp otra`.',
  );
});

describe('lo que se cuenta en los casos menos corrientes', () => {
  it.each([
    [{ tipo: 'pone-el-reloj', hay: false }, 'confiar en que los programas vuelvan'],
    [{ tipo: 'suelta', programa: 'b', nivel: 0, enLaRutina: false }, 'No hay otro nivel al que bajar'],
    [{ tipo: 'suelta', programa: 'a', nivel: 0, enLaRutina: true }, 'a mitad de la rutina'],
    [{ tipo: 'apunta-las-puertas', fijas: true, modos: false }, 'nada obliga a un programa'],
    [{ tipo: 'apunta-las-puertas', fijas: false, modos: true }, 'El núcleo apunta por dónde entran el reloj'],
    [{ tipo: 'apaga-las-interrupciones' }, 'el procesador obedece'],
    [{ tipo: 'se-niega', intento: 'leer' }, 'saltar a `leer_sin_mirar`, una rutina del núcleo, y'],
    [{ tipo: 'se-niega', intento: 'apagar' }, 'saltar a `apagar_interrupciones`, una rutina del núcleo, y'],
    [{ tipo: 'se-cuela', intento: 'leer', desde: 3 }, 'El procesador sube al nivel 0'],
    [{ tipo: 'se-cuela', intento: 'leer', desde: 0 }, 'No hay otro nivel al que subir'],
    [{ tipo: 'lee-sin-mirar' }, 'A se las ha saltado'],
    [{ tipo: 'nadie-oye-la-tecla', manda: 'a' }, 'nadie la oye, porque A corre'],
    [
      { tipo: 'llega-la-tecla', programa: 'a', desde: 0, esperaba: false, enLaRutina: true },
      'deja la rutina a medias y entra en el núcleo por la puerta del teclado. Se ha entrado',
    ],
    [
      { tipo: 'llega-la-tecla', programa: 'b', desde: 3, esperaba: true, enLaRutina: false },
      'Entra la tecla que estaba esperando. El procesador deja el programa B, sube al nivel 0 y',
    ],
  ] as const)('%o', (hecho, trozo) => {
    expect(contarHecho(hecho)).toContain(trozo);
  });
});
