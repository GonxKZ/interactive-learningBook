import { describe, expect, it } from 'vitest';
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { direccionDe } from '../direcciones.ts';
import { destinoDe, elementoEn } from './destino.ts';

const DE_CADA_CLASE: readonly Elemento[] = [
  'capitulo:memoria-virtual',
  'seccion:memoria-virtual#dos-niveles',
  'ejemplo:memoria-virtual/saltos',
  'medicion:memoria-virtual/saltos',
  'prediccion:memoria-virtual/cuantos',
  'ejercicio:memoria-virtual/a-mano',
  'termino:tlb',
  'lamina:lam-cpu',
  'pieza:lam-cpu#l1d',
  'diseccion:dis-static',
  'pieza:dis-static#tipo',
  'laboratorio:lab02',
  'instrumento:ins-semaforo',
  'instrumento:ins-semaforo#dos-hilos',
  'ecuacion:ec-amdahl',
  'secuencia:sec-raft',
  'rayosx:rx-mmap',
  'mito:8',
  'hito:ms-1962',
  'hiperarista:he-memoria',
  'ruta:track-01',
  'recurso:03-ostep',
  'carpeta:03_sistema_operativo',
];

describe('qué hay en una dirección', () => {
  it('lo contrario de direccionDe, en todas las clases', () => {
    for (const raiz of ['/', '/interactive-learningBook/']) {
      for (const elemento of DE_CADA_CLASE)
        expect(elementoEn(direccionDe(elemento, raiz), raiz)).toBe(elemento);
    }
    const probadas = new Set(DE_CADA_CLASE.map((elemento) => elemento.split(':')[0]));
    expect(probadas).toEqual(new Set(CLASES_DE_ELEMENTO));
  });

  it('una página que no es de nada en particular no es ningún elemento', () => {
    for (const direccion of [
      '/',
      '/buscar/',
      '/volumenes/2/',
      '/libro/',
      '/glosario/tlb',
      'https://otro.sitio/',
    ])
      expect(elementoEn(direccion)).toBeNull();
    expect(elementoEn('/glosario/tlb/', '/libro/')).toBeNull();
  });
});

describe('adónde lleva un resultado', () => {
  it('a su página, en el punto exacto', () => {
    expect(destinoDe('seccion:tlb#dentro', { raiz: '/', laminas: new Set() })).toEqual({
      tipo: 'ir',
      direccion: '/libro/tlb/#dentro',
    });
    expect(destinoDe('pieza:lam-cpu#l1d', { raiz: '/x/', laminas: new Set(['lam-tlb']) })).toEqual({
      tipo: 'ir',
      direccion: '/x/laminas/lam-cpu/#l1d',
    });
  });

  it('si la lámina está dibujada en esta página, se levanta aquí', () => {
    const aqui = { raiz: '/', laminas: new Set(['lam-cpu', 'dis-static']) };
    expect(destinoDe('pieza:lam-cpu#l1d', aqui)).toEqual({ tipo: 'levantar', lamina: 'lam-cpu' });
    expect(destinoDe('lamina:lam-cpu', aqui)).toEqual({ tipo: 'levantar', lamina: 'lam-cpu' });
    expect(destinoDe('diseccion:dis-static', aqui)).toEqual({ tipo: 'levantar', lamina: 'dis-static' });
    expect(destinoDe('termino:lam-cpu', aqui).tipo).toBe('ir');
  });
});
