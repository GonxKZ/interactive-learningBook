import { describe, expect, test } from 'vitest';
import type { Configuracion, IdEscritura } from './disco.ts';
import { alternativas, iniciar, reducir, siguiente } from './historia.ts';
import type { Accion, Estado, Suceso } from './historia.ts';

const ORDENADO: Configuracion = {
  metodo: 'metadatos-ordenado',
  esperaAntesDeConfirmar: true,
  esperaAntesDeSuSitio: true,
  conSuma: false,
};
const SIN_DIARIO: Configuracion = { ...ORDENADO, metodo: 'sin-diario' };

const llega = (escritura: IdEscritura): Accion => ({ tipo: 'llega', escritura });
const CORTAR: Accion = { tipo: 'cortar' };
const ENCENDER: Accion = { tipo: 'encender' };

/** Aplica las acciones y devuelve el estado y lo que contó la última. */
function tras(
  configuracion: Configuracion,
  ...acciones: readonly Accion[]
): readonly [Estado, readonly Suceso[]] {
  let estado = iniciar(configuracion);
  let sucesos: readonly Suceso[] = [];
  for (const accion of acciones) ({ estado, sucesos } = reducir(estado, accion));
  return [estado, sucesos];
}

test('al empezar no ha llegado nada', () => {
  expect(iniciar(SIN_DIARIO)).toEqual({
    configuracion: SIN_DIARIO,
    llegadas: [],
    fase: { tipo: 'escribiendo' },
  });
});

describe('las escrituras', () => {
  test('se guardan en el orden en que se mandaron, lleguen como lleguen', () => {
    const [estado, sucesos] = tras(SIN_DIARIO, llega('datos'), llega('mapa'));
    expect(estado.llegadas).toEqual(['mapa', 'datos']);
    expect(sucesos).toEqual([{ tipo: 'llega', escritura: 'mapa', faltan: 1 }]);
  });

  test('de una tanda posterior tienen que esperar', () => {
    const [estado, sucesos] = tras(ORDENADO, llega('confirmacion'));
    expect(estado).toEqual(iniciar(ORDENADO));
    expect(sucesos).toEqual([{ tipo: 'tiene-que-esperar', escritura: 'confirmacion' }]);
  });

  test.each([
    ['repetidas', SIN_DIARIO, [llega('mapa'), llega('mapa')], 'ya-esta'],
    ['que no existen en ese método', SIN_DIARIO, [llega('lista')], 'no-la-hay'],
    ['sin corriente', SIN_DIARIO, [CORTAR, llega('mapa')], 'sin-luz'],
    ['después de encender', SIN_DIARIO, [CORTAR, ENCENDER, llega('mapa')], 'acabado'],
  ] as const)('%s no cambian nada', (_, configuracion, acciones, motivo) => {
    const [antes] = tras(configuracion, ...acciones.slice(0, -1));
    const [estado, sucesos] = tras(configuracion, ...acciones);
    expect(estado).toEqual(antes);
    expect(sucesos).toEqual([{ tipo: 'no-procede', motivo }]);
  });
});

describe('el corte', () => {
  test('dice cuántas habían llegado y cuántas se pierden', () => {
    const [estado, sucesos] = tras(ORDENADO, llega('datos'), CORTAR);
    expect(estado.fase).toEqual({ tipo: 'a-oscuras' });
    expect(sucesos).toEqual([{ tipo: 'corte', llegadas: 1, perdidas: 6 }]);
  });

  test('no se repite', () => {
    expect(tras(SIN_DIARIO, CORTAR, CORTAR)[1]).toEqual([{ tipo: 'no-procede', motivo: 'sin-luz' }]);
    expect(tras(SIN_DIARIO, CORTAR, ENCENDER, CORTAR)[1]).toEqual([
      { tipo: 'no-procede', motivo: 'acabado' },
    ]);
  });
});

describe('al encender', () => {
  test('se repasa el diario y se mira qué ha quedado', () => {
    const [estado, sucesos] = tras(SIN_DIARIO, llega('mapa'), llega('inodo'), CORTAR, ENCENDER);
    const dictamen = { nota: 'con-la-carta', queja: 'ninguna' };
    expect(estado.fase).toEqual({
      tipo: 'encendido',
      repaso: 'no-hay',
      disco: { mapa: 'nuevo', inodo: 'nuevo', datos: 'viejo' },
      dictamen,
    });
    expect(sucesos).toEqual([
      { tipo: 'repaso', repaso: 'no-hay', copiados: [] },
      { tipo: 'dictamen', dictamen },
    ]);
  });

  test('dice qué bloques se vuelven a escribir desde el diario', () => {
    const confirmado = ['datos', 'lista', 'copia-mapa', 'copia-inodo', 'confirmacion'] as const;
    const [, [repetido]] = tras(ORDENADO, ...confirmado.map(llega), CORTAR, ENCENDER);
    expect(repetido).toEqual({ tipo: 'repaso', repaso: 'repetido', copiados: ['mapa', 'inodo'] });
    const [, [descartado]] = tras(ORDENADO, ...confirmado.slice(0, 4).map(llega), CORTAR, ENCENDER);
    expect(descartado).toEqual({ tipo: 'repaso', repaso: 'sin-confirmar', copiados: [] });
  });

  test('hace falta que se haya ido la luz', () => {
    expect(tras(SIN_DIARIO, ENCENDER)[1]).toEqual([{ tipo: 'no-procede', motivo: 'con-luz' }]);
    expect(tras(SIN_DIARIO, CORTAR, ENCENDER, ENCENDER)[1]).toEqual([
      { tipo: 'no-procede', motivo: 'acabado' },
    ]);
  });
});

test('se puede empezar otra vez con otro método', () => {
  const [estado, sucesos] = tras(SIN_DIARIO, CORTAR, { tipo: 'empezar', configuracion: ORDENADO });
  expect(estado).toEqual(iniciar(ORDENADO));
  expect(sucesos).toEqual([{ tipo: 'empieza', configuracion: ORDENADO }]);
});

describe('lo que puede pasar ahora', () => {
  test('una escritura cualquiera de la tanda, o el corte', () => {
    expect(alternativas(iniciar(SIN_DIARIO))).toEqual([
      llega('mapa'),
      llega('inodo'),
      llega('datos'),
      CORTAR,
    ]);
    expect(siguiente(iniciar(SIN_DIARIO))).toEqual(llega('mapa'));
  });

  test('a oscuras, solo encender', () => {
    expect(alternativas(tras(SIN_DIARIO, CORTAR)[0])).toEqual([ENCENDER]);
  });

  test('nada, si ya se ha encendido o ha llegado todo', () => {
    const [encendido] = tras(SIN_DIARIO, CORTAR, ENCENDER);
    const [completo] = tras(SIN_DIARIO, llega('mapa'), llega('inodo'), llega('datos'));
    for (const estado of [encendido, completo]) {
      expect(alternativas(estado)).toEqual([]);
      expect(siguiente(estado)).toBeNull();
    }
  });
});
