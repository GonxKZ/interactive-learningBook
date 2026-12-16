import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { anclaDe, direccionDe, esNombreDeApartado } from './direcciones.ts';

const nombres = fc.stringMatching(/^[a-z][a-z0-9]{0,8}(-[a-z0-9]{1,8}){0,2}$/u);

describe('direcciones', () => {
  it('cada clase de elemento tiene su sitio', () => {
    const casos: readonly (readonly [Elemento, string])[] = [
      ['capitulo:memoria-virtual', '/libro/memoria-virtual/'],
      ['seccion:memoria-virtual#dos-niveles', '/libro/memoria-virtual/#dos-niveles'],
      ['prediccion:memoria-virtual/cuantos-viajes', '/libro/memoria-virtual/#prediccion-cuantos-viajes'],
      ['ejercicio:memoria-virtual/a-mano', '/libro/memoria-virtual/#ejercicio-a-mano'],
      ['ejemplo:memoria-virtual/saltos', '/libro/memoria-virtual/#ejemplo-saltos'],
      ['medicion:memoria-virtual/saltos', '/libro/memoria-virtual/#medicion-saltos'],
      ['termino:tlb', '/glosario/tlb/'],
      ['lamina:lam-cpu', '/laminas/lam-cpu/'],
      ['pieza:lam-cpu#l1d', '/laminas/lam-cpu/#l1d'],
      ['pieza:dis-static#tipo', '/laminas/dis-static/#tipo'],
      ['pieza:lab07#obj-7', '/laboratorios/lab07/#obj-7'],
      ['pieza:ins-tlb#entrada-3', '/laboratorios/ins-tlb/#entrada-3'],
      ['capitulo:ins-tlb', '/libro/ins-tlb/'],
      ['diseccion:dis-static', '/laminas/dis-static/'],
      ['ecuacion:ec-amdahl', '/formulas/ec-amdahl/'],
      ['secuencia:sec-raft', '/secuencias/sec-raft/'],
      ['rayosx:rx-mmap', '/rayos-x/rx-mmap/'],
      ['laboratorio:lab02', '/laboratorios/lab02/'],
      ['instrumento:ins-semaforo', '/laboratorios/ins-semaforo/'],
      ['mito:8', '/mitos/8/'],
      ['hito:ms-1962', '/historia/ms-1962/'],
      ['hiperarista:he-memoria', '/historia/temas/he-memoria/'],
      ['ruta:track-01', '/rutas/track-01/'],
      ['recurso:03-ostep', '/biblioteca/03-ostep/'],
      ['carpeta:03_sistema_operativo', '/biblioteca/carpetas/03_sistema_operativo/'],
    ];
    for (const [elemento, direccion] of casos) expect(direccionDe(elemento)).toBe(direccion);
    expect(new Set(casos.map(([elemento]) => elemento.split(':')[0]))).toEqual(new Set(CLASES_DE_ELEMENTO));
  });

  it('el sitio puede publicarse dentro de una carpeta', () => {
    expect(direccionDe('termino:tlb', '/interactive-learningBook/')).toBe(
      '/interactive-learningBook/glosario/tlb/',
    );
  });

  test.prop([nombres, nombres])('el ancla de la dirección es la del elemento', (capitulo, nombre) => {
    for (const elemento of [
      `seccion:${capitulo}#${nombre}`,
      `prediccion:${capitulo}/${nombre}`,
      `ejemplo:${capitulo}/${nombre}`,
    ] as const) {
      const ancla = anclaDe(elemento);
      expect(ancla).not.toBeNull();
      expect(direccionDe(elemento)).toBe(`/libro/${capitulo}/#${ancla ?? ''}`);
    }
    expect(anclaDe(`capitulo:${capitulo}`)).toBeNull();
  });

  test.prop([nombres, nombres, nombres])(
    'un ejercicio, un ejemplo y un apartado con el mismo nombre no chocan en la misma página',
    (capitulo, nombre, apartado) => {
      const anclas = (['ejemplo', 'medicion', 'prediccion', 'ejercicio'] as const).map((clase) =>
        anclaDe(`${clase}:${capitulo}/${nombre}`),
      );
      expect(new Set(anclas).size).toBe(4);
      for (const ancla of anclas) expect(esNombreDeApartado(ancla ?? '')).toBe(false);
      if (esNombreDeApartado(apartado)) {
        expect(anclas).not.toContain(anclaDe(`seccion:${capitulo}#${apartado}`));
      }
    },
  );

  it('un apartado solo tiene prohibido parecer algo incrustado', () => {
    for (const bueno of ['copia-en-escritura', 'ejemplos', 'ejemplo', 'un-ejemplo-mas']) {
      expect(esNombreDeApartado(bueno)).toBe(true);
    }
    for (const malo of ['ejemplo-saltos', 'medicion-uno', 'prediccion-a', 'ejercicio-1']) {
      expect(esNombreDeApartado(malo)).toBe(false);
    }
  });
});
