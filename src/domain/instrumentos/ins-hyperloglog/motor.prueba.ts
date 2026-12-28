import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeRegistros } from './instrumento.ts';
import { motor } from './motor.ts';
import { estimar } from './registros.ts';
import { distintosDe, erroresDe, losDosDias, registrosDe, tipicoDe } from './visitas.ts';
import type { Configuracion, Estado } from './visitas.ts';

const PASAN: Configuracion = { modo: 'pasan', bits: 4 };
const GRUPOS: Configuracion = { modo: 'grupos', bits: 4 };
const DIAS: Configuracion = { modo: 'dias', bits: 4 };

/** Lo que queda después de unos pasos, y lo que se ha dicho en cada uno. */
function dar(configuracion: Configuracion, pasos: number): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (let i = 0; i < pasos; i += 1) {
    const { estado: despues, sucesos } = motor.reducir(estado, { tipo: 'seguir' });
    estado = despues;
    dicho.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, dicho };
}
const valorDe = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('los primeros, uno a uno', () => {
  const { dicho } = dar(PASAN, 6);

  it('cada uno va a su registro, y se apuntan los bits que hay hasta su primer uno', () => {
    expect(dicho.slice(0, 3)).toEqual([
      'Va al registro 4 y hay 2 bits hasta el primer uno. Estaba vacío y se apunta un 2.',
      'Va al registro 10 y hay 5 bits hasta el primer uno. Estaba vacío y se apunta un 5.',
      'Va al registro 11 y el primer bit ya es un uno. Estaba vacío y se apunta un 1.',
    ]);
  });

  it('el que vuelve no cambia nada, ni en los registros ni en la cuenta', () => {
    const [antes, despues] = [dar(PASAN, 3).estado, dar(PASAN, 4).estado];
    expect(dicho[3]).toMatch(/^Vuelve uno que ya había pasado\..* y no cambia nada\.$/);
    expect(registrosDe(despues)).toEqual(registrosDe(antes));
    expect(distintosDe(despues)).toBe(distintosDe(antes));
  });

  it('en un registro que ya tenía algo solo se apunta si es más', () => {
    expect(dicho[4]).toBe('Va al registro 11 y hay 5 bits hasta el primer uno. Había un 1 y se apunta un 5.');
    expect(dicho[5]).toBe(
      'Va al registro 11 y el primer bit ya es un uno. Le tocaría un 1, pero había un 5 y se queda.',
    );
  });
});

describe('cuando pasan muchos', () => {
  it('acaban siendo diez mil, y la cuenta se acerca sin acertar', () => {
    const { estado } = dar(PASAN, 12);
    expect(distintosDe(estado)).toBe(10_000);
    expect(valorDe(estado, 'distintos')).toBe('10\u202F000 distintos');
    expect(valorDe(estado, 'estimacion')).toBe('9818');
    expect(motor.siguiente(estado)).toBeNull();
    expect(motor.reducir(estado, { tipo: 'seguir' }).sucesos).toEqual([{ tipo: 'acabado', piezas: [] }]);
  });

  it('ningún registro baja nunca', () => {
    for (let paso = 1; paso <= 12; paso += 1) {
      const [antes, ahora] = [dar(PASAN, paso - 1).estado, dar(PASAN, paso).estado].map(registrosDe);
      expect(ahora?.every((apunta, cual) => apunta >= (antes?.[cual] ?? 0))).toBe(true);
    }
  });
});

describe('los veinte grupos', () => {
  const [pocos, muchos] = [dar(GRUPOS, 20).estado, dar({ ...GRUPOS, bits: 6 }, 20).estado];

  it('con cada uno se empieza de cero', () => {
    const [uno, dos] = [dar(GRUPOS, 1).estado, dar(GRUPOS, 2).estado];
    expect(erroresDe(dos)).toHaveLength(2);
    expect(erroresDe(dos)[0]).toBe(erroresDe(uno)[0]);
    expect(erroresDe(dos)[1]).toBe(estimar(registrosDe(dos)) / 10_000 - 1);
  });

  it('con cuatro veces más registros el error típico es más o menos la mitad', () => {
    expect(tipicoDe(pocos) / tipicoDe(muchos)).toBeCloseTo(2, 1);
    expect(valorDe(pocos, 'tipico')).toBe('25 %');
    expect(valorDe(muchos, 'tipico')).toBe('12 %');
  });

  it('unos dos de cada tres caen dentro de lo que da la fórmula', () => {
    expect(valorDe(pocos, 'errores')).toBe('15 de 20 en la franja');
    expect(valorDe(muchos, 'errores')).toBe('15 de 20 en la franja');
  });
});

describe('los dos días', () => {
  it('no se adelanta lo que sale', () => {
    const { estado } = dar(DIAS, 3);
    expect(valorDe(estado, 'registro-11')).toMatch(/, queda /);
    expect(valorDe(estado, 'registro-12')).not.toMatch(/queda/);
    expect(valorDe(estado, 'juntos')).toBe('12 de 16 registros');
    expect(valorDe(estado, 'todos')).toBe('para el final');
  });

  it('juntos dan los registros de uno que los viera a todos', () => {
    const { estado, dicho } = dar(DIAS, 5);
    expect(registrosDe(estado)).toEqual(losDosDias(estado).todos);
    expect(valorDe(estado, 'juntos')).toBe(valorDe(estado, 'todos'));
    expect(dicho.at(-1)).toBe(
      'Los registros son los mismos que los de uno que los viera a todos. Los dos dicen 1672.',
    );
  });
});

probarMesa(mesaDeRegistros);
