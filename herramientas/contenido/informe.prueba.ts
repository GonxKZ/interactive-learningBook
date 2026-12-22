import { describe, expect, it } from 'vitest';
import type { Hallazgo, Revision } from '#infra/contenido/revision.ts';
import { informar } from './informe.ts';

const base: Hallazgo = {
  clase: 'error',
  capitulo: 'pilas',
  archivo: 'contenido/v1/pilas.mdx',
  linea: 7,
  que: 'Da por sabido «tlb» antes de construirlo (tlb)',
  arreglo: 'Adelanta lo imprescindible',
  falta: null,
};
const revision: Revision = {
  hallazgos: [
    base,
    { ...base, linea: null, que: 'No desarrolla el tema «marco»', arreglo: 'Escribe <Desarrolla>' },
    {
      ...base,
      clase: 'por-hacer',
      linea: 9,
      que: 'Falta la lámina «lam-pila», que es de este capítulo',
      arreglo: 'Va en contenido/laminas/lam-pila/lamina.ts',
      falta: 'lamina:lam-pila',
    },
    ...(['termino:hilo', 'seccion:hilos#crear', 'laboratorio:lab09'] as const).map((falta): Hallazgo => ({
      ...base,
      clase: 'en-espera',
      que: 'Todavía no existe',
      arreglo: falta === 'laboratorio:lab09' ? 'Lo hará el equipo de los laboratorios' : 'Lo hará hilos',
      falta,
    })),
    { ...base, capitulo: 'cache', archivo: 'contenido/v1/cache.mdx', linea: 3 },
    { ...base, capitulo: null, archivo: 'src/domain/laboratorios/lab03/', linea: null },
  ],
  sinEscribir: [
    { capitulo: 'hilos', volumen: 2, archivo: 'contenido/plan/volumen-2.ts', linea: 40 },
    { capitulo: 'tlb', volumen: 2, archivo: 'contenido/plan/volumen-2.ts', linea: 90 },
  ],
};
const deUno = (...ids: readonly string[]) => ({ elegidos: new Set(ids), publicar: false });

describe('un capítulo', () => {
  it('enseña cada hilo suelto con su sitio y su arreglo, y aparte lo que no hay que corregir', () => {
    expect(informar(revision, deUno('pilas'))).toEqual({
      errores: 2,
      texto: `contenido/v1/pilas.mdx:7
  Da por sabido «tlb» antes de construirlo (tlb)
  → Adelanta lo imprescindible

contenido/v1/pilas.mdx
  No desarrolla el tema «marco»
  → Escribe <Desarrolla>

Por hacer en este capítulo. No impide entregar el texto:
  contenido/v1/pilas.mdx:9  Falta la lámina «lam-pila», que es de este capítulo. Va en contenido/laminas/lam-pila/lamina.ts

Lo harán otros. No tienes que tocar nada:
  término hilo, apartado hilos#crear · Lo hará hilos
  laboratorio lab09 · Lo hará el equipo de los laboratorios

✗ 2 hilos sueltos · 1 por hacer · 3 a la espera de otros
  Fuera de lo que has pedido hay 2 hilos sueltos más. Sin filtro se ven todos.`,
    });
  });

  it('un consejo se enseña con la forma de callarlo, y nunca cuenta como error', () => {
    const consejo: Hallazgo = {
      ...base,
      clase: 'repasar',
      que: '«puntero colgante» va sin enlazar y lo explica más adelante errores-de-memoria',
      arreglo: '<T id="puntero-colgante" adelanto="…">puntero colgante</T>',
    };
    const conConsejo = { hallazgos: [consejo], sinEscribir: [] };
    expect(informar(conConsejo, deUno('pilas'))).toEqual({
      errores: 0,
      texto: `Para que lo mires tú. No impide entregar:
  contenido/v1/pilas.mdx:7  «puntero colgante» va sin enlazar y lo explica más adelante errores-de-memoria  <T id="puntero-colgante" adelanto="…">puntero colgante</T>
  Si ahí no es el término, dilo en el capítulo: {/* sin enlazar: esas palabras */}

✓ Ningún hilo suelto · 1 para mirar`,
    });
    expect(informar(conConsejo, { elegidos: null, publicar: true }).errores).toBe(0);
  });

  it('si no tiene texto se dice, y no es un error', () => {
    expect(informar({ ...revision, hallazgos: [] }, deUno('tlb'))).toEqual({
      errores: 0,
      texto: 'Sin escribir todavía:\n  contenido/v2/tlb.mdx\n\n✓ Ningún hilo suelto',
    });
  });
});

describe('el libro entero', () => {
  it('enseña los errores de todos y cuenta lo demás', () => {
    const { texto, errores } = informar(revision, { elegidos: null, publicar: false });
    expect(errores).toBe(4);
    expect(texto).toContain('src/domain/laboratorios/lab03/\n');
    expect(texto).not.toContain('lam-pila');
    expect(texto).not.toContain('Lo hará');
    expect(texto).toMatch(
      /\n\n✗ 4 hilos sueltos · 1 por hacer · 3 a la espera de otros · 2 capítulos sin escribir$/u,
    );
  });

  it('en singular cuando toca', () => {
    const uno = { hallazgos: [base], sinEscribir: revision.sinEscribir.slice(1) };
    expect(informar(uno, { elegidos: null, publicar: false }).texto).toMatch(
      /✗ 1 hilo suelto · 1 capítulo sin escribir$/u,
    );
    expect(informar(uno, deUno('cache')).texto).toBe(
      '✓ Ningún hilo suelto\n  Fuera de lo que has pedido hay 1 hilo suelto más. Sin filtro se ven todos.',
    );
  });
});

describe('para publicar', () => {
  it('lo que está por hacer, a la espera y sin escribir también son errores', () => {
    const { texto, errores } = informar(revision, { elegidos: null, publicar: true });
    expect(errores).toBe(10);
    expect(texto).toContain('contenido/v1/pilas.mdx:9\n  Falta la lámina «lam-pila»');
    expect(texto).toContain(
      'contenido/plan/volumen-2.ts:90\n  «tlb» no tiene texto\n  → Escríbelo en contenido/v2/tlb.mdx',
    );
    expect(texto).toMatch(/\n\n✗ 10 hilos sueltos$/u);
  });
});
