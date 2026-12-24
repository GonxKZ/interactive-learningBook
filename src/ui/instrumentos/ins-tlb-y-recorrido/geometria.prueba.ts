import { describe, expect, it } from 'vitest';
import { mesaDeLaTlb } from '#dominio/instrumentos/ins-tlb-y-recorrido/instrumento.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-tlb-y-recorrido/motor.ts';
import { ajustes } from './ajustes.ts';
import { elBucle, elSiguienteEnSalir, paginasDibujadas, porRenglon } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

const { motor, escenarios } = mesaDeLaTlb;

function escena(id: string, historia: 0 | 1 = 0): Configuracion {
  const suya = escenarios.find((una) => una.id === id);
  const configuracion = historia === 0 ? suya?.configuracion : suya?.comparar?.configuracion;
  if (configuracion === undefined) throw new Error(`no hay ninguna escena «${id}»`);
  return configuracion;
}

const pasos = (configuracion: Configuracion, cuantos = Number.POSITIVE_INFINITY): Estado => {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < cuantos; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
};

const sinTraduccion = (estado: Estado): readonly number[] =>
  paginasDibujadas(estado).flatMap(({ pagina, hueco }) => (hueco === null ? [pagina] : []));
const laQueViene = (estado: Estado): number | undefined =>
  paginasDibujadas(estado).find(({ viene }) => viene)?.pagina;

describe('las páginas', () => {
  it('con una de más, la que viene es siempre la única que no tiene traducción', () => {
    const nueve = escena('una-pagina-de-mas');
    for (let paso = 9; paso < 36; paso += 1) {
      const estado = pasos(nueve, paso);
      expect(sinTraduccion(estado)).toEqual([laQueViene(estado)]);
    }
    expect(laQueViene(pasos(nueve))).toBeUndefined();
  });

  it('cada una guarda lo que ha costado cada lectura y lo que le queda', () => {
    const ver = (estado: Estado, pagina: number) => {
      const suya = paginasDibujadas(estado)[pagina];
      return [suya?.barras.map(({ falla, cuantas }) => (falla ? -cuantas : cuantas)), suya?.faltan];
    };
    expect(ver(pasos(escena('seguido'), 1), 0)).toEqual([[-1], 1023]);
    expect(ver(pasos(escena('seguido'), 2), 0)).toEqual([[-1, 1023], 0]);
    expect(ver(pasos(escena('seguido'), 2), 1)).toEqual([[], 1024]);
    expect(ver(pasos(escena('filas-y-columnas')), 3)).toEqual([[-1, -1, -1, -1], 0]);
    expect(ver(pasos(escena('filas-y-columnas', 1)), 3)).toEqual([[-1, 3], 0]);
  });

  it('las barras suman lo mismo que la cuenta', () => {
    for (const escenario of escenarios) {
      const estado = pasos(escenario.configuracion, 20);
      const barras = paginasDibujadas(estado).flatMap((pagina) => pagina.barras);
      const suma = (cuales: typeof barras): number =>
        cuales.reduce((total, { cuantas }) => total + cuantas, 0);
      expect(suma(barras)).toBe(estado.hechos);
      expect(suma(barras.filter(({ falla }) => falla))).toBe(estado.fallos);
    }
  });

  it('se señala la que se acaba de leer', () => {
    const leyendo = (estado: Estado) => paginasDibujadas(estado).filter(({ leyendo: si }) => si);
    expect(leyendo(pasos(escena('libre'), 0))).toEqual([]);
    expect(leyendo(pasos(escena('libre'), 3)).map(({ pagina }) => pagina)).toEqual([2]);
  });
});

describe('la siguiente en salir', () => {
  it('es la que el motor echa después', () => {
    const nueve = escena('una-pagina-de-mas');
    for (let paso = 8; paso < 35; paso += 1) {
      const estado = pasos(nueve, paso);
      const { sucesos } = motor.reducir(estado, { tipo: 'leer' });
      const apunta = sucesos.find(({ tipo }) => tipo === 'apunta');
      if (apunta?.tipo === 'apunta') expect(elSiguienteEnSalir(estado)).toBe(apunta.hueco);
    }
  });

  it('no se sabe si queda sitio o si se elige al azar', () => {
    expect(elSiguienteEnSalir(pasos(escena('una-pagina-de-mas'), 7))).toBeNull();
    expect(elSiguienteEnSalir(pasos(escena('una-pagina-de-mas', 1), 12))).toBeNull();
  });
});

describe('cómo se reparte', () => {
  it.each([
    [1, 1],
    [8, 8],
    [9, 5],
    [12, 6],
    [16, 8],
  ])('%i cosas, a %i por renglón', (cuantas, caben) => {
    expect(porRenglon(cuantas)).toBe(caben);
  });

  it('el bucle se escribe como en C, y por columnas cambia el orden de los dos', () => {
    expect(elBucle(escena('seguido'))).toEqual(['for (i = 0; i < 8192; i += 1)', 's += v[i];']);
    const columnas = elBucle(escena('filas-y-columnas'));
    expect(columnas).toEqual(['for (c = 0; c < 4; c++)', 'for (f = 0; f < 16; f++)', 's += a[f][c];']);
    expect(elBucle(escena('filas-y-columnas', 1))).toEqual([columnas[1], columnas[0], columnas[2]]);
  });
});

