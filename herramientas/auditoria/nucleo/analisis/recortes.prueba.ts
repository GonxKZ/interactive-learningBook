import { describe, expect, it } from 'vitest';
import { caja, elemento, instantanea, trozo } from '../_pruebas/fabrica.ts';
import { recortes } from './recortes.ts';

const elementos = [
  elemento('#rotulo'),
  elemento('#caja', { descripcion: 'div.caja', caja: caja(0, 0, 90, 30) }),
  elemento('#otro'),
];

describe('texto cortado', () => {
  it('un contenedor que recorta deja ver solo una parte', () => {
    const defectos = recortes(
      instantanea({
        elementos,
        textos: [
          trozo(0, caja(10, 10, 100, 12), {
            texto: 'Memoria virtual',
            recortes: [{ elemento: 1, caja: caja(0, 0, 90, 30) }],
          }),
        ],
      }),
    );
    expect(defectos).toEqual([
      {
        clase: 'recorte',
        mensaje: '«Memoria virtual» queda cortado por div.caja: 20 px por la derecha',
        implicados: [
          { elemento: 0, selector: '#rotulo', descripcion: '#rotulo', caja: caja(10, 10, 100, 12) },
          { elemento: 1, selector: '#caja', descripcion: 'div.caja', caja: caja(0, 0, 90, 30) },
        ],
      },
    ]);
  });

  it('dice todos los lados por los que se corta', () => {
    const [defecto] = recortes(
      instantanea({
        elementos,
        textos: [trozo(0, caja(-4, 10, 100, 30), { recortes: [{ elemento: 1, caja: caja(0, 0, 90, 30) }] })],
      }),
    );
    expect(defecto?.mensaje).toBe(
      '«texto 0» queda cortado por div.caja: 4 px por la izquierda, 6 px por la derecha y 10 px por abajo',
    );
  });

  it('del contenedor que corta se señala su caja, aunque solo recorte en un sentido', () => {
    const [defecto] = recortes(
      instantanea({
        elementos,
        textos: [
          trozo(0, caja(10, 10, 100, 12), { recortes: [{ elemento: 1, caja: caja(0, -1e7, 90, 2e7) }] }),
        ],
      }),
    );
    expect(defecto?.implicados[1]?.caja).toEqual(caja(0, 0, 90, 30));
  });

  it('lo que ya esconde un trozo que se desliza no lo corta el marco que lo rodea', () => {
    const marco = { elemento: 1, caja: caja(0, 0, 90, 30) };
    // La línea llega hasta 40 y el trozo que se desliza la deja ver hasta 26: el marco, que acaba en 30, no le quita nada.
    const linea = caja(10, 20, 50, 20);
    const textos = [trozo(0, linea, { recortes: [{ ...marco, llega: caja(10, 20, 50, 6) }] })];
    expect(recortes(instantanea({ elementos, textos }))).toEqual([]);
    const cortada = [trozo(0, linea, { recortes: [{ ...marco, llega: caja(10, 20, 50, 14) }] })];
    expect(recortes(instantanea({ elementos, textos: cortada }))[0]?.mensaje).toBe(
      '«texto 0» queda cortado por div.caja: 4 px por abajo',
    );
  });

  it('un píxel de tolerancia no es un corte, y lo que queda oculto del todo tampoco', () => {
    const por = { elemento: 1, caja: caja(0, 0, 90, 30) };
    const textos = [trozo(0, caja(10, 10, 80.8, 12), { recortes: [por] })];
    const escondidos = [{ elemento: 2, grupo: 'g2', tinta: caja(200, 10, 50, 12), texto: 'oculto', por }];
    expect(recortes(instantanea({ elementos, textos, escondidos }))).toEqual([]);
  });

  it('si un bloque asoma, sus líneas que el mismo contenedor esconde del todo también están cortadas', () => {
    const por = { elemento: 1, caja: caja(0, 0, 90, 30) };
    const textos = [trozo(0, caja(10, 10, 70, 12), { recortes: [por] })];
    const escondidos = [
      { elemento: 0, grupo: 'g0', tinta: caja(10, 40, 70, 12), texto: 'segunda línea', por },
      { elemento: 2, grupo: 'g0', tinta: caja(10, 58, 30, 12), texto: 'en cursiva', por },
      // De un bloque del que no asoma nada: escondido a propósito, como un cajón cerrado.
      { elemento: 2, grupo: 'g9', tinta: caja(10, 80, 30, 12), texto: 'cajón', por },
    ];
    expect(recortes(instantanea({ elementos, textos, escondidos })).map(({ mensaje }) => mensaje)).toEqual([
      '«segunda línea» queda cortado por div.caja: 22 px por abajo',
      '«en cursiva» queda cortado por div.caja: 40 px por abajo',
    ]);
  });

  it('las líneas de un mismo texto cortadas por el mismo contenedor dan un solo defecto', () => {
    const recorte = [{ elemento: 1, caja: caja(0, 0, 90, 100) }];
    const textos = [
      trozo(0, caja(10, 10, 100, 12), { recortes: recorte }),
      trozo(0, caja(10, 30, 110, 12), { recortes: recorte }),
    ];
    const defectos = recortes(instantanea({ elementos, textos }));
    expect(defectos).toHaveLength(1);
    expect(defectos[0]?.mensaje).toBe('«texto 0» queda cortado por div.caja: 30 px por la derecha');
  });
});

