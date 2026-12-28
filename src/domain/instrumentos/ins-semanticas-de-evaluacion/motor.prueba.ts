import { describe, expect, it, test } from 'vitest';
import { insSemanticasDeEvaluacion } from './instrumento.ts';
import { dondeEsta, motor, salidaDe, SEMANTICAS } from './motor.ts';
import type { Accion, Configuracion, Estado, Parada, Semantica } from './motor.ts';

const PIDE_300: Configuracion = { saldo: 100, gasto: 300, manejador: 'avisa' };
const dar = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((antes, accion) => motor.reducir(antes, accion).estado, estado);
const hastaElFinal = (estado: Estado): Estado => {
  const siguiente = motor.siguiente(estado);
  return siguiente === null ? estado : hastaElFinal(dar(estado, siguiente));
};
const final = (cambios: Partial<Configuracion> = {}): Estado =>
  hastaElFinal(motor.iniciar({ ...PIDE_300, ...cambios }));
const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('por dónde pasa cada una', () => {
  // Lo mismo que hace `comprobar`, en el ejemplo `contratos/semanticas`.
  test.each<[Semantica, readonly Parada[], readonly string[]]>([
    ['ignore', ['llama', 'cuerpo', 'sigue'], ['quedan -200', 'el programa sigue']],
    [
      'observe',
      ['llama', 'mira', 'manejador', 'cuerpo', 'sigue'],
      ['no se cumple: gasto <= saldo', 'quedan -200', 'el programa sigue'],
    ],
    ['enforce', ['llama', 'mira', 'manejador', 'acaba'], ['no se cumple: gasto <= saldo']],
    ['quick-enforce', ['llama', 'mira', 'cae'], []],
  ])('con la condición falsa, %s', (semantica, camino, salida) => {
    const estado = final();
    expect(estado.caminos[semantica]).toEqual(camino);
    expect(salidaDe(estado.caminos[semantica], estado)).toEqual(salida);
  });

  it('si se cumple, las cuatro escriben lo mismo', () => {
    const estado = final({ gasto: 30 });
    for (const una of SEMANTICAS)
      expect(salidaDe(estado.caminos[una], estado)).toEqual(['quedan 70', 'el programa sigue']);
  });

  it('un manejador que lanza deja seguir también a *enforce*', () => {
    const estado = final({ manejador: 'lanza' });
    for (const una of ['observe', 'enforce'] as const) {
      expect(estado.caminos[una]).toEqual(['llama', 'mira', 'manejador', 'atrapa', 'sigue']);
      expect(salidaDe(estado.caminos[una], estado)).toEqual([
        'atrapada: gasto <= saldo',
        'el programa sigue',
      ]);
    }
    expect(dondeEsta(estado.caminos['quick-enforce'])).toBe('se ha acabado en el acto');
  });

  it('las que hacen lo mismo se cuentan juntas', () => {
    const inicio = motor.iniciar(PIDE_300);
    expect(contar(inicio, { tipo: 'seguir' })).toBe(
      'Con *ignore* no se mira nada y se hace la resta. Quedan −200. Con *observe*, *enforce* y *quick-enforce* se mira la condición, `300 <= 100`, y es falsa.',
    );
    expect(contar(final(), { tipo: 'seguir' })).toBe('Las cuatro han llegado ya a su final.');
  });
});

describe('lo que cambia el lector', () => {
  it('al pedir otra cantidad se vuelve a llamar', () => {
    const estado = dar(final(), { tipo: 'pedir', gasto: 100 });
    expect(estado.caminos.observe).toEqual(['llama']);
    expect(motor.examinar(estado, 'condicion')?.valor).toBe('`100 <= 100`, cierta');
    expect(contar(estado, { tipo: 'pedir', gasto: -9999 })).toBe(
      'Se vuelve a llamar, y ahora se pide −9999 con un saldo de 100.',
    );
  });

  test.each([1.5, Number.NaN, 10_000])('un %d no vale', (gasto) => {
    const antes = final();
    expect(dar(antes, { tipo: 'pedir', gasto })).toBe(antes);
    expect(contar(antes, { tipo: 'pedir', gasto })).toMatch(/número entero/u);
    expect(motor.describir({ tipo: 'pedir', gasto }, antes)).toBe('Pide algo que no vale');
  });

  it('el manejador se cambia, y las cuatro empiezan otra vez', () => {
    const estado = dar(final(), { tipo: 'cambiar-manejador', manejador: 'lanza' });
    expect(motor.examinar(estado, 'manejador')?.valor).toBe('lanza una excepción');
    expect(motor.examinar(estado, 'enforce')?.valor).toBe('acaba de llamar');
  });
});

it('la pregunta se contesta con lo que hace el motor', () => {
  const { prediccion } = insSemanticasDeEvaluacion.escenarios[0];
  if (prediccion?.segun !== 'esta-historia') throw new Error('falta la pregunta');
  expect(prediccion.opciones[prediccion.correcta([{ estado: final(), terminada: true }])]).toBe('En dos');
});
