import { describe, expect, it } from 'vitest';
import { dosHilos, motorDeCuenta } from './_pruebas/cuenta.ts';
import type { EscenarioDeCuenta } from './_pruebas/cuenta.ts';
import { responderEscena } from './respuestas.ts';

const siempreCuatro: NonNullable<EscenarioDeCuenta['prediccion']> = {
  pregunta: '¿Puede acabar la cuenta en algo distinto de cuatro?',
  opciones: ['Sí', 'No'],
  segun: 'todas-las-historias',
  correcta: (finales) => (finales.some(({ estado }) => estado.cuenta !== 4) ? 0 : 1),
  explicacion: () => 'Cada hilo suma dos veces, en el orden que sea.',
};

describe('la respuesta de una escena', () => {
  it('junta las historias que acaban en el mismo estado', () => {
    const respuesta = responderEscena(motorDeCuenta, { ...dosHilos, prediccion: siempreCuatro });
    expect(respuesta).toMatchObject({ clase: 'respondida', opcion: 1, historias: { length: 1 } });
  });

  it('no mira más estados de los que caben en el límite común', () => {
    const enorme = {
      ...dosHilos,
      configuracion: { hilos: 5, vueltas: 9 },
      horizonte: 45,
      prediccion: siempreCuatro,
    };
    expect(responderEscena(motorDeCuenta, enorme)).toEqual({
      clase: 'sin-respuesta',
      motivo: '«dos-hilos» pasa por más de 10000 estados: acórtalo para poder mirarlos todos',
    });
  });

  it('una escena que no pregunta nada no tiene respuesta', () => {
    expect(responderEscena(motorDeCuenta, dosHilos)).toBeNull();
  });
});
