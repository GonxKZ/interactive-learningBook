import { describe, expect, it } from 'vitest';
import { caja, elemento, instantanea } from '../_pruebas/fabrica.ts';
import { desbordes } from './desbordes.ts';

describe('desplazamiento horizontal', () => {
  it('la página más ancha que la ventana, con los culpables', () => {
    const defectos = desbordes(
      instantanea({
        ventana: { ancho: 320, alto: 640 },
        documento: { ancho: 412.3, alto: 2000 },
        elementos: [elemento('pre', { caja: caja(0, 100, 412.3, 200) })],
        desbordan: [{ elemento: 0, izquierda: 0, derecha: 92.3, pinta: true }],
      }),
    );
    expect(defectos).toEqual([
      {
        clase: 'desborde',
        mensaje:
          'La página mide 412,3 px de ancho en una ventana de 320 px. Sobresale pre: 92,3 px por la derecha',
        implicados: [{ elemento: 0, selector: 'pre', descripcion: 'pre', caja: caja(0, 100, 412.3, 200) }],
      },
    ]);
  });

  it('si la página recorta lo que sobra, lo que sobresale queda cortado sin poder verse', () => {
    const defectos = desbordes(
      instantanea({
        ventana: { ancho: 320, alto: 640 },
        documento: { ancho: 320, alto: 2000 },
        elementos: [elemento('table', { caja: caja(0, 100, 380, 200) }), elemento('p.corrido')],
        desbordan: [
          { elemento: 0, izquierda: 0, derecha: 60, pinta: true },
          // Una caja sin fondo ni borde: lo único visible es su texto, y de eso se encarga `recortes`.
          { elemento: 1, izquierda: 0, derecha: 80, pinta: false },
        ],
      }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['fuera-de-ventana', 'table queda cortado por el borde de la ventana: 60 px por la derecha'],
    ]);
  });

  it('medio píxel de redondeo no es un desborde', () => {
    expect(desbordes(instantanea({ documento: { ancho: 1000.4, alto: 800 } }))).toEqual([]);
  });

  it('nombra como mucho cinco culpables', () => {
    const elementos = Array.from({ length: 7 }, (_, i) => elemento(`#e${i}`));
    const desbordan = elementos.map((_, i) => ({
      elemento: i,
      izquierda: 0,
      derecha: 10 + i,
      pinta: i % 2 === 0,
    }));
    const [defecto] = desbordes(instantanea({ documento: { ancho: 1020, alto: 800 }, elementos, desbordan }));
    expect(defecto?.implicados).toHaveLength(5);
    expect(defecto?.mensaje).toMatch(/y 2 más$/u);
  });
});

describe('paneles fuera de la ventana', () => {
  it('una ficha abierta que no cabe', () => {
    const defectos = desbordes(
      instantanea({
        elementos: [elemento('#ficha', { caja: caja(700, 500, 400, 400) })],
        capaSuperior: [{ elemento: 0, fijo: true }],
      }),
    );
    expect(defectos.map(({ clase, mensaje }) => [clase, mensaje])).toEqual([
      ['fuera-de-ventana', '#ficha se sale de la ventana: 100 px por la derecha y 100 px por abajo'],
    ]);
  });

  it('una barra fija que sobresale por arriba', () => {
    const defectos = desbordes(
      instantanea({
        elementos: [elemento('header', { caja: caja(0, -20, 1000, 60) })],
        fijos: [{ elemento: 0, zonas: [], desde: 0, hasta: null }],
      }),
    );
    expect(defectos.map(({ mensaje }) => mensaje)).toEqual([
      'header se sale de la ventana: 20 px por arriba',
    ]);
  });

  it('lo pegajoso solo va con la ventana mientras está pegado', () => {
    const aMedias = (y: number, { desde, hasta }: { readonly desde: number; readonly hasta: number }) =>
      desbordes(
        instantanea({
          documento: { ancho: 1000, alto: 3000 },
          desplazamiento: { x: 0, y },
          // Le quedan 20 px por debajo de la ventana.
          elementos: [elemento('#cuenta', { caja: caja(0, y + 760, 300, 60) })],
          fijos: [{ elemento: 0, zonas: [], desde, hasta }],
        }),
      ).map(({ mensaje }) => mensaje);
    // Aún no ha llegado arriba, y después ya se ha acabado su contenedor: va con el texto, y se ve entero al bajar.
    expect(aMedias(0, { desde: 760, hasta: 900 })).toEqual([]);
    expect(aMedias(1000, { desde: 760, hasta: 900 })).toEqual([]);
    expect(aMedias(800, { desde: 760, hasta: 900 })).toEqual([
      '#cuenta se sale de la ventana: 20 px por abajo',
    ]);
  });

  it('lo fijo se mide en la ventana, aunque el documento esté desplazado', () => {
    const defectos = desbordes(
      instantanea({
        desplazamiento: { x: 0, y: 1500 },
        elementos: [elemento('#ficha', { caja: caja(600, 1500, 400, 700) })],
        capaSuperior: [{ elemento: 0, fijo: true }],
      }),
    );
    expect(defectos).toEqual([]);
  });

  it('lo que está fuera del todo está escondido a propósito', () => {
    const defectos = desbordes(
      instantanea({
        elementos: [elemento('#cajon', { caja: caja(-320, 0, 320, 800) })],
        capaSuperior: [{ elemento: 0, fijo: true }],
      }),
    );
    expect(defectos).toEqual([]);
  });

  it('una ficha que va con el documento puede quedar por debajo de la ventana, no fuera del documento', () => {
    const base = { documento: { ancho: 1000, alto: 3000 }, desplazamiento: { x: 0, y: 0 } };
    const abajo = desbordes(
      instantanea({
        ...base,
        elementos: [elemento('#ficha', { caja: caja(100, 1200, 300, 300) })],
        capaSuperior: [{ elemento: 0, fijo: false }],
      }),
    );
    expect(abajo).toEqual([]);
    const fuera = desbordes(
      instantanea({
        ...base,
        elementos: [elemento('#ficha', { caja: caja(800, 2900, 300, 300) })],
        capaSuperior: [{ elemento: 0, fijo: false }],
      }),
    );
    expect(fuera.map(({ mensaje }) => mensaje)).toEqual([
      '#ficha se sale del documento: 100 px por la derecha y 200 px por abajo',
    ]);
  });

  it('lo que cabe con un píxel de margen no se avisa', () => {
    const defectos = desbordes(
      instantanea({
        elementos: [elemento('#ficha', { caja: caja(600, 0, 400.6, 800.9) })],
        capaSuperior: [{ elemento: 0, fijo: true }],
      }),
    );
    expect(defectos).toEqual([]);
  });
});
