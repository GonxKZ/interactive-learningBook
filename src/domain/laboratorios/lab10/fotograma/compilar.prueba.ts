import { describe, expect, it } from 'vitest';
import {
  chocan,
  colocar,
  compilar,
  compilarPases,
  descartar,
  mismasDependencias,
  picoDe,
  versiones,
  vivasEn,
} from './compilar.ts';
import type { Peticion } from './compilar.ts';
import { paginasDe, pase, pasesCon } from './grafo.ts';
import type { Efecto, Pase } from './grafo.ts';

const NORMAL: readonly Efecto[] = ['sombras', 'oclusion', 'particulas', 'brillos'];
const pedir = (efectos: readonly Efecto[] = NORMAL, cambios: Partial<Peticion> = {}) =>
  compilar({
    orden: pasesCon(efectos),
    efectos,
    reparto: 'grandes-primero',
    historiaOlvidada: false,
    ...cambios,
  });
const ids = (pases: readonly { readonly id: string }[]) => pases.map(({ id }) => id);

describe('los tamaños', () => {
  it('son los de cada imagen, en páginas de 64 KiB', () => {
    // 1920 × 1080 × 4 son 126,6 páginas, y 2048 × 2048 × 4, 256 justas.
    expect(paginasDe('profundidad')).toBe(127);
    expect(paginasDe('sombras')).toBe(256);
    expect(paginasDe('luz')).toBe(254);
    expect(paginasDe('oclusion')).toBe(32);
    expect(paginasDe('brillos')).toBe(64);
  });
});

describe('qué lee cada pase', () => {
  it('depende de los que haya', () => {
    expect(pase('iluminar', []).lee).toEqual(['profundidad', 'color', 'normales', 'material']);
    expect(pase('iluminar', ['sombras', 'oclusion']).lee).toContain('oclusion-suave');
    expect(pase('tono', []).lee).toEqual(['luz']);
    expect(pase('tono', ['suavizado', 'brillos']).lee).toEqual(['suavizada', 'brillos']);
    expect(pase('brillos', ['suavizado']).lee).toEqual(['suavizada']);
  });

  it('sin ningún efecto quedan los que hacen falta siempre', () => {
    expect(pasesCon([])).toEqual(['profundidad', 'geometria', 'iluminar', 'tono', 'presentar']);
    expect(pasesCon(['suavizado'])).toContain('guardar');
    expect(pasesCon(['oclusion'])).toContain('difuminar');
  });
});

describe('las versiones', () => {
  it('escribir encima hace otra, y cada lector lee la última que había', () => {
    const lista = versiones(pasesCon(NORMAL).map((id) => pase(id, NORMAL)));
    expect(lista.filter(({ recurso }) => recurso === 'luz')).toEqual([
      { recurso: 'luz', numero: 1, escritor: 'iluminar', lectores: ['particulas'] },
      { recurso: 'luz', numero: 2, escritor: 'particulas', lectores: ['brillos', 'tono'] },
    ]);
  });

  it('lo que se lee sin que nadie lo haya escrito viene de ayer', () => {
    const lista = versiones([pase('suavizar', []), pase('guardar', [])]);
    expect(lista[1]).toEqual({ recurso: 'historia', numero: 0, escritor: null, lectores: ['suavizar'] });
    expect(lista.at(-1)).toMatchObject({ recurso: 'historia', numero: 1, escritor: 'guardar' });
  });
});

