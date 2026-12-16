import { describe, expect, it } from 'vitest';
import { registrar } from './motor.ts';
import type { FichaDeLaboratorio, Laboratorio } from './motor.ts';

const ficha = (id: FichaDeLaboratorio['id']): FichaDeLaboratorio => ({
  id,
  titulo: id,
  resumen: 'r',
  representa: ['algo'],
  omite: ['casi todo'],
  fuentes: [{ recurso: 'r', lugar: '§1' }],
});

const contador: Laboratorio<{ desde: number }, number, 'sumar', string> = {
  ficha: ficha('lab01'),
  motor: {
    id: 'lab01',
    iniciar: ({ desde }) => desde,
    reducir: (estado) => ({ estado: estado + 1, sucesos: ['sube'] }),
    siguiente: (estado) => (estado < 3 ? 'sumar' : null),
    narrar: (texto) => ({ texto }),
    piezas: () => ['cuenta'],
    examinar: () => null,
    invariantes: [],
  },
  escenarios: [
    { id: 'e', titulo: 'E', invitacion: 'mira', configuracion: { desde: 0 }, horizonte: 9, fotogramas: [0] },
  ],
};

const letras: Laboratorio<string, readonly string[], { letra: string }, number> = {
  ficha: ficha('ins-letras'),
  motor: {
    id: 'ins-letras',
    iniciar: (letra) => [letra],
    reducir: (estado, { letra }) => ({ estado: [...estado, letra], sucesos: [estado.length] }),
    siguiente: (estado) => (estado.length < 2 ? { letra: 'b' } : null),
    narrar: (suceso) => ({ texto: String(suceso) }),
    piezas: (estado) => estado,
    examinar: () => null,
    invariantes: [],
  },
  escenarios: [
    { id: 'e', titulo: 'E', invitacion: 'mira', configuracion: 'a', horizonte: 9, fotogramas: [0] },
  ],
};

describe('registro de laboratorios', () => {
  it('motores con estados distintos conviven en una lista y se usan sin perder los tipos', () => {
    const registro = [registrar(contador), registrar(letras)];
    const finales = registro.map((registrado) =>
      registrado.usar(({ motor, escenarios: [escenario] }) => {
        let estado = motor.iniciar(escenario.configuracion);
        for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
          ({ estado } = motor.reducir(estado, accion));
        }
        return JSON.stringify(estado);
      }),
    );
    expect(finales).toEqual(['3', '["a","b"]']);
    expect(registro.map((registrado) => registrado.ficha.id)).toEqual(['lab01', 'ins-letras']);
  });
});
