import { describe, expect, it, vi } from 'vitest';
import type { Consulta } from '#aplicacion/busqueda/buscador.ts';
import { crearBuscadorDeTexto, trocearExtracto } from './texto-completo.ts';
import type { Pagefind, PaginaEncontrada } from './texto-completo.ts';

const consulta = (texto: string, maximo = 10): Consulta => ({ texto, clases: [], maximo });

/** Un Pagefind que encuentra siempre estas páginas y apunta lo que le piden. */
function conPaginas(...paginas: readonly PaginaEncontrada[]) {
  const pedido: string[] = [];
  const abiertas: string[] = [];
  const pagefind: Pagefind = {
    options: () => Promise.resolve(),
    search: (texto) => {
      pedido.push(texto);
      return Promise.resolve({
        results: paginas.map((pagina) => ({
          data: () => {
            abiertas.push(pagina.url);
            return Promise.resolve(pagina);
          },
        })),
      });
    },
  };
  const traer = vi.fn(() => Promise.resolve(pagefind));
  return { buscador: crearBuscadorDeTexto(traer, '/'), traer, pedido, abiertas };
}

const TLB: PaginaEncontrada = {
  url: '/libro/tlb/',
  meta: { title: 'La TLB' },
  excerpt: 'La <mark>TLB</mark> guarda traducciones',
  sub_results: [
    {
      title: 'La TLB',
      url: '/libro/tlb/',
      excerpt: 'La <mark>TLB</mark>',
      weighted_locations: [{ balanced_score: 0.2 }, { balanced_score: 0.2 }, { balanced_score: 0.2 }],
    },
    {
      title: 'Qué cuesta un fallo',
      url: '/libro/tlb/#fallo',
      excerpt: 'un <mark>fallo</mark>',
      weighted_locations: [{ balanced_score: 40 }, { balanced_score: 0.2 }],
    },
  ],
};

describe('partir un extracto', () => {
  it('separa lo que coincide y deshace las entidades', () => {
    expect(
      trocearExtracto('a <mark>vector&lt;int&gt;</mark> &amp; <mark>b</mark>&#39;s &quot;c&quot;'),
    ).toEqual([
      { texto: 'a ', coincide: false },
      { texto: 'vector<int>', coincide: true },
      { texto: ' & ', coincide: false },
      { texto: 'b', coincide: true },
      { texto: '\'s "c"', coincide: false },
    ]);
    expect(trocearExtracto('sin nada')).toEqual([{ texto: 'sin nada', coincide: false }]);
    expect(trocearExtracto('')).toEqual([]);
  });

  it('una entidad deshecha no se deshace otra vez', () => {
    expect(trocearExtracto('&amp;lt;')).toEqual([{ texto: '&lt;', coincide: false }]);
  });
});

describe('buscar en el texto de las páginas', () => {
  it('de cada página da el apartado que más lo dice, con su frase, y no el que más coincidencias tiene', async () => {
    const { buscador } = conPaginas(TLB);
    expect(await buscador.buscar(consulta('fallo'))).toEqual([
      {
        elemento: 'seccion:tlb#fallo',
        titulo: 'Qué cuesta un fallo',
        contexto: 'La TLB',
        coincidencia: 'texto',
        extracto: [
          { texto: 'un ', coincide: false },
          { texto: 'fallo', coincide: true },
        ],
      },
    ]);
  });

  it('si es la propia página, no repite su título', async () => {
    const { buscador } = conPaginas({ ...TLB, sub_results: TLB.sub_results.slice(0, 1) });
    expect(await buscador.buscar(consulta('tlb'))).toMatchObject([
      { elemento: 'capitulo:tlb', titulo: 'La TLB', contexto: '' },
    ]);
  });

  it('una página sin apartados da su propio extracto', async () => {
    const { buscador } = conPaginas({ ...TLB, sub_results: [] });
    expect(await buscador.buscar(consulta('tlb'))).toMatchObject([
      {
        elemento: 'capitulo:tlb',
        extracto: [{ texto: 'La ' }, { texto: 'TLB' }, { texto: ' guarda traducciones' }],
      },
    ]);
  });

  it('las páginas que no son de nada, como la del índice, no salen', async () => {
    const { buscador } = conPaginas({ ...TLB, url: '/volumenes/', sub_results: [] }, TLB);
    expect(await buscador.buscar(consulta('tlb'))).toHaveLength(1);
  });

  it('solo abre las que va a enseñar', async () => {
    const { buscador, abiertas } = conPaginas(TLB, TLB, TLB);
    await buscador.buscar(consulta('tlb', 2));
    expect(abiertas).toHaveLength(2);
  });

  it('trae Pagefind una vez y solo cuando se busca o se prepara', async () => {
    const { buscador, traer } = conPaginas(TLB);
    expect(traer).not.toHaveBeenCalled();
    await buscador.preparar();
    await buscador.buscar(consulta('tlb'));
    expect(traer).toHaveBeenCalledTimes(1);
  });

  it('si no se puede traer, lo dice, y la siguiente vez lo vuelve a intentar', async () => {
    const { traer, buscador } = conPaginas(TLB);
    traer.mockRejectedValueOnce(new Error('sin red'));
    await expect(buscador.buscar(consulta('tlb'))).rejects.toThrow('sin red');
    expect(await buscador.buscar(consulta('tlb'))).toHaveLength(1);
  });
});
