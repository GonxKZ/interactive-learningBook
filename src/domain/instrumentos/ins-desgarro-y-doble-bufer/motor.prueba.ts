import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function tras(configuracion: Configuracion, turnos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let turno = 0; turno < turnos; turno++) estado = motor.reducir(estado, { tipo: 'turno' }).estado;
  return estado;
}

const columnas = (estado: Estado): readonly (number | null)[] => estado.leyendo;

describe('dibujando en la que se ve', () => {
  it('la barra sale partida como en `haz.c`: cuatro turnos de retraso y tres líneas por turno', () => {
    const { leyendo, paginas } = tras({ manera: 'directo', rapidez: 3, cuentas: 4 }, 12);
    // En el turno 4 escribe de la 0 a la 2 y se lee la 4. En el 5, de la 3 a la 5, y se lee la 5, ya nueva.
    expect(leyendo.slice(0, 5)).toEqual([2, 2, 2, 2, 2]);
    expect(leyendo.slice(5, 10)).toEqual([7, 7, 7, 7, 7]);
    expect(new Set(paginas[0]).size).toBe(1);
  });

  it('cuenta las líneas de la figura que no están donde la primera', () => {
    expect(tras({ manera: 'directo', rapidez: 3, cuentas: 4 }, 12).ultima?.corridas).toBe(5);
  });
});

describe('con dos páginas', () => {
  it('sin esperar, el cambio parte la imagen que se está leyendo', () => {
    const estado = tras({ manera: 'paginas-sin-esperar', rapidez: 3, cuentas: 4 }, 12);
    expect(columnas(estado).slice(2, 10)).toEqual([2, 2, 2, 2, 2, 7, 7, 7]);
    expect([estado.partidas, estado.parado]).toEqual([1, 0]);
  });

  it('esperando, el cambio cae entre dos imágenes', () => {
    const configuracion: Configuracion = { manera: 'paginas', rapidez: 3, cuentas: 4 };
    expect(tras(configuracion, 11)).toMatchObject({ seVe: 0, pedida: true, tarea: 'espera', parado: 3 });
    expect(tras(configuracion, 12)).toMatchObject({ seVe: 1, pedida: false, acabadas: 1, parado: 4 });
  });

  it('por un turno de más se ven la mitad de imágenes', () => {
    expect(tras({ manera: 'paginas', rapidez: 1, cuentas: 3 }, 117).acabadas).toBe(7);
    expect(tras({ manera: 'paginas', rapidez: 1, cuentas: 4 }, 117).acabadas).toBe(4);
  });
});

describe('con rectángulos sucios', () => {
  it('solo escribe el trozo por el que ha pasado la figura', () => {
    // Ocho líneas de nueve bytes: los cuatro de la figura y los cinco que ha avanzado.
    expect(tras({ manera: 'sucios', rapidez: 3, cuentas: 4 }, 5).bytes).toBe(72);
    expect(tras({ manera: 'directo', rapidez: 3, cuentas: 4 }, 8).bytes).toBe(288);
  });

  it('también puede partirse', () => {
    expect(tras({ manera: 'sucios', rapidez: 3, cuentas: 4 }, 12).partidas).toBe(1);
  });

  it('tiene la RAM y no tiene otra página', () => {
    const estado = tras({ manera: 'sucios', rapidez: 3, cuentas: 4 }, 0);
    expect(motor.piezas(estado)).toContain('ram');
    expect(motor.examinar(estado, 'pagina-1')).toBeNull();
    expect(motor.examinar(estado, 'pagina-1/linea-3')).toBeNull();
  });
});

describe('lo que cuenta', () => {
  const textoDe = (configuracion: Configuracion, turno: number): string => {
    const { sucesos } = motor.reducir(tras(configuracion, turno), { tipo: 'turno' });
    return sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
  };

  it('dice lo del programa y lo del monitor', () => {
    const configuracion: Configuracion = { manera: 'paginas', rapidez: 3, cuentas: 4 };
    expect(textoDe(configuracion, 0)).toBe(
      'El programa está con las cuentas del juego. El monitor lee la línea 0.',
    );
    expect(textoDe(configuracion, 7)).toBe(
      'El programa escribe las líneas 9 a 11 de la página que no se ve, 72 bytes, acaba y pide el cambio de página. El monitor lee la línea 7.',
    );
    expect(textoDe(configuracion, 11)).toBe(
      'El programa espera sin hacer nada. El monitor lee la línea 11 y acaba la imagen, que ha salido entera. La siguiente saldrá de la otra página.',
    );
    expect(textoDe(configuracion, 12)).toBe(
      'El programa está con las cuentas del juego. El monitor está volviendo arriba.',
    );
  });
});

it('arregla una configuración imposible', () => {
  expect(motor.iniciar({ manera: 'directo', rapidez: Number.NaN, cuentas: -3 })).toMatchObject({
    rapidez: 1,
    cuentas: 0,
    tarea: 'escribe',
  });
});
