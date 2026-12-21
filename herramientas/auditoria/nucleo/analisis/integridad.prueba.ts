import { describe, expect, it } from 'vitest';
import { elemento, instantanea } from '../_pruebas/fabrica.ts';
import { integridad } from './integridad.ts';

describe('integridad de lo que se pinta', () => {
  it('nombra cada contenedor vacío, imagen rota, valor imposible y referencia rota', () => {
    const defectos = integridad(
      instantanea({
        elementos: [
          elemento('figure[data-lamina]', { descripcion: 'figure' }),
          elemento('img.esquema', { descripcion: 'img «esquema.png»' }),
          elemento('path#ruta', { descripcion: 'path' }),
          elemento('use', { descripcion: 'use' }),
        ],
        vacios: [0],
        imagenesRotas: [1],
        atributosInvalidos: [{ elemento: 2, atributo: 'd', valor: 'M 0 0 L NaN 4' }],
        referenciasRotas: [{ elemento: 3, atributo: 'href', destino: 'flecha' }],
      }),
    );
    expect(
      integridad(
        instantanea({
          elementos: [elemento('span.valor', { descripcion: 'span.valor' })],
          atributosInvalidos: [{ elemento: 0, atributo: '#texto', valor: 'Latencia: [object Object]' }],
        }),
      ).map(({ clase, mensaje }) => [clase, mensaje]),
    ).toEqual([['svg-invalido', 'span.valor muestra «Latencia: [object Object]»']]);
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['vacio', 'figure está vacío: no tiene nada visible dentro'],
      ['imagen-rota', 'img «esquema.png» no se ha podido cargar'],
      ['svg-invalido', 'path tiene d="M 0 0 L NaN 4"'],
      ['referencia-rota', 'use: href apunta a #flecha, que no existe en la página'],
    ]);
  });
});
