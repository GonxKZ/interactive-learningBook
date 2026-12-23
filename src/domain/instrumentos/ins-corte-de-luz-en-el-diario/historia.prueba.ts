import { describe, expect, test } from 'vitest';
import type { Configuracion, IdEscritura } from './disco.ts';
import { alternativas, discoDe, iniciar, reducir, siguiente } from './historia.ts';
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
const COPIAR: Accion = { tipo: 'copiar' };
const MIRAR: Accion = { tipo: 'mirar' };

const CONFIRMADO = ['datos', 'lista', 'copia-mapa', 'copia-inodo', 'confirmacion'] as const;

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
    ['durante el repaso', SIN_DIARIO, [CORTAR, ENCENDER, llega('mapa')], 'repasando'],
    ['con la nota ya abierta', SIN_DIARIO, [CORTAR, ENCENDER, MIRAR, llega('mapa')], 'acabado'],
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
    expect(estado.fase).toEqual({
      tipo: 'a-oscuras',
      disco: { mapa: 'viejo', inodo: 'viejo', datos: 'nuevo' },
    });
    expect(sucesos).toEqual([{ tipo: 'corte', llegadas: 1, perdidas: 6 }]);
  });

  test('no se repite sin haber encendido, ni con la nota abierta', () => {
    expect(tras(SIN_DIARIO, CORTAR, CORTAR)[1]).toEqual([{ tipo: 'no-procede', motivo: 'sin-luz' }]);
    expect(tras(SIN_DIARIO, CORTAR, ENCENDER, MIRAR, CORTAR)[1]).toEqual([
      { tipo: 'no-procede', motivo: 'acabado' },
    ]);
  });

  test('también vale cuando ya ha llegado todo', () => {
    const [estado, sucesos] = tras(SIN_DIARIO, llega('mapa'), llega('inodo'), llega('datos'), CORTAR);
    expect(estado.fase.tipo).toBe('a-oscuras');
    expect(sucesos).toEqual([{ tipo: 'corte', llegadas: 3, perdidas: 0 }]);
  });
});

