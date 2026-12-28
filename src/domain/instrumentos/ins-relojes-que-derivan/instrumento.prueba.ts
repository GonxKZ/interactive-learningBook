import { describe, expect, it } from 'vitest';
import { mesaDeLosRelojes, segunLosRelojes, separados } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';
import { CADA, DERIVAS, loMas, PASOS, trazo } from './relojes.ts';

const { motor } = mesaDeLosRelojes;
const SIGUE: Accion = { tipo: 'sigue' };
const hacer = (configuracion: Configuracion, ...acciones: readonly Accion[]) => {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto.replaceAll('\u00A0', ' ')));
  }
  return { estado, textos };
};
const veces = (cuantas: number): readonly Accion[] => Array.from({ length: cuantas }, () => SIGUE);
const CONTRARIOS: Configuracion = { derivas: { ana: 50, bea: -50 }, cada: 60 };

describe('dos relojes que se tuercen hacia lados contrarios', () => {
  it('se separan 360 milisegundos en una hora, y al preguntar casi se juntan', () => {
    const { textos } = hacer(CONTRARIOS, ...veces(6));
    expect(textos.slice(-2)).toEqual([
      'A las 0:50, Ana adelanta 150 ms, y Bea atrasa 150 ms.',
      'A la 1:00 preguntan la hora. Justo antes estaban a 360 ms. Ana atrasa 1,1 ms, y Bea adelanta 5,4 ms.',
    ]);
  });
  it('la respuesta de Bea sale antes que la pregunta de Ana', () => {
    const { estado } = hacer(CONTRARIOS, ...veces(5));
    expect(separados(estado)).toBe(-300);
    expect(segunLosRelojes(estado)).toBe(-290);
    expect(motor.examinar(estado, 'respuesta')?.valor).toBe('al revés');
  });
});

it('sin preguntar, cada hora se suma a la anterior', () => {
  const desfases = trazo({ ...CONTRARIOS, cada: 0 }, 'ana', PASOS).map(({ desfase }) => desfase);
  expect(desfases[6]).toBe(180);
  expect(desfases[PASOS]).toBe(720);
});

it('cuanto más a menudo preguntan, menos se separan', () => {
  for (const ana of DERIVAS) {
    const separacion = CADA.map((cada) => loMas({ derivas: { ana, bea: -50 }, cada }, PASOS));
    if (ana !== -50) expect([...separacion].sort((a, b) => b - a)).toEqual(separacion);
  }
});

it('un reloj se tuerce de uno en uno, y no pasa de los extremos', () => {
  const { estado } = hacer(
    { derivas: { ana: 0, bea: 0 }, cada: 0 },
    SIGUE,
    { tipo: 'tuerce', quien: 'ana', hacia: 1 },
    { tipo: 'tuerce', quien: 'ana', hacia: 1 },
    { tipo: 'tuerce', quien: 'ana', hacia: 1 },
  );
  expect(estado).toEqual({ derivas: { ana: 50, bea: 0 }, cada: 0, pasos: 0 });
});
