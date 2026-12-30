import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';

function respuesta(id: string): { readonly opcion: string; readonly porque: string } {
  const escena = escenarios.find((una) => una.id === id);
  const respondida = escena === undefined ? null : responderEscena(motor, escena);
  if (respondida?.clase !== 'respondida') throw new Error(`La escena ${id} no tiene respuesta`);
  return {
    opcion: escena?.prediccion?.opciones[respondida.opcion] ?? '',
    porque: respondida.explicacion,
  };
}

describe('las escenas', () => {
  it('tres tipos son tres copias en C++ y un método en Java', () => {
    const { opcion, porque } = respuesta('tres-tipos-tres-copias');
    expect(opcion).toBe('Tres y una');
    expect(porque).toContain(`En C++ suman ${12 + 13 + 302} bytes`);
    expect(porque).toContain('usan 8 cajas y hacen 5 comprobaciones');
  });

  it('cuatro archivos escriben cuatro copias y queda una', () => {
    const { opcion, porque } = respuesta('una-copia-por-argumento');
    expect(opcion).toBe('Cuatro, y queda una');
    expect(porque).toContain('`_Z6maximoIiET_S0_S0_`');
  });

  it('siete tipos engordan C++ y Rust, y Java no', () => {
    const { opcion, porque } = respuesta('cada-tipo-cuesta');
    expect(opcion).toBe('En C++ y en Rust');
    expect(porque).toContain('C++ pasa de 12 bytes a 380');
    expect(porque).toContain('14 cajas con siete `int` y 12 con los siete tipos');
  });
});