describe('lo que se mueve', () => {
  const recorrido = (estado: Estado, accion: Accion): readonly string[] => {
    const paso = motor.reducir(estado, accion);
    for (const { desde, hacia } of viajes(paso)) {
      expect(motor.examinar(estado, desde)).not.toBeNull();
      expect(motor.examinar(paso.estado, hacia)).not.toBeNull();
    }
    return viajes(paso).map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`);
  };

  it('un acierto va derecho a los datos, y un fallo pasa antes por las tablas', () => {
    const una = pasos({ ...escena('libre'), recorrido: { ...unaPagina } }, 1);
    expect(recorrido(una, { tipo: 'leer' })).toEqual([
      'direccion/pagina → tlb/hueco-1: 0',
      'tlb/hueco-1 → pagina-0: 37',
    ]);
    expect(recorrido(motor.iniciar(escena('libre')), { tipo: 'leer' })).toEqual([
      'direccion/pagina → tablas: 0',
      'tablas → tlb/hueco-1: 37',
      'tlb/hueco-1 → pagina-0: 37',
    ]);
  });

  it('los que aciertan detrás de un fallo no buscan nada', () => {
    expect(recorrido(motor.iniciar(escena('seguido')), { tipo: 'seguir' })).toHaveLength(3);
  });

  it('al vaciar no se mueve nada', () => {
    expect(recorrido(pasos(escena('libre'), 3), { tipo: 'vaciar' })).toEqual([]);
  });
});

const unaPagina = { forma: 'array', enteros: 1024, paso: 256, vueltas: 1 } as const;

describe('lo que puede hacer el lector', () => {
  it('vaciar e invalidar, si hay algo que borrar', () => {
    const libre = escena('libre');
    expect(accionesDelLector(pasos(libre, 0))).toEqual([]);
    const dos = pasos(libre, 2);
    expect(accionesDelLector(dos)).toEqual([{ tipo: 'vaciar' }, { tipo: 'invalidar', pagina: 1 }]);
    const sinLaUltima = motor.reducir(dos, { tipo: 'invalidar', pagina: 1 }).estado;
    expect(accionesDelLector(sinLaUltima)).toEqual([{ tipo: 'vaciar' }]);
  });
});

describe('los ajustes', () => {
  const de = (id: string) => {
    const ajuste = ajustes.find((uno) => uno.id === id);
    if (ajuste === undefined) throw new Error(`no hay ningún ajuste «${id}»`);
    return ajuste;
  };
  const elegir = (id: string, configuracion: Configuracion, valor: string): Configuracion => {
    const ajuste = de(id);
    if (ajuste.clase !== 'elegir') throw new Error(`«${id}» no se elige`);
    const nueva = ajuste.poner(configuracion, valor);
    expect(ajuste.leer(nueva)).toBe(valor);
    return nueva;
  };
  const poner = (id: string, configuracion: Configuracion, valor: number): Configuracion => {
    const ajuste = de(id);
    if (ajuste.clase !== 'numero') throw new Error(`«${id}» no es un número`);
    const nueva = ajuste.poner(configuracion, valor);
    expect(ajuste.leer(nueva)).toBe(valor);
    return nueva;
  };
  const cuales = (configuracion: Configuracion): readonly string[] =>
    ajustes.filter(({ disponible }) => disponible?.(configuracion) ?? true).map(({ id }) => id);
  const libre = escena('libre');

  it('solo están los que hacen algo con lo que se lee', () => {
    expect(cuales(libre)).toEqual(['huecos', 'reemplazo', 'forma', 'paginas', 'paso', 'vueltas']);
    const matriz = elegir('reemplazo', elegir('forma', libre, 'por-filas'), 'al-azar');
    expect(cuales(matriz)).toEqual(['huecos', 'reemplazo', 'semilla', 'forma', 'filas', 'columnas']);
  });

  it('al pasar de un array a una matriz se quedan las páginas, y al cambiar el orden, todo', () => {
    const matriz = elegir('forma', poner('paginas', libre, 9), 'por-columnas');
    expect(matriz.recorrido).toMatchObject({ forma: 'matriz', filas: 9, orden: 'por-columnas' });
    const tres = poner('columnas', matriz, 3);
    expect(elegir('forma', tres, 'por-filas').recorrido).toMatchObject({ filas: 9, columnas: 3 });
    expect(elegir('forma', tres, 'array').recorrido).toMatchObject({ enteros: 9 * 1024, paso: 1024 });
  });

  it('responden a las preguntas del ejercicio del capítulo', () => {
    const fallos = (configuracion: Configuracion): number => pasos(configuracion).fallos;
    const nueve = poner('vueltas', poner('paginas', libre, 9), 4);
    expect(fallos(nueve)).toBe(36);
    expect(fallos(poner('paginas', nueve, 8))).toBe(8);
    const cuatro = pasos(elegir('paso', nueve, '256'));
    expect(cuatro.fallos / cuatro.hechos).toBe(1 / 4);
    const matriz = (filas: number, orden: string): number =>
      fallos(elegir('forma', poner('filas', elegir('forma', libre, 'por-filas'), filas), orden));
    expect(matriz(8, 'por-columnas')).toBe(matriz(8, 'por-filas'));
    expect(matriz(9, 'por-columnas')).toBe(36);
  });

  it('cambian los huecos y la semilla, y el de una forma pasa a esa forma', () => {
    expect(poner('huecos', libre, 4).entradas).toBe(4);
    expect(poner('semilla', libre, 3).semilla).toBe(3);
    expect(poner('filas', libre, 3).recorrido).toMatchObject({ forma: 'matriz', filas: 3 });
    expect(poner('vueltas', elegir('forma', libre, 'por-filas'), 2).recorrido).toMatchObject({
      forma: 'array',
      enteros: 12 * 1024,
      vueltas: 2,
    });
    const paso = de('paso');
    if (paso.clase !== 'elegir') throw new Error('falta el paso');
    expect(paso.opciones.map(({ rotulo }) => rotulo)).toEqual(['Uno', '4', 'Todos, uno detrás de otro']);
  });
});
