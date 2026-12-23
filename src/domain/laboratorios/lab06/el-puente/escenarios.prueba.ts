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
      'java-borrado-y-puente',
      'el-puente',
      'el-error-llega-tarde',
      'libre',
    ]);
  });

  it('`Caja.class` tiene dos `compareTo`', () => {
    const { opcion, porque } = respuesta('java-borrado-y-puente');
    expect(opcion).toBe('Dos');
    expect(porque).toContain('Tiene dos.');
    expect(porque).toContain('Con una variable de tipo `Caja<Integer>` no se usa');
  });

  it('sin el puente se guarda el número y no se suma', () => {
    const { opcion, porque } = respuesta('el-puente');
    expect(opcion).toBe('Guardar el 42 sin sumarlo');
    expect(porque).toContain('`total` acaba en 42; sin él, en 0');
  });

  it('el error salta al sacar el texto, y con `BuzonDeCartas`, al echar el 42', () => {
    const { opcion, porque } = respuesta('el-error-llega-tarde');
    expect(opcion).toBe('En la que saca el texto');
    expect(
      porque.match(/class java\.lang\.Integer cannot be cast to class java\.lang\.String/gu),
    ).toHaveLength(2);
  });
});
