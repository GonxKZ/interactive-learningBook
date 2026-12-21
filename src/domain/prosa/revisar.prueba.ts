import { describe, expect, it } from 'vitest';
import { documento, parrafo } from './_pruebas/documentos.ts';
import type { BloqueDePrueba } from './_pruebas/documentos.ts';
import type { Regla } from './regla.ts';
import { revisar } from './revisar.ts';

/** Una regla de juguete: señala cada guion largo y cada asterisco. */
function senalar(id: string, caracter: string): Regla {
  return {
    id,
    gravedad: 'error',
    familia: 'tipografia',
    detecta: 'un carácter',
    porQue: 'porque sí',
    arreglo: 'quítalo',
    buscar: (bloques) =>
      bloques.flatMap((bloque) =>
        [...bloque.texto.matchAll(new RegExp(caracter, 'gu'))].map((encontrado) => ({
          bloque,
          inicio: encontrado.index,
          fin: encontrado.index + 1,
          mensaje: `Hay un «${caracter}»`,
        })),
      ),
  };
}
const guion = senalar('prueba-guion', '—');
const almohadilla = senalar('prueba-almohadilla', '#');
const conocidas = new Set(['prueba-guion', 'prueba-almohadilla', 'regla-de-otra-pasada']);
const revisarCon = (reglas: readonly Regla[], ...bloques: (string | BloqueDePrueba)[]) =>
  revisar(documento(...bloques), { reglas, conocidas });

describe('revisión de un documento', () => {
  it('sitúa cada hallazgo en el archivo y dice qué fragmento ha visto', () => {
    expect(revisarCon([guion], 'Uno — dos.', 'Tres **—** cuatro.')).toEqual([
      { regla: 'prueba-guion', gravedad: 'error', inicio: 4, fin: 5, fragmento: '—', mensaje: 'Hay un «—»' },
      {
        regla: 'prueba-guion',
        gravedad: 'error',
        inicio: 17,
        fin: 18,
        fragmento: '—',
        mensaje: 'Hay un «—»',
      },
    ]);
  });

  it('ordena los hallazgos por su posición en el archivo', () => {
    const hallazgos = revisarCon([guion, almohadilla], 'Uno # dos — tres # cuatro.');
    expect(hallazgos.map((hallazgo) => [hallazgo.regla, hallazgo.inicio])).toEqual([
      ['prueba-almohadilla', 4],
      ['prueba-guion', 10],
      ['prueba-almohadilla', 17],
    ]);
  });

  it('a igual posición, primero el hallazgo más corto y después por regla', () => {
    const largo: Regla = {
      ...senalar('prueba-largo', '—'),
      buscar: (bloques) => bloques.map((bloque) => ({ bloque, inicio: 0, fin: 3, mensaje: 'largo' })),
    };
    const corto: Regla = {
      ...senalar('prueba-corto', '—'),
      buscar: (bloques) => bloques.map((bloque) => ({ bloque, inicio: 0, fin: 1, mensaje: 'corto' })),
    };
    const otro: Regla = { ...corto, id: 'prueba-a' };
    expect(revisarCon([largo, corto, otro], 'Uno.').map((hallazgo) => hallazgo.regla)).toEqual([
      'prueba-a',
      'prueba-corto',
      'prueba-largo',
    ]);
  });

  it('sin hallazgos devuelve una lista vacía', () => {
    expect(revisarCon([guion], 'Nada que ver.')).toEqual([]);
  });
});

describe('excepciones', () => {
  it('una excepción con motivo calla los hallazgos de su regla en su bloque, y solo esos', () => {
    const hallazgos = revisarCon(
      [guion, almohadilla],
      parrafo('Uno — dos # tres.', 'prosa-permite prueba-guion: lo dice así la cita del manual'),
      'Cuatro — cinco.',
    );
    expect(hallazgos.map((hallazgo) => [hallazgo.regla, hallazgo.fragmento, hallazgo.inicio])).toEqual([
      ['prueba-almohadilla', '#', 10],
      ['prueba-guion', '—', 26],
    ]);
  });

  it('puede permitir varias reglas a la vez', () => {
    const hallazgos = revisarCon(
      [guion, almohadilla],
      parrafo(
        'Uno — dos # tres.',
        'prosa-permite prueba-guion, prueba-almohadilla: es un ejemplo de lo que no se hace',
      ),
    );
    expect(hallazgos).toEqual([]);
  });

  it('una excepción sin motivo es un error y no calla nada', () => {
    for (const comentario of ['prosa-permite prueba-guion', 'prosa-permite prueba-guion:   ']) {
      const hallazgos = revisarCon([guion], parrafo('Uno — dos.', comentario));
      expect(hallazgos.map((hallazgo) => [hallazgo.regla, hallazgo.gravedad])).toEqual([
        ['excepcion-sin-motivo', 'error'],
        ['prueba-guion', 'error'],
      ]);
    }
  });

  it('una excepción que no calla nada es un error', () => {
    const hallazgos = revisarCon(
      [guion, almohadilla],
      parrafo('Uno — dos.', 'prosa-permite prueba-guion, prueba-almohadilla: por si acaso'),
    );
    expect(hallazgos).toEqual([
      {
        regla: 'excepcion-innecesaria',
        gravedad: 'error',
        inicio: 0,
        fin: 0,
        fragmento: 'prosa-permite prueba-guion, prueba-almohadilla: por si acaso',
        mensaje: 'Aquí ya no hay nada que permitir de «prueba-almohadilla»: quita esa regla del comentario.',
      },
    ]);
  });

  it('no juzga las excepciones de reglas que no se han ejecutado en esta pasada', () => {
    expect(
      revisarCon([guion], parrafo('Uno.', 'prosa-permite regla-de-otra-pasada: se repite a propósito')),
    ).toEqual([]);
  });

  it('una regla que no existe o una orden mal escrita son errores', () => {
    const reglas = (comentario: string) =>
      revisarCon([guion], parrafo('Uno — dos.', comentario)).map((hallazgo) => hallazgo.regla);
    expect(reglas('prosa-permite inventada: motivo')).toEqual(['excepcion-desconocida', 'prueba-guion']);
    expect(reglas('prosa-permite: motivo sin regla')).toEqual(['excepcion-desconocida', 'prueba-guion']);
    expect(revisarCon([guion], parrafo('Uno.', 'prosa-permite: motivo sin regla'))[0]?.mensaje).toBe(
      'El permiso no dice qué regla permite.',
    );
    expect(revisarCon([guion], parrafo('Uno.', 'prosa-ignora: algo'))[0]?.mensaje).toBe(
      '«prosa-ignora» no es una orden de la revisión: se escribe «prosa-permite regla: motivo».',
    );
    expect(reglas('prosa-ignora prueba-guion: motivo')).toEqual(['excepcion-desconocida', 'prueba-guion']);
  });

  it('los comentarios que no son para la revisión no cuentan', () => {
    expect(revisarCon([guion], parrafo('Uno — dos.', 'TODO: revisar el guion')).map((h) => h.regla)).toEqual([
      'prueba-guion',
    ]);
  });
});
