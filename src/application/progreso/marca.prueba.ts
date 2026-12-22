import { describe, expect, it } from 'vitest';
import { esMarca, esQuitada } from './marca.ts';

const base = { cuando: 1_700_000_000_000 };

describe('reconocer una marca guardada', () => {
  it('acepta cada clase de marca bien formada', () => {
    const buenas: readonly unknown[] = [
      { ...base, clase: 'leido', elemento: 'seccion:ambito-y-vida#la-pila' },
      { ...base, clase: 'posicion', elemento: 'capitulo:ambito-y-vida', apartado: 'la-pila' },
      { ...base, clase: 'posicion', elemento: 'capitulo:a', apartado: 'p40-2', titulo: 'la-pila', tras: 3 },
      { ...base, clase: 'apuesta', elemento: 'prediccion:p1', opcion: 'Sigue valiendo 42', acierto: false },
      { ...base, clase: 'apuesta', elemento: 'mito:12', opcion: 'Es un mito', acierto: true },
      { ...base, clase: 'ejercicio', elemento: 'ejercicio:e1', resuelto: true },
      { ...base, clase: 'nota', elemento: 'termino:pila', texto: '' },
      { ...base, clase: 'marcador', elemento: 'lamina:lam-pila' },
      { ...base, clase: 'marcador', elemento: 'seccion:a#b', sobra: 'se ignora lo que no conoce' },
    ];
    for (const marca of buenas) expect(esMarca(marca), JSON.stringify(marca)).toBe(true);
  });

  it('rechaza lo que no es un objeto', () => {
    for (const valor of [null, undefined, 3, 'leido', [], true]) expect(esMarca(valor)).toBe(false);
  });

  it('rechaza lo que viene de otra versión o roto', () => {
    const malas: readonly unknown[] = [
      { ...base, clase: 'subrayado', elemento: 'seccion:a#b' },
      { clase: 'leido', elemento: 'seccion:a#b' },
      { clase: 'leido', elemento: 'seccion:a#b', cuando: Number.NaN },
      { clase: 'leido', elemento: 'seccion:a#b', cuando: '1' },
      { ...base, clase: 'leido', elemento: 'seccion:sin-ancla' },
      { ...base, clase: 'leido', elemento: 'seccion:#b' },
      { ...base, clase: 'leido', elemento: 'seccion:a#' },
      { ...base, clase: 'leido', elemento: 'seccion:a#b#c' },
      { ...base, clase: 'leido', elemento: 'seccion:a#ejemplo-pila' },
      { ...base, clase: 'leido', elemento: 'capitulo:a#b' },
      { ...base, clase: 'leido', elemento: 7 },
      { ...base, clase: 'posicion', elemento: 'capitulo:', apartado: 'b' },
      { ...base, clase: 'posicion', elemento: 'capitulo:a#b', apartado: 'b' },
      { ...base, clase: 'posicion', elemento: 'capitulo:a' },
      { ...base, clase: 'posicion', elemento: 'capitulo:a', apartado: '' },
      { ...base, clase: 'posicion', elemento: 'capitulo:a', apartado: 'p4', titulo: 'a#b', tras: 3 },
      { ...base, clase: 'posicion', elemento: 'capitulo:a', apartado: 'p4', titulo: 'b', tras: '3' },
      { ...base, clase: 'posicion', elemento: 'capitulo:a', apartado: 'p4', titulo: 'b', tras: 0.5 },
      { ...base, clase: 'posicion', elemento: 'capitulo:a', apartado: 'b#c' },
      { ...base, clase: 'posicion', elemento: 'capitulo:a', apartado: 'ejemplo-pila' },
      { ...base, clase: 'posicion', elemento: 'capitulo:a', seccion: 'a#b' },
      { ...base, clase: 'posicion', elemento: 'seccion:a#b', apartado: 'b' },
      { ...base, clase: 'apuesta', elemento: 'prediccion:p1', opcion: 1, acierto: true },
      { ...base, clase: 'apuesta', elemento: 'prediccion:p1', opcion: '', acierto: true },
      { ...base, clase: 'apuesta', elemento: 'prediccion:p1', opcion: 'Sí' },
      { ...base, clase: 'apuesta', elemento: 'prediccion:', opcion: 'Sí', acierto: true },
      { ...base, clase: 'apuesta', elemento: 'mito:doce', opcion: 'Sí', acierto: true },
      { ...base, clase: 'apuesta', elemento: 'x-mito:1', opcion: 'Sí', acierto: true },
      { ...base, clase: 'apuesta', elemento: 'mito:1x', opcion: 'Sí', acierto: true },
      { ...base, clase: 'apuesta', elemento: 'ejercicio:e1', opcion: 'Sí', acierto: true },
      { ...base, clase: 'ejercicio', elemento: 'ejercicio:e1', resuelto: 'sí' },
      { ...base, clase: 'ejercicio', elemento: 'ejercicio:', resuelto: true },
      { ...base, clase: 'ejercicio', elemento: 'prediccion:e1', resuelto: true },
      { ...base, clase: 'nota', elemento: 'termino:pila' },
      { ...base, clase: 'nota', elemento: 'inventado:pila', texto: 'x' },
      { ...base, clase: 'nota', elemento: 'seccion:sin-ancla', texto: 'x' },
      { ...base, clase: 'marcador', elemento: 'mito:doce' },
      { ...base, clase: 'marcador', elemento: 'capitulo:a#b' },
      { ...base, clase: 'marcador', elemento: 'termino:' },
      { ...base, clase: 'marcador', elemento: 'sin-clase' },
      { ...base, clase: 'marcador', elemento: 'terminos' },
      { ...base, clase: 'nota', elemento: 'mito:no-es-numero', texto: 'x' },
      { ...base, clase: 'posicion', elemento: 'seccion:a#b', apartado: 'b' },
    ];
    for (const marca of malas) expect(esMarca(marca), JSON.stringify(marca)).toBe(false);
  });
});

describe('reconocer que una marca se borró', () => {
  const nota = { clase: 'nota', elemento: 'ejercicio:pila', quitada: true };

  it('acepta la clase y el elemento de una marca', () => {
    expect(esQuitada(nota)).toBe(true);
    expect(esQuitada({ clase: 'apuesta', elemento: 'mito:12', quitada: true })).toBe(true);
    expect(esMarca(nota)).toBe(false);
  });

  it('rechaza lo demás', () => {
    const malas: readonly unknown[] = [
      null,
      'nota',
      { ...nota, quitada: false },
      { ...nota, clase: 'toString' },
      { ...nota, clase: 7 },
      { ...nota, elemento: 'ejercicio:' },
      { ...nota, elemento: null },
      { ...base, clase: 'nota', elemento: 'ejercicio:pila', texto: 'x' },
    ];
    for (const mala of malas) expect(esQuitada(mala), JSON.stringify(mala)).toBe(false);
  });
});
