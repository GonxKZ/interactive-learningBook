import { describe, expect, it } from 'vitest';
import { responder } from '#dominio/laboratorios/nucleo/historias.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

/** Lo que contesta la escena, o lo que contestaría con otras dos configuraciones. */
function contesta(id: string, otras?: readonly [Configuracion, Configuracion]) {
  const original = escenarios.find((una) => una.id === id);
  if (original?.comparar === undefined) throw new Error(`No existe la escena ${id}`);
  const [una, otra] = otras ?? [original.configuracion, original.comparar.configuracion];
  const cambiada: Escenario<Configuracion, Estado, Accion> = {
    ...original,
    configuracion: una,
    comparar: { ...original.comparar, configuracion: otra },
  };
  const respuesta = responder(motor, cambiada, {
    claveDe: ({ hechas, tesela, cabida }) => `${hechas},${tesela},${cabida}`,
    maximo: 1000,
  });
  if (respuesta?.clase !== 'respondida') throw new Error(`${id} se queda sin respuesta`);
  return {
    opcion: cambiada.prediccion?.opciones[respuesta.opcion] ?? '',
    explicacion: respuesta.explicacion,
  };
}

describe('con teselas y sin ellas', () => {
  it('más de veinte veces menos', () => {
    const { opcion, explicacion } = contesta('con-teselas');
    expect(opcion).toBe('Más de veinte');
    expect(explicacion).toContain('Sin teselas son 4160 líneas, y 4096 son de b.');
    expect(explicacion).toContain('son 192, y cada línea de b se trae 2 veces');
  });

  it('con más sitio la diferencia es menor', () => {
    expect(
      contesta('con-teselas', [
        { tesela: 16, cabida: 32 },
        { tesela: 4, cabida: 32 },
      ]).opcion,
    ).toBe('Dos o tres');
    expect(
      contesta('con-teselas', [
        { tesela: 16, cabida: 64 },
        { tesela: 8, cabida: 64 },
      ]).opcion,
    ).toBe('Una');
  });
});

describe('una tesela que no cabe', () => {
  it('gana la pequeña', () => {
    const { opcion, explicacion } = contesta('demasiado-grande');
    expect(opcion).toBe('La de 8');
    expect(explicacion).toContain('son 4224 y con teselas de 4, 768');
  });

  it('si caben las dos, gana la grande, y si sobra sitio da igual', () => {
    const con = (cabida: 16 | 64) =>
      contesta('demasiado-grande', [
        { tesela: 8, cabida },
        { tesela: 4, cabida: cabida === 64 ? 32 : cabida },
      ]).opcion;
    expect(con(16)).toBe('La de 4');
    expect(
      contesta('demasiado-grande', [
        { tesela: 16, cabida: 64 },
        { tesela: 4, cabida: 64 },
      ]).opcion,
    ).toBe('Traen parecidas');
  });
});

describe('el doble de caché', () => {
  it('casi no se nota si no se cambia la tesela', () => {
    const { opcion, explicacion } = contesta('mas-cache');
    expect(opcion).toBe('Casi las mismas');
    expect(explicacion).toContain('trae 192 y la grande, 160');
  });

  it('se nota cuando antes no cabía', () => {
    expect(
      contesta('mas-cache', [
        { tesela: 16, cabida: 16 },
        { tesela: 16, cabida: 32 },
      ]).opcion,
    ).toBe('La cuarta parte');
    expect(
      contesta('mas-cache', [
        { tesela: 4, cabida: 16 },
        { tesela: 4, cabida: 32 },
      ]).opcion,
    ).toBe('La mitad');
  });
});