describe('descartar', () => {
  it('si todo lo lee alguien, no sobra nada', () => {
    expect(pedir().descartes).toEqual([]);
    expect(pedir().pases).toHaveLength(10);
  });

  it('al tapar la imagen, cae la iluminación con todo lo que solo servía para ella', () => {
    const { pases, descartes } = pedir([...NORMAL, 'revision']);
    expect(ids(pases)).toEqual(['profundidad', 'geometria', 'revisar', 'presentar']);
    expect(descartes[0]).toEqual({ pase: 'tono', enBalde: ['imagen'] });
    expect(new Set(descartes.map((uno) => uno.pase))).toEqual(
      new Set(['tono', 'brillos', 'particulas', 'iluminar', 'difuminar', 'oclusion', 'mapa-de-sombras']),
    );
  });

  it('con suavizado, la iluminación se queda: la luz hace falta mañana', () => {
    const { descartes } = pedir([...NORMAL, 'suavizado', 'revision']);
    expect(new Set(descartes.map((uno) => uno.pase))).toEqual(new Set(['tono', 'brillos']));
  });

  it('un pase que escribe dos cosas se queda mientras se lea una', () => {
    const lista: readonly Pase[] = [
      { id: 'geometria', lee: [], escribe: ['color', 'normales'], dura: 1 },
      { id: 'tono', lee: ['normales'], escribe: ['imagen'], dura: 1 },
      { id: 'presentar', lee: ['imagen'], escribe: [], dura: 1 },
    ];
    expect(descartar(lista)).toEqual([]);
    expect(descartar(lista.with(1, { id: 'tono', lee: [], escribe: ['imagen'], dura: 1 }))).toEqual([
      { pase: 'geometria', enBalde: ['color', 'normales'] },
    ]);
  });
});

describe('colocar', () => {
  const tira = (recurso: 'luz' | 'color' | 'brillos', desde: number, hasta: number, paginas: number) => ({
    recurso,
    desde,
    hasta,
    paginas,
  });

  it('sin compartir, uno encima de otro', () => {
    const lista = colocar([tira('luz', 0, 1, 10), tira('color', 2, 3, 10)], 'sin-compartir');
    expect(lista.map(({ pagina }) => pagina)).toEqual([0, 10]);
  });

  it('los que no coinciden heredan el sitio, y los que comparten un pase, no', () => {
    const separados = colocar([tira('luz', 0, 1, 10), tira('color', 2, 3, 6)], 'segun-llegan');
    expect(separados.map(({ pagina }) => pagina)).toEqual([0, 0]);
    const juntos = colocar([tira('luz', 0, 2, 10), tira('color', 2, 3, 6)], 'segun-llegan');
    expect(juntos.map(({ pagina }) => pagina)).toEqual([0, 10]);
  });

  it('según llegan, un hueco pequeño se desperdicia; con los grandes primero, no', () => {
    // La primera es pequeña y deja un hueco en el que no cabe la grande que viene después.
    const lista = [tira('brillos', 0, 0, 4), tira('color', 0, 1, 10), tira('luz', 1, 1, 12)];
    expect(picoDe(colocar(lista, 'segun-llegan'))).toBe(26);
    expect(picoDe(colocar(lista, 'grandes-primero'))).toBe(22);
  });

  it('chocan los que coinciden en el tiempo y en el sitio', () => {
    const una = { ...tira('luz', 0, 2, 10), pagina: 0 };
    expect(chocan(una, { ...tira('color', 2, 3, 5), pagina: 9 })).toBe(true);
    expect(chocan(una, { ...tira('color', 2, 3, 5), pagina: 10 })).toBe(false);
    expect(chocan(una, { ...tira('color', 3, 4, 5), pagina: 0 })).toBe(false);
    expect(vivasEn([una, { ...tira('color', 2, 3, 5), pagina: 10 }], 2)).toBe(15);
  });
});

