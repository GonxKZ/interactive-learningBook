import { describe, expect, it } from 'vitest';
import { ACCESOS, FICHAS_DE_ACCESO } from '../catalogo/recurso.ts';
import {
  CATEGORIAS_EPISTEMICAS,
  esCategoriaEpistemica,
  FICHAS_EPISTEMICAS,
} from '../epistemologia/categoria.ts';
import { LECTURAS_ENTRE_TERMINOS } from '../ontologia/termino.ts';

const distintos = (textos: readonly string[]): void => {
  expect(new Set(textos).size).toBe(textos.length);
  for (const texto of textos) expect(texto.trim().length).toBeGreaterThan(2);
};

/** Lo que un lector lee para saber cuánto fiarse de algo. Si dos etiquetas se parecen, no sirven. */
describe('etiquetas que no pueden confundirse', () => {
  it('cada clase de verdad tiene nombre propio y dice también lo que no permite concluir', () => {
    const fichas = CATEGORIAS_EPISTEMICAS.map((categoria) => FICHAS_EPISTEMICAS[categoria]);
    distintos(fichas.map((ficha) => ficha.etiqueta));
    distintos(fichas.map((ficha) => ficha.nombreCompleto));
    for (const { significa, noSignifica } of fichas) {
      expect(significa).toMatch(/^[A-ZÁÉÍÓÚ].{40,}\.$/u);
      expect(noSignifica).toMatch(/^Que .{20,}\.$/u);
    }
    expect(fichas.map((ficha) => ficha.etiqueta)).toEqual([
      'Norma ISO / Especificación',
      'Implementación',
      'ABI',
      'Observación medida',
      'Ilustración simplificada',
    ]);
    expect([esCategoriaEpistemica('abi'), esCategoriaEpistemica('opinion')]).toEqual([true, false]);
  });

  it('cada forma de acceso dice qué es y qué permite', () => {
    const fichas = ACCESOS.map((acceso) => FICHAS_DE_ACCESO[acceso]);
    distintos(fichas.map((ficha) => ficha.etiqueta));
    distintos(fichas.map((ficha) => ficha.explicacion));
    for (const { explicacion } of fichas) expect(explicacion).toMatch(/^[A-ZÁÉÍÓÚ].{40,}\.$/u);
  });

  it('una propuesta no es un borrador, ni un borrador la norma', () => {
    expect(FICHAS_DE_ACCESO['borrador-de-norma'].explicacion).toContain('Puede diferir de la publicada');
    expect(FICHAS_DE_ACCESO.propuesta.explicacion).toContain('que se aprobase');
    expect(FICHAS_DE_ACCESO['copia-autorizada'].explicacion).toContain('no da permiso para redistribuirla');
    expect(FICHAS_DE_ACCESO['referencia-comercial'].explicacion).toContain('nunca una copia');
  });

  it('cada vínculo entre términos se lee como una frase desde los dos extremos', () => {
    const lecturas = Object.values(LECTURAS_ENTRE_TERMINOS);
    for (const { directa, inversa } of lecturas) {
      for (const lectura of [directa, inversa]) expect(lectura).toMatch(/^[a-záéíóú]+( [a-záéíóú]+)+$/u);
    }
    distintos(
      lecturas.flatMap(({ directa, inversa }) => (directa === inversa ? [directa] : [directa, inversa])),
    );
  });
});
