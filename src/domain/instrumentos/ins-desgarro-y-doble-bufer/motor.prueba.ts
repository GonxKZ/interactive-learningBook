import { describe, expect, it } from 'vitest';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function tras(configuracion: Configuracion, turnos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let turno = 0; turno < turnos; turno++) estado = motor.reducir(estado, { tipo: 'turno' }).estado;
  return estado;
}

describe('dibujando en la que se ve', () => {
  it('la figura sale partida donde el programa alcanza a la lectura', () => {
    const { leyendo, paginas, ultima } = tras({ manera: 'directo', rapidez: 3, cuentas: 3 }, 8);
    // En el turno 3 escribe de la 0 a la 2 y se lee la 3. En el 4, de la 3 a la 5, y se lee la 4, ya nueva.
    expect(leyendo).toEqual([2, 2, 2, 2, 7, 7, 7, 7]);
    expect(new Set(paginas[0]).size).toBe(1);
    // De la figura, que va de la 1 a la 6, están fuera de sitio la 4, la 5 y la 6.
    expect(ultima?.corridas).toBe(3);
  });
});

describe('con dos páginas', () => {
  it('sin esperar, el cambio parte la imagen que se está leyendo', () => {
    const estado = tras({ manera: 'paginas-sin-esperar', rapidez: 3, cuentas: 3 }, 8);
    expect(estado.leyendo).toEqual([2, 2, 2, 2, 2, 7, 7, 7]);
    expect([estado.partidas, estado.parado]).toEqual([1, 0]);
  });

  it('esperando, el cambio cae entre dos imágenes', () => {
    const configuracion: Configuracion = { manera: 'paginas', rapidez: 3, cuentas: 3 };
    expect(tras(configuracion, 7)).toMatchObject({ seVe: 0, pedida: true, tarea: 'espera', parado: 1 });
    expect(tras(configuracion, 8)).toMatchObject({ seVe: 1, pedida: false, acabadas: 1, parado: 2 });
  });

  it('por un turno de más se ven la mitad de imágenes', () => {
    expect(tras({ manera: 'paginas', rapidez: 1, cuentas: 2 }, 78).acabadas).toBe(7);
    expect(tras({ manera: 'paginas', rapidez: 1, cuentas: 3 }, 78).acabadas).toBe(4);
  });
});

describe('con rectángulos sucios', () => {
  it('solo escribe el trozo por el que ha pasado la figura', () => {
    // Seis líneas de nueve bytes: los cuatro de la figura y los cinco que ha avanzado.
    expect(tras({ manera: 'sucios', rapidez: 3, cuentas: 3 }, 4).bytes).toBe(54);
    expect(tras({ manera: 'directo', rapidez: 3, cuentas: 3 }, 6).bytes).toBe(192);
  });

  it('también puede partirse', () => {
    expect(tras({ manera: 'sucios', rapidez: 3, cuentas: 3 }, 8).partidas).toBe(1);
  });

  it('tiene la RAM y no tiene otra página', () => {
    const estado = tras({ manera: 'sucios', rapidez: 3, cuentas: 3 }, 0);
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
    const configuracion: Configuracion = { manera: 'paginas', rapidez: 3, cuentas: 3 };
    expect(textoDe(configuracion, 0)).toBe(
      'El programa está con las cuentas del juego. El monitor lee la línea 0.',
    );
    expect(textoDe(configuracion, 5)).toBe(
      'El programa escribe las líneas 6 a 7 de la página que no se ve, 48 bytes, acaba y pide el cambio de página. El monitor lee la línea 5.',
    );
    expect(textoDe(configuracion, 7)).toBe(
      'El programa espera sin hacer nada. El monitor lee la línea 7 y acaba la imagen, que ha salido entera. La siguiente saldrá de la otra página.',
    );
    expect(textoDe(configuracion, 8)).toBe(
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