describe('la memoria del fotograma', () => {
  const ENTERO: readonly Efecto[] = [...NORMAL, 'suavizado'];

  it('manda la iluminación, que es quien más necesita a la vez', () => {
    const { minimo, pico, sueltas, aparte, estancias, pases } = pedir(ENTERO);
    // Sombras, cuatro imágenes de 127, la oclusión y la luz: 256 + 508 + 32 + 254.
    expect(minimo).toBe(1050);
    expect(pico).toBe(1050);
    expect(sueltas).toBe(1400);
    expect(aparte).toBe(254);
    expect(vivasEn(estancias, ids(pases).indexOf('iluminar'))).toBe(1050);
  });

  it('según llegan, queda un hueco sin llenar', () => {
    expect(pedir(ENTERO, { reparto: 'segun-llegan' })).toMatchObject({ minimo: 1050, pico: 1082 });
    expect(pedir(ENTERO, { reparto: 'sin-compartir' }).pico).toBe(1400);
  });

  it('si se olvida que la historia sobrevive, se reparte como los demás', () => {
    const { estancias, aparte } = pedir(ENTERO, { historiaOlvidada: true });
    expect(estancias.some(({ recurso }) => recurso === 'historia')).toBe(true);
    expect(aparte).toBe(0);
    expect(pedir(ENTERO).estancias.some(({ recurso }) => recurso === 'historia')).toBe(false);
  });

  it('la imagen de la pantalla no cuenta: la pone el sistema', () => {
    expect(pedir().estancias.some(({ recurso }) => recurso === 'imagen')).toBe(false);
    expect(pedir().aparte).toBe(0);
  });
});

describe('las barreras', () => {
  const { barreras } = pedir();
  const de = (espera: string) => barreras.filter((una) => una.espera === espera).map(({ id }) => id);

  it('quien lee espera a quien escribe', () => {
    expect(de('oclusion')).toEqual(['profundidad/oclusion/profundidad', 'geometria/oclusion/normales']);
    expect(de('mapa-de-sombras')).toEqual([]);
  });

  it('quien vuelve a escribir algo espera a quien leía lo de antes', () => {
    const conSuavizado = pedir([...NORMAL, 'suavizado']).barreras;
    expect(conSuavizado).toContainEqual({
      id: 'suavizar/guardar/historia',
      espera: 'guardar',
      a: 'suavizar',
      recurso: 'historia',
      motivo: 'reescribir',
    });
  });

  it('si nadie leyó lo de antes, a quien lo escribía', () => {
    const { barreras: suyas } = compilarPases(
      [
        { id: 'geometria', lee: [], escribe: ['imagen', 'historia'], dura: 1 },
        { id: 'tono', lee: [], escribe: ['imagen', 'historia'], dura: 1 },
        { id: 'presentar', lee: ['imagen'], escribe: [], dura: 1 },
      ],
      'sin-compartir',
    );
    // La historia de la primera no la lee nadie, así que ese pase se quita.
    expect(ids(suyas)).toEqual(['tono/presentar/imagen']);
  });

  it('quien hereda un sitio espera a todos los que lo usaban', () => {
    const porSitio = barreras.filter(({ motivo }) => motivo === 'sitio');
    // La luz ocupa el sitio de la oclusión con grano, que escribe un pase y lee otro.
    expect(ids(porSitio)).toContain('difuminar/iluminar/luz');
    expect(ids(porSitio)).toContain('oclusion/iluminar/luz');
    expect(
      pedir(NORMAL, { reparto: 'sin-compartir' }).barreras.some(({ motivo }) => motivo === 'sitio'),
    ).toBe(false);
  });

  it('no hay dos iguales ni nadie se espera a sí mismo', () => {
    expect(new Set(ids(barreras)).size).toBe(barreras.length);
    expect(barreras.filter(({ espera, a }) => espera === a)).toEqual([]);
  });
});

describe('cambiar el orden', () => {
  const orden = pasesCon(NORMAL);
  const llevar = (cual: string, a: number) => {
    const sin = orden.filter((uno) => uno !== cual);
    const suyo = orden.find((uno) => uno === cual);
    return suyo === undefined ? orden : sin.toSpliced(a, 0, suyo);
  };

  it('se puede si cada uno sigue leyendo lo mismo', () => {
    expect(mismasDependencias(orden, llevar('mapa-de-sombras', 4), NORMAL)).toBe(true);
    expect(mismasDependencias(orden, llevar('geometria', 0), NORMAL)).toBe(false);
    // Las partículas escriben encima de la luz: después de los brillos, ellos leerían otra.
    expect(mismasDependencias(orden, llevar('particulas', 7), NORMAL)).toBe(false);
  });
});
