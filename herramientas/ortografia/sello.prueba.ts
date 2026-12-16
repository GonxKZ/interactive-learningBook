import { describe, expect, it } from 'vitest';
import { grafoMinimo } from './_pruebas/grafo-minimo.ts';
import { leerCorrecciones } from './correcciones.ts';
import { leerGrafo } from './grafo.ts';
import { defectosContraElSello, huellaDeLosEsqueletos, leerSello, sellar, sha256 } from './sello.ts';

const grafo = leerGrafo(grafoMinimo());
const correcciones = leerCorrecciones({
  '01_fundamentos': { description: 'Computabilidad y lógica booleana.', title: 'Fundamentos de cálculo' },
  'ms-1975-b': { what_it_solved: 'Acotó las pausas.' },
});
const SHA_DEL_GRAFO = 'a'.repeat(64);
const OTRO_SHA = 'b'.repeat(64);

describe('sha256', () => {
  it('da el resumen en hexadecimal de los bytes en UTF-8', () => {
    // Vector de prueba de FIPS 180-2; también printf 'abc' | sha256sum
    expect(sha256('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(sha256(new TextEncoder().encode('abc'))).toBe(sha256('abc'));
  });
});

describe('huellaDeLosEsqueletos', () => {
  const HUELLA = '1431e7bd0e860c831ce30caa32f9bb2c95564bfd9228ac1c35bd710f9c0fdf87';

  it('resume en un SHA-256 la lista de [id, campo, esqueleto] en el orden del archivo', () => {
    // printf '%s' '[["01_x","description","Logica"],["ms-1","title","Que ano"]]' | sha256sum
    const huella = huellaDeLosEsqueletos(
      leerCorrecciones({ '01_x': { description: 'Lógica' }, 'ms-1': { title: 'Qué año' } }),
    );
    expect(huella).toBe(HUELLA);
  });

  it('cambia si una corrección cambia una letra', () => {
    const otra = leerCorrecciones({ '01_x': { description: 'Lógica' }, 'ms-1': { title: 'Qué años' } });
    expect(huellaDeLosEsqueletos(otra)).not.toBe(HUELLA);
  });
});

describe('sellar', () => {
  it('toma la huella de los textos originales, que coincide con la de las correcciones si solo ponen tildes', () => {
    const sello = sellar(grafo, correcciones, SHA_DEL_GRAFO);
    expect(sello).toEqual({
      sha256DelGrafo: SHA_DEL_GRAFO,
      sha256DeLosEsqueletos: huellaDeLosEsqueletos(correcciones),
      textosCorregidos: 3,
    });
  });

  it('no coincide con unas correcciones que cambian letras', () => {
    const sello = sellar(grafo, correcciones, SHA_DEL_GRAFO);
    const tramposas = leerCorrecciones({
      '01_fundamentos': { description: 'Computabilidad y lógica binaria.', title: 'Fundamentos de cálculo' },
      'ms-1975-b': { what_it_solved: 'Acotó las pausas.' },
    });
    expect(sello.sha256DeLosEsqueletos).not.toBe(huellaDeLosEsqueletos(tramposas));
  });

  it('se niega a sellar una corrección de un texto que no está en el grafo', () => {
    const fuera = leerCorrecciones({ 'ms-1960-a': { year: '1960' } });
    expect(() => sellar(grafo, fuera, SHA_DEL_GRAFO)).toThrow(
      'No se puede sellar: ms-1960-a · year no está en el grafo.',
    );
  });
});

describe('defectosContraElSello', () => {
  const sello = sellar(grafo, correcciones, SHA_DEL_GRAFO);

  it('acepta las correcciones selladas', () => {
    expect(defectosContraElSello(sello, correcciones)).toEqual([]);
  });

  it('señala unas correcciones que ya no corresponden al sello y dice cómo volver a sellar', () => {
    const otras = leerCorrecciones({ '01_fundamentos': { title: 'Fundamentos de cálculo' } });
    expect(defectosContraElSello(sello, otras)).toEqual([
      'Las correcciones ya no corresponden al sello (1 textos ahora, 3 al sellar). Si el cambio es tuyo, ' +
        'compruébalo contra el grafo original y vuelve a sellar con ' +
        '«node herramientas/ortografia/comprobar.ts --sellar».',
    ]);
  });

  it('señala una letra cambiada aunque el número de textos sea el mismo', () => {
    const cambiadas = leerCorrecciones({
      '01_fundamentos': { description: 'Computabilidad y lógica binaria.', title: 'Fundamentos de cálculo' },
      'ms-1975-b': { what_it_solved: 'Acotó las pausas.' },
    });
    expect(defectosContraElSello(sello, cambiadas)).toHaveLength(1);
  });

  it('señala un sello cuyo número de textos se ha tocado a mano', () => {
    expect(defectosContraElSello({ ...sello, textosCorregidos: 4 }, correcciones)).toHaveLength(1);
  });

  /** Las correcciones selladas con otra descripción para 01_fundamentos. */
  const conDescripcion = (description: string) =>
    leerCorrecciones({
      '01_fundamentos': { description, title: 'Fundamentos de cálculo' },
      'ms-1975-b': { what_it_solved: 'Acotó las pausas.' },
    });

  it('señala una marca que la regla no admite, porque el esqueleto la conserva', () => {
    const negadas = conDescripcion('Computabilidad y lógica booleana\u0338.');
    expect(defectosContraElSello(sello, negadas)).toHaveLength(1);
  });

  it('no nota que se quite una tilde: eso solo se ve comparando con el grafo original', () => {
    expect(defectosContraElSello(sello, conDescripcion('Computabilidad y logica booleana.'))).toEqual([]);
  });

  it('no protege de un cambio hecho a propósito: basta con calcular otra vez la huella', () => {
    const cambiadas = conDescripcion('Computabilidad y lógica binaria.');
    const rehecho = { ...sello, sha256DeLosEsqueletos: huellaDeLosEsqueletos(cambiadas) };
    expect(defectosContraElSello(rehecho, cambiadas)).toEqual([]);
  });
});

describe('leerSello', () => {
  const bien = { sha256DelGrafo: SHA_DEL_GRAFO, sha256DeLosEsqueletos: OTRO_SHA, textosCorregidos: 7 };

  it('lee un sello bien formado', () => {
    expect(leerSello(bien)).toEqual(bien);
  });

  it.each([
    ['un resumen es corto', { ...bien, sha256DelGrafo: 'abc' }, 'sha256DelGrafo'],
    ['un resumen sobra por el final', { ...bien, sha256DelGrafo: `${SHA_DEL_GRAFO}0` }, 'sha256DelGrafo'],
    ['un resumen sobra por el principio', { ...bien, sha256DelGrafo: `x${SHA_DEL_GRAFO}` }, 'sha256DelGrafo'],
    ['el número es negativo', { ...bien, textosCorregidos: -1 }, 'textosCorregidos'],
  ])('rechaza un sello en el que %s', (_caso, datos, campo) => {
    expect(() => leerSello(datos)).toThrow(`El sello no tiene la forma esperada en «${campo}».`);
  });

  it('nombra todos los campos que fallan', () => {
    expect(() => leerSello({ textosCorregidos: 7 })).toThrow(
      'El sello no tiene la forma esperada en «sha256DelGrafo», «sha256DeLosEsqueletos».',
    );
  });
});
