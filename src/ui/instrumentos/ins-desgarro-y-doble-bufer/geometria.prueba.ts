import { describe, expect, it } from 'vitest';
import { mesaDelHaz } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-desgarro-y-doble-bufer/motor.ts';
import { enElMonitor, enLaPagina, filaDelHaz, recienEscritas, trozoDe, viajes } from './geometria.ts';

const { motor } = mesaDelHaz;

/** El paso que se da en ese turno, con lo que había antes. */
function paso(configuracion: Configuracion, turno: number) {
  let anterior: Estado = motor.iniciar(configuracion);
  for (let i = 0; i < turno; i++) anterior = motor.reducir(anterior, { tipo: 'turno' }).estado;
  return { anterior, ...motor.reducir(anterior, { tipo: 'turno' }) };
}

const DIRECTO: Configuracion = { manera: 'directo', rapidez: 3, cuentas: 3 };

describe('lo que se ve en el monitor', () => {
  it('debajo de la lectura sigue la imagen anterior', () => {
    const { estado } = paso(DIRECTO, 12);
    const renglones = enElMonitor(estado);
    expect(renglones.flatMap(({ vieja, linea }) => (vieja ? [linea] : []))).toEqual([3, 4, 5, 6, 7]);
    expect(renglones[6]?.figura).toBe(estado.ultima?.lineas[6]);
  });

  it('en la primera imagen no hay nada debajo', () => {
    expect(enElMonitor(motor.iniciar(DIRECTO)).every(({ figura }) => figura === null)).toBe(true);
  });

  it('el corte se marca en la línea en la que la figura cambia de columna', () => {
    const { estado } = paso(DIRECTO, 7);
    expect(enElMonitor(estado).flatMap(({ corte, linea }) => (corte ? [linea] : []))).toEqual([4]);
  });

  it('en una página a medio escribir también se ve por dónde va', () => {
    const { estado } = paso(DIRECTO, 3);
    expect(enLaPagina(estado, 0).flatMap(({ corte, linea }) => (corte ? [linea] : []))).toEqual([3]);
  });
});

it('la marca baja con la lectura y vuelve arriba en dos saltos', () => {
  const filas = Array.from({ length: 11 }, (_, turno) => filaDelHaz({ ...motor.iniciar(DIRECTO), turno }));
  expect(filas.map(({ fila }) => fila)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 4, 0, 0]);
  expect(filas.map(({ vuelve }) => vuelve).indexOf(true)).toBe(8);
});

describe('lo que viaja', () => {
  it('lo escrito sale del programa y lo leído, de la página que se ve', () => {
    const { sucesos, anterior } = paso(DIRECTO, 3);
    expect(viajes({ sucesos, anterior })).toEqual([
      { desde: 'programa', hacia: 'pagina-0/linea-0', que: '72 bytes', tramo: [0, 0.5] },
      { desde: 'pagina-0/linea-3', hacia: 'pantalla/linea-3', que: 'línea 3', tramo: [0.5, 1] },
    ]);
    expect(recienEscritas(sucesos, anterior)).toEqual({ pagina: 0, primera: 0, ultima: 2 });
  });

  it('si la página cambia en el acto, la línea ya sale de la otra', () => {
    const { sucesos, anterior } = paso({ ...DIRECTO, manera: 'paginas-sin-esperar' }, 5);
    expect(viajes({ sucesos, anterior }).map(({ desde }) => desde)).toEqual(['programa', 'pagina-1/linea-5']);
  });

  it('con rectángulos sucios se copia desde la RAM', () => {
    const { sucesos, anterior } = paso({ ...DIRECTO, manera: 'sucios' }, 3);
    expect(viajes({ sucesos, anterior })[0]).toMatchObject({ desde: 'ram', hacia: 'pagina-0/linea-1' });
  });

  it('mientras el monitor vuelve arriba no se lee nada', () => {
    const { sucesos, anterior } = paso({ ...DIRECTO, cuentas: 6 }, 8);
    expect(viajes({ sucesos, anterior })).toEqual([
      expect.objectContaining({ desde: 'programa', hacia: 'pagina-0/linea-6' }),
    ]);
  });
});

it('los trozos de la cometa encajan: cada uno acaba con el ancho con el que empieza el siguiente', () => {
  for (const linea of [1, 2, 3, 4, 5]) expect(trozoDe(linea).abajo).toBe(trozoDe(linea + 1).arriba);
  expect([trozoDe(1).arriba, trozoDe(6).abajo]).toEqual([0, 0]);
});
