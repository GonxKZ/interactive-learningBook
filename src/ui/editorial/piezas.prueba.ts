import { describe, expect, it } from 'vitest';
import { dejarPieza, recogerPiezas, separarPiezas } from './piezas.ts';

describe('las piezas que recoge el componente que las rodea', () => {
  it('cada <Opcion> y <Respuesta> deja una marca, y la predicción las recoge en orden', () => {
    const pagina = {};
    const uno = dejarPieza(pagina, { clase: 'opcion', contenido: 'Uno', correcta: true });
    const dos = dejarPieza(pagina, { clase: 'opcion', contenido: 'Dos', salida: 'intentos 2' });
    const respuesta = dejarPieza(pagina, { clase: 'respuesta', contenido: '<p>Porque sí.</p>' });
    expect(recogerPiezas(pagina, `\n  ${uno}\n  ${dos}\n${respuesta}\n`)).toEqual({
      piezas: [
        { clase: 'opcion', contenido: 'Uno', correcta: true },
        { clase: 'opcion', contenido: 'Dos', salida: 'intentos 2' },
        { clase: 'respuesta', contenido: '<p>Porque sí.</p>' },
      ],
      sobra: '',
    });
  });

  it('lo que no es una pieza sobra, aunque MDX la haya metido en un párrafo', () => {
    const pagina = {};
    const uno = dejarPieza(pagina, { clase: 'opcion', contenido: 'Uno' });
    expect(recogerPiezas(pagina, `<p>${uno} y texto suelto</p>`)).toEqual({
      piezas: [{ clase: 'opcion', contenido: 'Uno' }],
      sobra: 'y texto suelto',
    });
  });

  it('cada página tiene las suyas', () => {
    const marca = dejarPieza({}, { clase: 'opcion', contenido: 'Uno' });
    expect(recogerPiezas({}, marca).piezas).toEqual([]);
  });

  it('un ejercicio separa el enunciado de lo que va detrás', () => {
    const pagina = {};
    const pista = dejarPieza(pagina, { clase: 'pista', contenido: '<p>Cuenta.</p>' });
    const solucion = dejarPieza(pagina, { clase: 'solucion', contenido: '<p>Cinco.</p>' });
    expect(separarPiezas(pagina, `<p>¿Cuántos hay?</p>\n${pista}\n<p>Suelto</p>\n${solucion}\n`)).toEqual({
      antes: '<p>¿Cuántos hay?</p>',
      piezas: [
        { clase: 'pista', contenido: '<p>Cuenta.</p>' },
        { clase: 'solucion', contenido: '<p>Cinco.</p>' },
      ],
      sobra: 'Suelto',
      pegada: false,
    });
  });

  it('sin piezas, todo es enunciado', () => {
    expect(separarPiezas({}, '<p>¿Cuántos hay?</p>')).toEqual({
      antes: '<p>¿Cuántos hay?</p>',
      piezas: [],
      sobra: '',
      pegada: false,
    });
  });

  it('una pieza escrita a continuación del texto se queda dentro de su párrafo, y se avisa', () => {
    const pagina = {};
    const pista = dejarPieza(pagina, { clase: 'pista', contenido: 'Cuenta.' });
    expect(separarPiezas(pagina, `<p>¿Cuántos hay? ${pista}</p>`)).toEqual({
      antes: '<p>¿Cuántos hay?</p>',
      piezas: [{ clase: 'pista', contenido: 'Cuenta.' }],
      sobra: '',
      pegada: true,
    });
  });

  it('pegada a una lista o a una cita, MDX la mete dentro: se cierra lo que quedaba abierto, y se avisa', () => {
    const pagina = {};
    const pista = dejarPieza(pagina, { clase: 'pista', contenido: 'Cuenta.' });
    expect(separarPiezas(pagina, `<ol><li>Uno</li><li>Dos\n${pista}</li></ol>`)).toMatchObject({
      antes: '<ol><li>Uno</li><li>Dos</li></ol>',
      pegada: true,
    });
    expect(separarPiezas(pagina, `<blockquote><p>Uno\n${pista}</p></blockquote>`)).toMatchObject({
      antes: '<blockquote><p>Uno</p></blockquote>',
      pegada: true,
    });
  });
});
