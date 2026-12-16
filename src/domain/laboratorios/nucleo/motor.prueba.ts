import { describe, expect, it } from 'vitest';
import { idsDeMesas, registrar } from './motor.ts';
import type { FichaDeMesa, Mesa } from './motor.ts';

const ficha = (id: FichaDeMesa['id']): FichaDeMesa => ({
  id,
  titulo: id,
  resumen: 'r',
  representa: ['algo'],
  omite: ['casi todo'],
  fuentes: [{ recurso: 'r', lugar: '§1' }],
});

const contador: Mesa<{ desde: number }, number, 'sumar', string> = {
  ficha: ficha('lab01/contador'),
  motor: {
    id: 'lab01/contador',
    iniciar: ({ desde }) => desde,
    reducir: (estado) => ({ estado: estado + 1, sucesos: ['sube'] }),
    siguiente: (estado) => (estado < 3 ? 'sumar' : null),
    describir: () => 'Suma uno',
    reloj: { momento: (estado) => estado * 10, describir: (momento) => `${momento} ms` },
    narrar: (texto) => ({ texto }),
    piezas: () => ['cuenta'],
    examinar: () => null,
    invariantes: [],
  },
  escenarios: [
    { id: 'e', titulo: 'E', invitacion: 'mira', configuracion: { desde: 0 }, horizonte: 9, fotogramas: [0] },
  ],
};

const letras: Mesa<string, readonly string[], { letra: string }, number> = {
  ficha: ficha('ins-letras'),
  motor: {
    id: 'ins-letras',
    iniciar: (letra) => [letra],
    reducir: (estado, { letra }) => ({ estado: [...estado, letra], sucesos: [estado.length] }),
    siguiente: (estado) => (estado.length < 2 ? { letra: 'b' } : null),
    describir: ({ letra }) => `Escribe ${letra}`,
    narrar: (suceso) => ({ texto: String(suceso), piezas: [String(suceso)] }),
    piezas: (estado) => estado,
    examinar: () => null,
    invariantes: [],
  },
  escenarios: [
    { id: 'e', titulo: 'E', invitacion: 'mira', configuracion: 'a', horizonte: 9, fotogramas: [0] },
  ],
};

describe('registro de mesas', () => {
  it('motores con estados distintos conviven en una lista y se usan sin perder los tipos', () => {
    const registro = [registrar(contador), registrar(letras)];
    const finales = registro.map((registrada) =>
      registrada.usar(({ motor, escenarios: [escenario] }) => {
        let estado = motor.iniciar(escenario.configuracion);
        for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
          ({ estado } = motor.reducir(estado, accion));
        }
        return JSON.stringify(estado);
      }),
    );
    expect(finales).toEqual(['3', '["a","b"]']);
    expect(registro.map((registrada) => registrada.ficha.id)).toEqual(['lab01/contador', 'ins-letras']);
  });

  it('un laboratorio nombra sus mesas por la carpeta en la que viven', () => {
    const laboratorio = { id: 'lab02', titulo: 'T', resumen: 'R', mesas: ['cache', 'coherencia'] } as const;
    expect(idsDeMesas(laboratorio)).toEqual(['lab02/cache', 'lab02/coherencia']);
  });
});
