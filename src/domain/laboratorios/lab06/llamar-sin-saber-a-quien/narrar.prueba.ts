import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import { narrar } from './narrar.ts';
import type { Accion, Dato, Suceso } from './sucesos.ts';
import type { Configuracion } from './tipos.ts';

type Negativa = Extract<Suceso, { tipo: 'no-es-esa' }>;
type Lee = Extract<Suceso, { tipo: 'lee' }>;

const negativa = (cambios: Partial<Negativa>): string =>
  narrar({ tipo: 'no-es-esa', en: 'C++', tocada: 'Tabla', registros: [], falta: 'leer', ...cambios }).texto;

describe('cuando se toca lo que no es', () => {
  it('dice qué falta por hacer', () => {
    expect(negativa({ falta: 'nada' })).toBe(
      'C++ ya ha acabado esta llamada. Avanza las demás para empezar otra.',
    );
    expect(negativa({ falta: 'saltar' })).toBe(
      'En C++ no toca «Tabla» ahora. Ya se sabe la dirección de la función: queda saltar a ella.',
    );
    expect(negativa({ falta: 'restar' })).toBe(
      'En C++ no toca «Tabla» ahora. Primero hay que corregir la dirección del objeto y seguir a la función de verdad.',
    );
    expect(negativa({ falta: 'calcular' })).toBe(
      'En C++ no toca «Tabla» ahora. La función ya está en marcha y solo necesita los campos de su objeto.',
    );
  });

  it('dice a dónde se llega desde los registros', () => {
    expect(negativa({})).toBe(
      'En C++ no toca «Tabla» ahora. Los registros están vacíos, y lo único que se conoce es dónde está la lista.',
    );
    const registros = [
      { registro: 'rdi', lleva: 'Círculo 1' },
      { registro: 'rax', lleva: 'Tabla de `Circulo`' },
    ];
    expect(negativa({ registros })).toBe(
      'En C++ no toca «Tabla» ahora. Desde los registros solo se llega al círculo 1 (`rdi`) y a la tabla de `Circulo` (`rax`).',
    );
  });
});

describe('una lectura de la que falta algún dato', () => {
  const vacio: Dato = { registro: null, valor: '0x1', palabra: null, leido: '7', lleva: null };
  const leer = (idea: Lee['idea'], datos: readonly Dato[]): string =>
    narrar({ tipo: 'lee', en: 'C', piezas: [], idea, numero: 1, figura: 'circulo', datos }).texto;

  it('no deja huecos en la frase', () => {
    expect(leer('elemento', [])).toBe(
      'En C, el elemento 1 de la lista es una dirección: `rip` recibe `0x0`, la de un sitio sin nombre.',
    );
    expect(leer('largo', [])).toContain('cuántos huecos tiene: 0.');
    expect(leer('metodo', [vacio])).toContain('el hueco de la tabla de la clase');
    expect(leer('metodo', [{ ...vacio, palabra: 'Hueco 5, `area`' }])).toContain('el hueco 5 de la tabla');
  });
});

describe('lo que se dice antes de cada acción', () => {
  const configuracion: Configuracion = {
    franjas: [
      { lenguaje: 'cpp', llamada: 'virtual' },
      { lenguaje: 'rust', llamada: 'dyn' },
    ],
    figuras: [
      { tipo: 'circulo', medidas: [1] },
      { tipo: 'circulo', medidas: [2] },
    ],
    operaciones: 1,
    familia: 'forma',
    ajuste: true,
  };
  const decir = (accion: Accion, antes: readonly Accion[] = []): string => {
    let estado = motor.iniciar(configuracion);
    for (const previa of antes) ({ estado } = motor.reducir(estado, previa));
    return motor.describir(accion, estado);
  };
  const LLAMADA: Accion = { tipo: 'llamada' };

  it('nombra la pieza que se toca y la franja que avanza', () => {
    expect(decir({ tipo: 'tocar', pieza: 'cpp/objeto-1' })).toBe('Se toca «Círculo 1»');
    expect(decir({ tipo: 'tocar', pieza: 'cpp/nada' })).toBe('Se toca algo que no está en la escena');
    expect(decir({ tipo: 'avanzar', franja: 'rust' })).toBe('Rust da un paso');
    expect(decir({ tipo: 'avanzar', franja: 'go' })).toBe('Avanza una franja que no está en la escena');
  });

  it('cuenta las llamadas y quién queda por acabar', () => {
    expect(decir({ tipo: 'paso' })).toBe('C++ y Rust dan un paso');
    const rust: Accion = { tipo: 'avanzar', franja: 'rust' };
    expect(decir({ tipo: 'paso' }, [rust, rust, rust, rust])).toBe('C++ da un paso');
    expect(decir(LLAMADA)).toBe('Se completa la llamada 1');
    expect(decir({ tipo: 'paso' }, [LLAMADA])).toBe('Empieza la llamada 2');
    expect(decir(LLAMADA, [LLAMADA])).toBe('Se completa la llamada 2');
    for (const accion of [LLAMADA, { tipo: 'paso' }, { tipo: 'avanzar', franja: 'cpp' }] as const) {
      expect(decir(accion, [LLAMADA, LLAMADA])).toBe('No queda ninguna llamada');
    }
    expect(decir({ tipo: 'tocar', pieza: 'cpp' }, [LLAMADA, LLAMADA])).toBe('Se toca «C++»');
  });
});
