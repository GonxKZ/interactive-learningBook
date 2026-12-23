import { describe, expect, it } from 'vitest';
import { construir, siguienteEn, UNIVERSO } from './arbol.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function acabar(configuracion: Configuracion) {
  let estado: Estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  const tocadas: (readonly string[])[] = [];
  for (;;) {
    const accion = motor.siguiente(estado);
    if (accion === null) return { estado, textos, tocadas };
    const tras = motor.reducir(estado, accion);
    estado = tras.estado;
    for (const suceso of tras.sucesos) {
      const { texto, piezas = [] } = motor.narrar(suceso);
      textos.push(texto);
      tocadas.push(piezas);
    }
  }
}

describe('el árbol', () => {
  it('con cualquier conjunto dice el siguiente, y por tres árboles como mucho', () => {
    let masLarga = 0;
    for (let cuales = 0; cuales < 2 ** UNIVERSO; cuales += 1) {
      const numeros = Array.from({ length: UNIVERSO }, (_, x) => x).filter((x) => (cuales >> x) % 2 === 1);
      const arbol = construir(numeros);
      const x = cuales % UNIVERSO;
      const { sale, visitas } = siguienteEn(arbol, x);
      if (sale !== (numeros.find((otro) => otro > x) ?? null)) throw new Error(`${numeros.join()}, ${x}`);
      masLarga = Math.max(masLarga, visitas.length);
    }
    expect(masLarga).toBe(3);
  });

  it('el menor no baja a ningún grupo', () => {
    const arbol = construir([2, 3, 4, 14]);
    expect(arbol).toMatchObject({ menor: 2, mayor: 14 });
    expect([...(arbol?.grupos ?? [])].map(([grupo, { menor, mayor }]) => [grupo, menor, mayor])).toEqual([
      [0, 3, 3],
      [1, 0, 0],
      [3, 2, 2],
    ]);
    expect(arbol?.resumen).toMatchObject({ menor: 0, mayor: 3 });
    expect(construir([])).toBeNull();
  });
});

describe('lo que se cuenta', () => {
  it('cuando está en otro grupo, se pregunta al resumen', () => {
    const { textos, tocadas } = acabar({ forma: 'arbol', numeros: [2, 3, 4, 14], x: 4 });
    expect(textos).toEqual([
      'El 4 es el 0 del grupo 1. En ese grupo no queda nadie detrás. Se le pregunta al resumen cuál es el siguiente grupo con algo.',
      'El resumen es otro árbol igual, para números de dos bits. Se busca lo que va detrás del grupo 1 partiéndolo otra vez.',
      'Queda un árbol de un bit, con solo dos números. Ahí el siguiente es el 1.',
      'Detrás del 4 va el 14. Se ha mirado en 3 árboles.',
    ]);
    expect(tocadas.map(([primera]) => primera)).toEqual(['raiz', 'resumen', 'resumen', 'cuenta']);
  });

  it('cuando está en el suyo, se baja', () => {
    const { textos } = acabar({ forma: 'arbol', numeros: [1, 2, 8, 9, 11, 14], x: 9 });
    expect(textos[0]).toBe(
      'El 9 es el 1 del grupo 2. El mayor de su grupo va detrás de él, así que el siguiente está ahí. Se baja al grupo 2.',
    );
    expect(textos.at(-1)).toBe('Detrás del 9 va el 11. Se ha mirado en 3 árboles.');
  });

  it.each([
    [[5, 9], 2, 'El menor de todos es el 5, que ya va detrás del 2. No hace falta bajar.'],
    [[5, 9], 9, 'El mayor de todos es el 9. Detrás del 9 no hay nadie, y se sabe sin bajar.'],
    [[], 9, 'El árbol no tiene ningún número.'],
  ])('con %j y buscando el que sigue al %i basta con el primer árbol', (numeros, x, texto) => {
    expect(acabar({ forma: 'arbol', numeros, x }).textos[0]).toBe(texto);
  });

  it('a veces basta con el menor del grupo', () => {
    const { textos } = acabar({ forma: 'arbol', numeros: [0, 6, 7], x: 4 });
    expect(textos[1]).toBe('El grupo 1 tiene como menor el 2, y ya va detrás del 0 de dentro. Es ese.');
  });

  it('el array va casilla a casilla', () => {
    const { textos } = acabar({ forma: 'array', numeros: [2, 5], x: 2 });
    expect(textos).toEqual([
      'La casilla 3 está vacía.',
      'La casilla 4 está vacía.',
      'La casilla 5 tiene el siguiente.',
      'Detrás del 2 va el 5. Se ha mirado en 3 casillas.',
    ]);
    expect(acabar({ forma: 'array', numeros: [2], x: 14 }).textos.at(-1)).toBe(
      'Detrás del 14 no hay ninguno. Se ha mirado en 1 casilla.',
    );
  });
});

describe('lo que hace el lector', () => {
  const inicial = motor.iniciar({ forma: 'arbol', numeros: [3, 5, 6, 12], x: 6 });

  it('meter y sacar vuelven a empezar la búsqueda', () => {
    const con = motor.reducir(inicial, { tipo: 'meter', x: 7 });
    expect(con.estado).toMatchObject({ numeros: [3, 5, 6, 7, 12], sale: 7, hechas: 0 });
    expect(con.sucesos.map((suceso) => motor.narrar(suceso))).toEqual([
      { texto: 'Entra el 7, y la búsqueda vuelve a empezar.', piezas: ['grupo-1'] },
    ]);
    const sin = motor.reducir(con.estado, { tipo: 'sacar', x: 7 });
    expect(sin.estado).toEqual(inicial);
  });

  it('meter el que está y sacar el que no está no hacen nada', () => {
    const decir = (tipo: 'meter' | 'sacar', x: number) => {
      const { estado, sucesos } = motor.reducir(inicial, { tipo, x });
      expect(estado).toEqual(inicial);
      return sucesos.map((suceso) => motor.narrar(suceso).texto).join('');
    };
    expect(decir('meter', 5)).toBe('El 5 ya estaba.');
    expect(decir('sacar', 4)).toBe('El 4 no estaba.');
  });

  it('se puede buscar el siguiente de otro', () => {
    const tras = motor.reducir(inicial, { tipo: 'buscar', x: 0 });
    expect(tras.estado).toMatchObject({ x: 0, sale: 3 });
    expect(tras.estado.miradas).toHaveLength(1);
  });

  it('cada pieza dice lo suyo', () => {
    expect(motor.piezas(inicial)).toHaveLength(7);
    expect(motor.examinar(inicial, 'raiz')?.valor).toBe('el menor es el 3 y el mayor, el 12');
    expect(motor.examinar(inicial, 'resumen')?.valor).toBe('hay algo en los grupos 1 y 3');
    expect(motor.examinar(inicial, 'grupo-0')?.valor).toBe('vacío');
    expect(motor.examinar(inicial, 'grupo-1')?.valor).toBe('5 y 6');
    expect(motor.examinar(inicial, 'cuenta')?.valor).toBe('el que va detrás del 6, 0 árboles');
    expect(motor.examinar(inicial, 'array')).toBeNull();
    const array = motor.iniciar({ forma: 'array', numeros: [], x: 3 });
    expect(motor.examinar(array, 'array')?.valor).toBe('todas vacías');
    expect(motor.examinar(array, 'raiz')).toBeNull();
    const vacio = motor.iniciar({ forma: 'arbol', numeros: [], x: 3 });
    expect(motor.examinar(vacio, 'raiz')?.valor).toBe('vacío');
    expect(motor.examinar(vacio, 'resumen')?.valor).toBe('todos los grupos están vacíos');
  });
});
