import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';

function respuesta(id: string): { readonly opcion: string | undefined; readonly porque: string } {
  const escena = escenarios.find((una) => una.id === id);
  if (escena?.prediccion === undefined) throw new Error(`${id} no pregunta nada.`);
  const respondida = responderEscena(motor, escena);
  if (respondida?.clase !== 'respondida') throw new Error(respondida?.motivo ?? `${id} no tiene respuesta.`);
  return { opcion: escena.prediccion.opciones[respondida.opcion], porque: respondida.explicacion };
}

describe('las escenas', () => {
  it('están las que pide el encargo, y acaban en la libre', () => {
    expect(escenarios.map(({ id }) => id)).toEqual([
      'el-fallo-escondido',
      'solo-si-empatan',
      'pedir-lo-que-se-usa',
      'tenerlo-o-declararlo',
      'libre',
    ]);
  });

  it('tres avisan antes de que nadie la use, y Python no avisa', () => {
    const { opcion, porque } = respuesta('el-fallo-escondido');
    expect(opcion).toBe('Tres');
    expect(porque).toContain('Avisan Rust, Java y TypeScript:');
    expect(porque).toContain('C++ sin restricciones y C++ con conceptos se quejan al usarla');
    expect(porque).toContain('TypeScript y Python llegan al final y escriben un 9');
  });

  it('empatar les cambia algo a los dos que se ejecutan', () => {
    const { opcion, porque } = respuesta('solo-si-empatan');
    expect(opcion).toBe('A Python y a TypeScript');
    expect(porque).toContain("AttributeError: 'Carta' object has no attribute 'mostrar'");
    expect(porque).toContain('«TypeError: a.mostrar is not a function»');
  });

  it('si se pide todo, señalan la línea que la usa', () => {
    const { opcion, porque } = respuesta('pedir-lo-que-se-usa');
    expect(opcion).toBe('La línea que usa la función');
    expect(porque).toContain('Antes, C++ con conceptos, Rust, Java y TypeScript señalaban dentro');
  });

  it('los sellos solo los rechazan los que quieren que se declare', () => {
    const { opcion, porque } = respuesta('tenerlo-o-declararlo');
    expect(opcion).toBe('Python, TypeScript y las dos versiones de C++');
    expect(porque).toContain('Rust y Java quieren que alguien lo haya declarado');
  });
});
