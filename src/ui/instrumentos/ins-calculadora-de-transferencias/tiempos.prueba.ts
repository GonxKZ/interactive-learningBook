import { describe, expect, it } from 'vitest';
import { mesaDeTransferencias } from '#dominio/instrumentos/ins-calculadora-de-transferencias/instrumento.ts';
import { acabaEn } from '#dominio/instrumentos/ins-calculadora-de-transferencias/motor.ts';
import { carrilesDe, hastaDonde } from './tiempos.ts';

const { motor, escenarios } = mesaDeTransferencias;

describe('la escala del tiempo', () => {
  it.each(escenarios.map((escena) => [escena.id, escena] as const))(
    'en «%s» llega hasta que acaba la historia más lenta, y es la misma en las dos',
    (id, { configuracion, comparar }) => {
      const historias = [configuracion, comparar?.configuracion ?? configuracion];
      const [una, otra] = historias.map((suya) => hastaDonde(id, suya));
      expect(una).toBe(otra);
      expect(una).toBe(Math.max(...historias.map(acabaEn)));
    },
  );
});

it('lo que falta por hacer va vacío, y empieza en el momento en el que vamos', () => {
  const [escena] = escenarios;
  const { estado } = [1, 2, 3].reduce(
    ({ estado: antes }) => {
      const accion = motor.siguiente(antes);
      if (accion === null) throw new Error('La escena se ha acabado antes de tiempo');
      return motor.reducir(antes, accion);
    },
    { estado: motor.iniciar(escena.configuracion) },
  );
  const tramos = carrilesDe(estado).flatMap((carril) => carril.tramos);
  expect(tramos.length).toBeGreaterThan(0);
  for (const { desde, hasta, marca } of tramos)
    expect(marca === 'vacia' ? desde >= estado.momento : hasta <= estado.momento).toBe(true);
});
