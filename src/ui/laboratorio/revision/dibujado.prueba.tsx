import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { leerDibujo } from './dibujado.ts';

const enLimpio = (html: string) =>
  leerDibujo(html).map(({ etiqueta, atributos, texto }) => [etiqueta, Object.fromEntries(atributos), texto]);

describe('leer lo que ha dibujado una vista', () => {
  it('da cada elemento con sus atributos y todo el texto que lleva dentro', () => {
    const html = renderToStaticMarkup(
      <div data-pieza="hilo-1" data-cambiada="">
        copia <b>42</b>
        <br />
        <svg viewBox="0 0 1 1">
          <path d="M0 0" />
        </svg>
        fin
      </div>,
    );
    expect(enLimpio(html)).toEqual([
      ['div', { 'data-pieza': 'hilo-1', 'data-cambiada': '' }, 'copia 42fin'],
      ['b', {}, '42'],
      ['br', {}, ''],
      ['svg', { viewBox: '0 0 1 1' }, ''],
      ['path', { d: 'M0 0' }, ''],
    ]);
  });

  it('dice en qué pieza está cada elemento y si empieza por un texto', () => {
    const html = renderToStaticMarkup(
      <div data-pieza="hilo">
        copia <b>4</b>
        <p data-pieza="hilo/copia">
          <b>
            <i>5</i> cinco
          </b>
        </p>
        <i />
      </div>,
    );
    expect(
      leerDibujo(html).map((uno) => [uno.etiqueta, uno.pieza, uno.dentroDe, uno.empiezaPorTexto]),
    ).toEqual([
      ['div', 'hilo', null, true],
      ['b', 'hilo', 'hilo', true],
      ['p', 'hilo/copia', 'hilo', false],
      ['b', 'hilo/copia', 'hilo/copia', false],
      ['i', 'hilo/copia', 'hilo/copia', true],
      ['i', 'hilo', 'hilo', false],
    ]);
    expect(leerDibujo('<b>suelto</b>')).toMatchObject([{ pieza: null, dentroDe: null }]);
  });

  it('sabe si una pieza está dibujada de otra manera, sin contar las que tiene dentro', () => {
    const comoEsta = (que: {
      fuera?: string;
      clase?: string;
      dato?: number;
      hueco?: boolean;
      dentro?: number;
    }) =>
      leerDibujo(
        renderToStaticMarkup(
          <div className={que.fuera}>
            {que.hueco === true && <i />}
            <p data-pieza="hilo" className={que.clase}>
              copia <b>{que.dato ?? 0}</b>
              <i data-pieza="hilo/copia">{que.dentro ?? 0}</i>
            </p>
          </div>,
        ),
      ).find(({ atributos }) => atributos.get('data-pieza') === 'hilo')?.suDibujo;
    expect(comoEsta({})).toBe(comoEsta({ dentro: 1 }));
    for (const otra of [{ dato: 1 }, { clase: 'escrita' }, { fuera: 'lleno' }, { hueco: true }]) {
      expect(comoEsta(otra), JSON.stringify(otra)).not.toBe(comoEsta({}));
    }
    expect(leerDibujo('<b>suelto</b>')).toMatchObject([{ suDibujo: '' }]);
  });

  it('deshace lo que React escribe con entidades, también dentro de un atributo', () => {
    const texto = `a > b && c < "d" 'e' &amp;`;
    const html = renderToStaticMarkup(<p title={texto}>{texto}</p>);
    expect(enLimpio(html)).toEqual([['p', { title: texto }, texto]]);
  });

  it('se repone de una etiqueta sin cerrar que venga en un HTML ya hecho', () => {
    expect(enLimpio('<p><i>uno<br>dos</p><!-- nota --><p>tres</p>')).toEqual([
      ['p', {}, 'unodos'],
      ['i', {}, 'unodos'],
      ['br', {}, ''],
      ['p', {}, 'tres'],
    ]);
  });
});
