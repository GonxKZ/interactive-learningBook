import { describe, expect, test } from 'vitest';
import { iniciar, leerPagina, reducir, siguiente } from './controlador.ts';
import type { Configuracion, Estado, Suceso } from './controlador.ts';

const base: Configuracion = {
  politica: 'por-registro',
  bloques: 4,
  paginasPorBloque: 4,
  logicas: 8,
  llenas: 8,
  pedidos: [],
};

const escribir = (...paginas: readonly number[]): Configuracion['pedidos'] =>
  paginas.map((pagina) => ({ tipo: 'escribir', pagina }));

function agotar(configuracion: Configuracion): { estado: Estado; sucesos: Suceso[] } {
  let estado = iniciar(configuracion);
  const sucesos: Suceso[] = [];
  while (siguiente(estado) !== null) {
    const paso = reducir(estado, { tipo: 'avanzar' });
    estado = paso.estado;
    sucesos.push(...paso.sucesos);
  }
  return { estado, sucesos };
}

/** Lo que se cuenta al programar una página, con el sitio en el que estaba su versión anterior. */
const programa = (
  fisica: number,
  pagina: number,
  valor: string,
  motivo: 'pedido' | 'copia',
  estaba: number,
): Suceso => ({
  tipo: 'programa',
  fisica,
  pagina,
  valor,
  motivo,
  bloque: Math.floor(fisica / base.paginasPorBloque),
  deja: { fisica: estaba, bloque: Math.floor(estaba / base.paginasPorBloque) },
});

/** Un disco en una línea: cada bloque entre barras, la página vieja entre paréntesis y la borrada con un punto. */
const enLinea = ({ celdas, configuracion: { paginasPorBloque } }: Estado): string =>
  celdas
    .map((celda, i) => {
      const letra =
        celda.clase === 'borrada' ? '.' : celda.clase === 'vieja' ? `(${celda.valor})` : celda.valor;
      return i % paginasPorBloque === 0 ? `|${letra}` : letra;
    })
    .join(' ');

describe('el disco de partida', () => {
  test('tiene llenas las primeras páginas y el resto borrado', () => {
    const estado = iniciar(base);
    expect(enLinea(estado)).toBe('|a1 b1 c1 d1 |e1 f1 g1 h1 |. . . . |. . . .');
    expect(estado.mapa).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(estado.borrados).toEqual([0, 0, 0, 0]);
    expect(leerPagina(estado, 2)).toBe('c1');
    expect(leerPagina(iniciar({ ...base, llenas: 0 }), 2)).toBeNull();
  });
});

describe('escribir en su sitio', () => {
  test('cambiar una página obliga a salvar, borrar y volver a escribir las cuatro', () => {
    const { estado, sucesos } = agotar({ ...base, politica: 'en-su-sitio', pedidos: escribir(1) });
    expect(sucesos).toEqual([
      { tipo: 'pide', pagina: 1, valor: 'b2' },
      { tipo: 'salva', bloque: 0, paginas: 3 },
      { tipo: 'borra', bloque: 0, veces: 1, paginas: [0, 1, 2, 3] },
      programa(0, 0, 'a1', 'copia', 0),
      programa(1, 1, 'b2', 'pedido', 1),
      programa(2, 2, 'c1', 'copia', 2),
      programa(3, 3, 'd1', 'copia', 3),
    ]);
    expect(enLinea(estado)).toBe('|a1 b2 c1 d1 |e1 f1 g1 h1 |. . . . |. . . .');
    expect(estado.cuentas).toEqual({ pedidas: 1, programadas: 4, borradas: 1 });
  });

  test('si la página está sin estrenar se escribe directamente', () => {
    const { estado, sucesos } = agotar({
      ...base,
      politica: 'en-su-sitio',
      llenas: 0,
      pedidos: escribir(5),
    });
    expect(enLinea(estado)).toBe('|. . . . |. f1 . . |. . . . |. . . .');
    expect(sucesos[1]).toMatchObject({ tipo: 'programa', bloque: 1, deja: null });
    expect(estado.cuentas).toEqual({ pedidas: 1, programadas: 1, borradas: 0 });
  });

  test('entre el borrado y la última copia el bloque no está en la flash', () => {
    let estado = iniciar({ ...base, politica: 'en-su-sitio', pedidos: escribir(1) });
    for (let i = 0; i < 2; i += 1) ({ estado } = reducir(estado, { tipo: 'avanzar' }));
    expect(enLinea(estado)).toBe('|. . . . |e1 f1 g1 h1 |. . . . |. . . .');
    expect(leerPagina(estado, 0)).toBeNull();
  });
});

test('en un bloque con una sola página escrita no hay nada que salvar', () => {
  const { sucesos } = agotar({ ...base, politica: 'en-su-sitio', llenas: 1, pedidos: escribir(0) });
  expect(sucesos.map(({ tipo }) => tipo)).toEqual(['pide', 'borra', 'programa']);
});