describe('texto que se sale de su caja', () => {
  it('si la propia caja lo recorta, lo que se ve no se sale: es un corte y se avisa una sola vez', () => {
    const recorte = [{ elemento: 1, caja: caja(0, 0, 90, 30) }];
    const textos = [
      trozo(0, caja(10, 10, 100, 12), { visible: caja(10, 10, 80, 12), recortes: recorte, contenedor: 1 }),
    ];
    expect(recortes(instantanea({ elementos, textos })).map(({ clase }) => clase)).toEqual(['recorte']);
  });

  it('lo que otro contenedor esconde del todo tampoco se sale de su caja', () => {
    const textos = [trozo(0, caja(60, 10, 100, 12), { visible: null, contenedor: 1 })];
    expect(recortes(instantanea({ elementos, textos }))).toEqual([]);
  });

  it('un rótulo más largo que el recuadro de color que lo contiene', () => {
    const elementosConCaja = [elemento('#rotulo'), elemento('span.etiqueta', { caja: caja(0, 0, 60, 20) })];
    const defectos = recortes(
      instantanea({
        elementos: elementosConCaja,
        textos: [trozo(0, caja(4, 4, 80, 12), { texto: 'Traducción', contenedor: 1 })],
      }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['fuera-de-caja', '«Traducción» se sale de span.etiqueta: 24 px por la derecha'],
    ]);
  });

  it('dentro de su caja, o rozándola, está bien', () => {
    const elementosConCaja = [elemento('#rotulo'), elemento('span.etiqueta', { caja: caja(0, 0, 60, 20) })];
    const textos = [trozo(0, caja(4, 4, 56.6, 16.8), { contenedor: 1 })];
    expect(recortes(instantanea({ elementos: elementosConCaja, textos }))).toEqual([]);
  });
});

describe('texto en el borde de la ventana', () => {
  it('si la página no se desplaza de lado, lo que sale de la ventana no se puede ver', () => {
    const defectos = recortes(
      instantanea({ elementos, textos: [trozo(0, caja(950, 10, 80, 12), { texto: 'Siguiente' })] }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['fuera-de-ventana', '«Siguiente» se sale de la ventana: 30 px por la derecha'],
    ]);
  });

  it('si la página se desplaza de lado, de eso ya avisa el desborde', () => {
    const defectos = recortes(
      instantanea({
        documento: { ancho: 1100, alto: 800 },
        elementos,
        textos: [trozo(0, caja(950, 10, 80, 12))],
      }),
    );
    expect(defectos).toEqual([]);
  });

  it('dentro de un contenedor con su propio desplazamiento se puede llegar a todo', () => {
    const textos = [trozo(0, caja(10, 790, 80, 20), { enCapaSuperior: true, enDesplazable: true })];
    expect(recortes(instantanea({ elementos, textos }))).toEqual([]);
  });

  it('un texto fijo o de una ficha tampoco puede salirse por abajo', () => {
    const textos = [
      trozo(0, caja(10, 790, 80, 20), { enCapaSuperior: true }),
      trozo(2, caja(10, 1790, 80, 20)),
    ];
    expect(recortes(instantanea({ elementos, textos })).map(({ mensaje }) => mensaje)).toEqual([
      '«texto 0» se sale de la ventana: 10 px por abajo',
    ]);
  });
});

describe('puntos suspensivos', () => {
  it('el texto acortado con «…» se avisa con lo que falta', () => {
    const defectos = recortes(instantanea({ elementos, elipsis: [{ elemento: 1, oculto: 37.4 }] }));
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['elipsis', 'div.caja se acorta con puntos suspensivos: faltan 37,4 px de texto'],
    ]);
  });
});
