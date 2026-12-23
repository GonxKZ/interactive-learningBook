import { describe, expect, it } from 'vitest';
import { mesaDelHaz } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/motor.ts';
import { enElMonitor, enLaPagina, filaDelHaz, recienEscritas, viajes } from './geometria.ts';

const { motor } = mesaDelHaz;

/** El paso que se da en ese turno, con lo que había antes. */
function paso(configuracion: Configuracion, turno: number) {
  let anterior: Estado = motor.iniciar(configuracion);
  for (let i = 0; i < turno; i++) anterior = motor.reducir(anterior, { tipo: 'turno' }).estado;
  return { anterior, ...motor.reducir(anterior, { tipo: 'turno' }) };
}

const DIRECTO: Configuracion = { manera: 'directo', rapidez: 3, cuentas: 4 };

describe('lo que se ve en el monitor', () => {
  it('debajo de la lectura sigue la imagen anterior', () => {
    const { estado } = paso(DIRECTO, 17);
    const renglones = enElMonitor(estado);
    expect(renglones.map(({ vieja }) => vieja)).toEqual([
      ...Array<boolean>(3).fill(false),
      ...Array<boolean>(9).fill(true),
    ]);
    expect(renglones[9]?.figura).toBe(estado.ultima?.lineas[9]);
  });

  it('en la primera imagen no hay nada debajo', () => {
    expect(enElMonitor(motor.iniciar(DIRECTO)).every(({ figura }) => figura === null)).toBe(true);
  });

  it('el corte se marca en la línea en la que la figura cambia de columna', () => {
    const { estado } = paso(DIRECTO, 11);
    expect(enElMonitor(estado).flatMap(({ corte, linea }) => (corte ? [linea] : []))).toEqual([5]);
  });

  it('en una página a medio escribir también se ve por dónde va', () => {
    const { estado } = paso(DIRECTO, 5);
    expect(enLaPagina(estado, 0).flatMap(({ corte, linea }) => (corte ? [linea] : []))).toEqual([6]);
  });
});

it('la marca baja con la lectura y vuelve arriba en tres saltos', () => {
  const filas = Array.from({ length: 16 }, (_, turno) => filaDelHaz({ ...motor.iniciar(DIRECTO), turno }));
  expect(filas.map(({ fila }) => fila)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 7, 4, 0, 0]);
  expect(filas.map(({ vuelve }) => vuelve).indexOf(true)).toBe(12);
});

describe('lo que viaja', () => {
  it('lo escrito sale del programa y lo leído, de la página que se ve', () => {
    const { sucesos, anterior } = paso(DIRECTO, 4);
    expect(viajes({ sucesos, anterior })).toEqual([
      { desde: 'programa', hacia: 'pagina-0/linea-0', que: '72 bytes', tramo: [0, 0.5] },
      { desde: 'pagina-0/linea-4', hacia: 'pantalla/linea-4', que: 'línea 4', tramo: [0.5, 1] },
    ]);
    expect(recienEscritas(sucesos, anterior)).toEqual({ pagina: 0, primera: 0, ultima: 2 });
  });

  it('si la página cambia en el acto, la línea ya sale de la otra', () => {
    const { sucesos, anterior } = paso({ ...DIRECTO, manera: 'paginas-sin-esperar' }, 7);
    expect(viajes({ sucesos, anterior }).map(({ desde }) => desde)).toEqual(['programa', 'pagina-1/linea-7']);
  });

  it('con rectángulos sucios se copia desde la RAM', () => {
    const { sucesos, anterior } = paso({ ...DIRECTO, manera: 'sucios' }, 4);
    expect(viajes({ sucesos, anterior })[0]).toMatchObject({ desde: 'ram', hacia: 'pagina-0/linea-2' });
  });

  it('mientras el monitor vuelve arriba no se lee nada', () => {
    const { sucesos, anterior } = paso(DIRECTO, 12);
    expect(viajes({ sucesos, anterior })).toEqual([
      expect.objectContaining({ desde: 'programa', hacia: 'pagina-0/linea-0' }),
    ]);
  });
});