describe('al encender', () => {
  test('sin diario no hay nada que copiar, y se mira qué ha quedado', () => {
    const [encendido, sucesos] = tras(SIN_DIARIO, llega('mapa'), llega('inodo'), CORTAR, ENCENDER);
    const disco = { mapa: 'nuevo', inodo: 'nuevo', datos: 'viejo' };
    expect(encendido.fase).toEqual({ tipo: 'repasando', repaso: 'no-hay', disco, faltan: [] });
    expect(sucesos).toEqual([{ tipo: 'repaso', repaso: 'no-hay', porCopiar: 0 }]);
    const { estado, sucesos: alMirar } = reducir(encendido, MIRAR);
    const dictamen = { nota: 'con-la-carta', queja: 'ninguna' };
    expect(estado.fase).toEqual({ tipo: 'encendido', repaso: 'no-hay', disco, dictamen });
    expect(alMirar).toEqual([{ tipo: 'dictamen', dictamen }]);
  });

  test('cada copia va a su sitio en un paso', () => {
    const [encendido, sucesos] = tras(ORDENADO, ...CONFIRMADO.map(llega), llega('mapa'), CORTAR, ENCENDER);
    expect(sucesos).toEqual([{ tipo: 'repaso', repaso: 'repetido', porCopiar: 2 }]);
    const primera = reducir(encendido, COPIAR);
    expect(primera.sucesos).toEqual([{ tipo: 'copia', sitio: 'mapa', antes: 'nuevo', despues: 'nuevo' }]);
    expect(primera.estado.fase).toMatchObject({ faltan: ['inodo'], disco: { inodo: 'viejo' } });
    const segunda = reducir(primera.estado, COPIAR);
    expect(segunda.sucesos).toEqual([{ tipo: 'copia', sitio: 'inodo', antes: 'viejo', despues: 'nuevo' }]);
    expect(segunda.estado.fase).toMatchObject({ faltan: [], disco: { inodo: 'nuevo' } });
    expect(reducir(segunda.estado, COPIAR).sucesos).toEqual([
      { tipo: 'no-procede', motivo: 'nada-que-copiar' },
    ]);
  });

  test('lo que no se llegó a apuntar se copia a ceros', () => {
    const suelto: Configuracion = { ...ORDENADO, metodo: 'diario-completo', esperaAntesDeConfirmar: false };
    const [, sucesos] = tras(suelto, llega('lista'), llega('confirmacion'), CORTAR, ENCENDER, COPIAR);
    expect(sucesos).toEqual([{ tipo: 'copia', sitio: 'mapa', antes: 'viejo', despues: 'ceros' }]);
  });

  test('sin confirmación no se copia nada', () => {
    const sinConfirmar = CONFIRMADO.slice(0, 4).map(llega);
    const [estado, sucesos] = tras(ORDENADO, ...sinConfirmar, CORTAR, ENCENDER);
    expect(sucesos).toEqual([{ tipo: 'repaso', repaso: 'sin-confirmar', porCopiar: 0 }]);
    expect(siguiente(estado)).toEqual(MIRAR);
  });

  test('la nota no se abre hasta que se ha copiado todo', () => {
    const [antes] = tras(ORDENADO, ...CONFIRMADO.map(llega), CORTAR, ENCENDER);
    expect(reducir(antes, MIRAR)).toEqual({
      estado: antes,
      sucesos: [{ tipo: 'no-procede', motivo: 'queda-por-copiar' }],
    });
  });

  test('si la luz se va en pleno repaso, lo copiado se queda y se empieza otra vez', () => {
    const [estado, sucesos] = tras(ORDENADO, ...CONFIRMADO.map(llega), CORTAR, ENCENDER, COPIAR, CORTAR);
    expect(sucesos).toEqual([{ tipo: 'corte-en-el-repaso', copiados: 1, faltan: 1 }]);
    expect(discoDe(estado)).toEqual({ mapa: 'nuevo', inodo: 'viejo', datos: 'nuevo' });
    expect(reducir(estado, ENCENDER).estado.fase).toMatchObject({ faltan: ['mapa', 'inodo'] });
  });

  test.each([
    [ENCENDER, [], 'con-luz'],
    [COPIAR, [], 'con-luz'],
    [MIRAR, [], 'con-luz'],
    [COPIAR, [CORTAR], 'sin-luz'],
    [MIRAR, [CORTAR], 'sin-luz'],
    [ENCENDER, [CORTAR, ENCENDER], 'repasando'],
    [ENCENDER, [CORTAR, ENCENDER, MIRAR], 'acabado'],
    [COPIAR, [CORTAR, ENCENDER, MIRAR], 'acabado'],
    [MIRAR, [CORTAR, ENCENDER, MIRAR], 'acabado'],
  ] as const)('%o detrás de %o no procede', (accion, antes, motivo) => {
    expect(tras(SIN_DIARIO, ...antes, accion)).toEqual([
      tras(SIN_DIARIO, ...antes)[0],
      [{ tipo: 'no-procede', motivo }],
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

  test('en el repaso, copiar lo que falta y abrir la nota', () => {
    let [estado] = tras(ORDENADO, ...CONFIRMADO.map(llega), CORTAR, ENCENDER);
    for (const accion of [COPIAR, COPIAR, MIRAR]) {
      expect(alternativas(estado)).toEqual([accion]);
      ({ estado } = reducir(estado, accion));
    }
  });

  test('nada, con la nota abierta o si ha llegado todo', () => {
    const [encendido] = tras(SIN_DIARIO, CORTAR, ENCENDER, MIRAR);
    const [completo] = tras(SIN_DIARIO, llega('mapa'), llega('inodo'), llega('datos'));
    for (const estado of [encendido, completo]) {
      expect(alternativas(estado)).toEqual([]);
      expect(siguiente(estado)).toBeNull();
    }
  });
});
