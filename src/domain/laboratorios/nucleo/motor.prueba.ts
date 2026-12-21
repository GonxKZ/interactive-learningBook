import { describe, expect, it } from 'vitest';
import { haCambiado, idsDeMesas, registrar } from './motor.ts';
import type { FichaDeMesa, Mesa, PiezaViva, Prediccion } from './motor.ts';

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

describe('¿ha cambiado una pieza?', () => {
  const objeto: PiezaViva = {
    id: 'obj-7',
    padre: 'joven',
    nombre: 'Objeto 7',
    valor: 'negro',
    cifras: [{ nombre: 'edad', valor: '2', categoria: 'ilustracion' }],
    explicacion: 'Se ha marcado y nadie ha escrito en él.',
    partes: ['obj-7/marca'],
    relaciones: [{ tipo: 'apunta', hacia: 'obj-9', explicacion: 'Su primer campo.' }],
  };
  const con = (cambios: Partial<PiezaViva>) => haCambiado(objeto, { ...objeto, ...cambios });

  it('cambiar de sitio es cambiar, aunque valga lo mismo', () => {
    expect(con({ padre: 'vieja' })).toBe(true);
  });

  it('también cambia si varían su nombre, su valor, sus cifras, sus partes o aquello con lo que se relaciona', () => {
    expect(con({ nombre: 'Objeto reubicado' })).toBe(true);
    expect(con({ valor: 'gris' })).toBe(true);
    expect(con({ cifras: [{ nombre: 'edad', valor: '3', categoria: 'ilustracion' }] })).toBe(true);
    expect(con({ cifras: [{ nombre: 'copias', valor: '2', categoria: 'ilustracion' }] })).toBe(true);
    expect(con({ partes: [] })).toBe(true);
    const relacion = { tipo: 'apunta', hacia: 'obj-9', explicacion: 'Su primer campo.' } as const;
    expect(con({ relaciones: [{ ...relacion, hacia: 'obj-3' }] })).toBe(true);
    expect(con({ relaciones: [{ ...relacion, tipo: 'posee' }] })).toBe(true);
    expect(con({ relaciones: [{ ...relacion, matiz: 'debil' }] })).toBe(true);
    expect(con({ relaciones: [{ ...relacion, enLamina: 'lam-monton' }] })).toBe(true);
  });

  it('que se explique con otras palabras no es un cambio', () => {
    const relaciones = [{ tipo: 'apunta', hacia: 'obj-9', explicacion: 'Sigue apuntando.' }] as const;
    expect(con({ explicacion: 'Lleva tres pasos así.', relaciones })).toBe(false);
  });

  it('aparecer y desaparecer son cambios; seguir sin existir, no', () => {
    expect(haCambiado(null, objeto)).toBe(true);
    expect(haCambiado(objeto, null)).toBe(true);
    expect(haCambiado(null, null)).toBe(false);
  });
});

describe('tipos de predicción según las historias', () => {
  it('con «las-dos-historias» garantiza ambos finales sin comprobar si el segundo existe', () => {
    const prediccion: Prediccion<number> = {
      pregunta: '¿Cuál acaba más alto?',
      opciones: ['La primera', 'La segunda'],
      segun: 'las-dos-historias',
      correcta: ([primera, segunda]) => (primera.estado >= segunda.estado ? 0 : 1),
      explicacion: ([primera, segunda]) => `Acaban en ${primera.estado} y ${segunda.estado}.`,
    };
    const finales = [
      { estado: 2, terminada: true },
      { estado: 5, terminada: true },
    ] as const;
    expect(prediccion.correcta(finales)).toBe(1);
    expect(prediccion.explicacion(finales)).toBe('Acaban en 2 y 5.');
  });
});