describe('escribir por registro', () => {
  test('la versión nueva va a la siguiente página libre y la vieja se marca', () => {
    const { estado, sucesos } = agotar({ ...base, pedidos: escribir(1, 1, 6) });
    expect(enLinea(estado)).toBe('|a1 (b1) c1 d1 |e1 f1 (g1) h1 |(b2) b3 g2 . |. . . .');
    expect(estado.mapa).toEqual([0, 9, 2, 3, 4, 5, 10, 7]);
    expect(estado.cuentas).toEqual({ pedidas: 3, programadas: 3, borradas: 0 });
    expect(sucesos.slice(0, 2)).toEqual([
      { tipo: 'pide', pagina: 1, valor: 'b2' },
      programa(8, 1, 'b2', 'pedido', 1),
    ]);
    expect(leerPagina(estado, 1)).toBe('b3');
  });

  test('cuando solo queda un bloque borrado, primero recoge', () => {
    const { estado, sucesos } = agotar({ ...base, pedidos: escribir(0, 1, 2, 4, 0) });
    // El bloque 0 tiene tres páginas viejas y una viva: es el que menos hay que copiar.
    expect(sucesos.slice(-5)).toEqual([
      { tipo: 'pide', pagina: 0, valor: 'a3' },
      { tipo: 'recoge', bloque: 0, vivas: 1, viejas: 3 },
      programa(12, 3, 'd1', 'copia', 3),
      { tipo: 'borra', bloque: 0, veces: 1, paginas: [0, 1, 2, 3] },
      programa(13, 0, 'a3', 'pedido', 8),
    ]);
    expect(enLinea(estado)).toBe('|. . . . |(e1) f1 g1 h1 |(a2) b2 c2 e2 |d1 a3 . .');
    expect(estado.cuentas).toEqual({ pedidas: 5, programadas: 6, borradas: 1 });
    expect(estado.borrados).toEqual([1, 0, 0, 0]);
  });

  test('un bloque lleno de páginas viejas se borra sin copiar nada', () => {
    const { sucesos } = agotar({ ...base, pedidos: escribir(0, 1, 2, 3, 0) });
    expect(sucesos.slice(-4)).toEqual([
      { tipo: 'pide', pagina: 0, valor: 'a3' },
      { tipo: 'recoge', bloque: 0, vivas: 0, viejas: 4 },
      { tipo: 'borra', bloque: 0, veces: 1, paginas: [0, 1, 2, 3] },
      programa(12, 0, 'a3', 'pedido', 8),
    ]);
  });

  test('entre dos bloques igual de viejos recoge el menos gastado', () => {
    const inicio = iniciar({ ...base, pedidos: escribir(0, 1, 4, 5, 0) });
    const gastado: Estado = { ...inicio, borrados: [9, 2, 0, 0] };
    let estado = gastado;
    const sucesos: Suceso[] = [];
    while (siguiente(estado) !== null) {
      const paso = reducir(estado, { tipo: 'avanzar' });
      ({ estado } = paso);
      sucesos.push(...paso.sucesos);
    }
    expect(sucesos).toContainEqual({ tipo: 'recoge', bloque: 1, vivas: 2, viejas: 2 });
  });

  test('de los bloques borrados estrena el menos gastado', () => {
    const inicio = iniciar({ ...base, pedidos: escribir(0) });
    const { estado } = reducir({ ...inicio, borrados: [0, 0, 5, 1] }, { tipo: 'avanzar' });
    expect(estado.mapa[0]).toBe(12);
  });
});

describe('avisar de lo que ya no hace falta', () => {
  test('olvidar una página la marca como vieja sin escribir', () => {
    const { estado, sucesos } = agotar({ ...base, pedidos: [{ tipo: 'olvidar', pagina: 3 }] });
    expect(enLinea(estado)).toBe('|a1 b1 c1 (d1) |e1 f1 g1 h1 |. . . . |. . . .');
    expect(estado.mapa[3]).toBeNull();
    expect(leerPagina(estado, 3)).toBeNull();
    expect(sucesos).toEqual([{ tipo: 'olvida', pagina: 3, deja: { fisica: 3, bloque: 0 } }]);
    expect(estado.cuentas).toEqual({ pedidas: 0, programadas: 0, borradas: 0 });
  });

  test('la recogida no copia lo que se ha olvidado', () => {
    const { sucesos } = agotar({
      ...base,
      pedidos: [{ tipo: 'olvidar', pagina: 3 }, ...escribir(0, 1, 2, 4, 0)],
    });
    expect(sucesos).toContainEqual({ tipo: 'recoge', bloque: 0, vivas: 0, viejas: 4 });
  });

  test('olvidar lo que no existe se dice', () => {
    const { sucesos } = agotar({ ...base, llenas: 0, pedidos: [{ tipo: 'olvidar', pagina: 3 }] });
    expect(sucesos).toEqual([{ tipo: 'olvida', pagina: 3, deja: null }]);
  });
});

describe('lo que pide quien lo maneja', () => {
  test('se pone a la cola', () => {
    const inicio = iniciar({ ...base, pedidos: escribir(0) });
    const { estado, sucesos } = reducir(inicio, { tipo: 'pedir', pedido: { tipo: 'escribir', pagina: 7 } });
    expect(estado.pendientes).toEqual(escribir(0, 7));
    expect(sucesos).toEqual([{ tipo: 'encola', pedido: { tipo: 'escribir', pagina: 7 }, delante: 1 }]);
  });

  test.each([-1, 8, 0.5, Number.NaN])('la página %s no existe', (pagina) => {
    const inicio = iniciar(base);
    const { estado, sucesos } = reducir(inicio, { tipo: 'pedir', pedido: { tipo: 'escribir', pagina } });
    expect(estado).toBe(inicio);
    expect(sucesos).toEqual([{ tipo: 'no-existe', ultima: 7 }]);
  });

  test('sin nada pendiente no hace nada', () => {
    const inicio = iniciar(base);
    expect(siguiente(inicio)).toBeNull();
    const { estado, sucesos } = reducir(inicio, { tipo: 'avanzar' });
    expect(estado).toBe(inicio);
    expect(sucesos).toEqual([{ tipo: 'parado' }]);
  });
});
