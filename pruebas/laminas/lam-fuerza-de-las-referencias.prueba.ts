/** Lo que se ve en cada paso, contra lo que imprimen `Fuerzas.java` y `Casos.java`, y por qué se cae la foto cuando se cae. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-fuerza-de-las-referencias/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-fuerza-de-las-referencias/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-fuerza-de-las-referencias/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-fuerza-de-las-referencias/relatos.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import blandas from '../../ejemplos/limites-del-recolector/blandas/resultados.json';
import casos from '../../ejemplos/limites-del-recolector/limpiador/resultados.json';
import fuerzas from '../../ejemplos/limites-del-recolector/referencias/resultados.json';

const PIEZAS = ['fuerte', 'blanda', 'debil', 'fantasma', 'cola', 'cleaner'] as const;
type Pieza = (typeof PIEZAS)[number];
const en = (pieza: Pieza): Estado => estadoDelPaso('de-mas-a-menos', PIEZAS.indexOf(pieza));
const el = (id: string, estado: Estado): Solido => {
  const solido = montaje(estado).solidos.find((uno) => uno.id === id);
  if (solido === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return solido;
};
const loQuePone = (id: string, estado: Estado): readonly string[] =>
  (el(id, estado).impresos ?? []).map(({ texto }) => texto);
/** Lo que se lee en las cuatro fichas, como lo escribe el programa. */
const contestan = (estado: Estado): string =>
  ['fuerte', 'blanda', 'debil', 'fantasma'].map((cual) => loQuePone(cual, estado).join(': ')).join(', ');
const renglonesDe = (
  { pasos }: { readonly pasos: readonly { readonly id: string; readonly salida: string }[] },
  paso: string,
): readonly string[] => pasos.find(({ id }) => id === paso)?.salida.split('\n') ?? [];
/** Un renglón de la tabla de `Fuerzas.java`, escrito como se lee en las fichas. */
const renglon = (empieza: string): string => {
  const celdas = (linea: string): readonly string[] => linea.trim().split(/ {2,}/u);
  const [nombres = '', ...filas] = renglonesDe(fuerzas, 'fuerzas');
  const [, ...dicen] = celdas(filas.find((uno) => uno.startsWith(empieza)) ?? '');
  return celdas(nombres)
    .map((cual, i) => `${cual}: ${dicen[i] ?? '¿?'}`)
    .join(', ');
};
const lejos = ([x, y, z]: V3, [a, b, c]: V3): number => Math.hypot(x - a, y - b, z - c);

describe('lo que contesta cada una', () => {
  it('con las cuatro puestas, lo mismo que en el programa recién empezado', () => {
    expect(renglon('recién creadas')).toBe(contestan(REPOSO));
    expect(contestan(en('fuerte'))).toBe(contestan(REPOSO));
  });

  it('cuando ha faltado memoria, las que no son fuertes dan `null`, como en el programa', () => {
    const sinLaFuerte = (texto: string): string => texto.slice(texto.indexOf('blanda:'));
    expect(sinLaFuerte(renglon('tras llenar todo'))).toBe(
      `${sinLaFuerte(contestan(en('debil')))}, en la cola`,
    );
  });

  it('al soltar la fuerte, la blanda y la débil todavía la dan', () => {
    expect(contestan(en('blanda'))).toBe('fuerte: null, blanda: está, débil: está, fantasma: null');
  });
});

describe('los casos, como los pasa el programa', () => {
  const RENGLON =
    /^(?<caso>[\w-]+)\/(?<paso>\d) +(?<dan>.*), en la cola: (?<cola>sí|no), archivo: (?<archivo>\w+)$/u;
  const probados = renglonesDe(casos, 'casos').flatMap((linea) => {
    const { caso = '', paso = '', dan = '', cola = '', archivo = '' } = RENGLON.exec(linea)?.groups ?? {};
    return caso === '' ? [] : [{ caso, paso: Number(paso), dan, cola, archivo }];
  });

  it('están casi todos', () => {
    const suyos = new Set(probados.map(({ caso }) => caso));
    // `falta-sitio` es la mitad de `de-mas-a-menos`, y el del hilo ocupado se mide en `limites-del-recolector/turno`.
    const faltan = lamina.recorridos.filter(({ id }) => !suyos.has(id)).map(({ id }) => id);
    expect(faltan).toEqual(['falta-sitio', 'el-hilo-esta-con-otra']);
  });

  it.each(probados)('$caso, paso $paso', ({ caso, paso, dan, cola, archivo }) => {
    const estado = estadoDelPaso(caso, paso - 1);
    expect(contestan(estado)).toBe(`${dan}, fantasma: null`);
    expect(loQuePone('archivo/tapa', estado).includes('cerrado') ? 'cerrado' : 'abierto').toBe(archivo);
    // El aviso tarda un momento en llegar, y el dibujo puede no haberlo puesto todavía.
    if (cola === 'no') expect(estado.fantasma).not.toBe('en la cola');
  });
});

describe('lo que sujeta cada una', () => {
  const alto = (estado: Estado): number => el('foto', estado).en[1];

  it('la foto baja un poco al perder la fuerte, y se cae al perder la blanda', () => {
    expect(alto(en('fuerte'))).toBe(alto(REPOSO));
    expect(alto(en('blanda'))).toBeLessThan(alto(en('fuerte')));
    expect(alto(en('debil'))).toBeLessThan(alto(en('blanda')) - 2);
  });

  it('con el montón lleno se cae la que cuelga de la goma y no la que cuelga del cable', () => {
    const conCable = estadoDelPaso('llena-con-el-cable', 2);
    const conGoma = estadoDelPaso('falta-sitio', 1);
    expect([conCable.libres, conGoma.libres]).toEqual([0, 0]);
    expect(alto(conCable)).toBe(alto(REPOSO));
    expect(alto(conGoma)).toBeLessThan(alto(REPOSO) - 2);
  });

  it('el álbum se cae con la foto, y el cable que los une sigue entero', () => {
    const [cuelga, , cae] = [0, 1, 2].map((paso) => estadoDelPaso('un-album', paso));
    if (cuelga === undefined || cae === undefined) throw new RangeError('Faltan pasos');
    expect(el('album', cae).en[1]).toBeLessThan(el('album', cuelga).en[1] - 2);
    for (const estado of [cuelga, cae]) {
      const cable = el('album/cable', estado);
      const hasta = 'hasta' in cable ? cable.hasta : cable.en;
      const foto = el('foto', estado).en;
      expect(lejos(hasta, foto)).toBeLessThan(5);
      expect(lejos(cable.en, el('album', estado).en)).toBeLessThan(3.2);
    }
  });

  it('la fantasma apunta a la foto y no llega a tocarla', () => {
    for (const estado of [REPOSO, en('fuerte'), en('blanda')]) {
      const foto = el('foto', estado);
      const puntos = montaje(estado).solidos.filter(({ id }) => id.startsWith('fantasma/punto'));
      expect(puntos.length).toBeGreaterThan(2);
      const cerca = Math.min(...puntos.map((punto) => lejos(punto.en, foto.en)));
      expect(cerca).toBeGreaterThan('mide' in foto ? foto.mide[0] / 2 : NaN);
    }
  });

  it('la fantasma baja a la cola, y el hilo la saca de ella', () => {
    const encimaDe = (mueble: string, estado: Estado): boolean => {
      const [suyo, { en: donde }] = [el(mueble, estado), el('fantasma', estado)];
      const ancho = 'mide' in suyo ? suyo.mide[0] : NaN;
      return Math.abs(donde[0] - suyo.en[0]) < ancho / 2 && Math.abs(donde[2] - suyo.en[2]) < 2;
    };
    const [arriba, enLaCola, alFinal] = [en('fantasma'), en('cola'), en('cleaner')];
    expect(encimaDe('cola', arriba)).toBe(false);
    expect([encimaDe('cola', enLaCola), encimaDe('cleaner/mesa', enLaCola)]).toEqual([true, false]);
    expect([encimaDe('cola', alFinal), encimaDe('cleaner/mesa', alFinal)]).toEqual([false, true]);
  });
});

it('asoma un bloque por cada 32 MiB ocupados de los 256', () => {
  for (const libres of [192, 0] as const) {
    const estado: Estado = { ...REPOSO, libres };
    const encima = el('memoria', estado);
    const tapa = encima.en[1] + ('mide' in encima ? encima.mide[1] : NaN);
    const asoman = montaje(estado).solidos.filter(
      ({ id, en: [, y] }) => id.startsWith('memoria/bloque/') && y >= tapa,
    );
    expect(asoman).toHaveLength((256 - libres) / 32);
    expect(loQuePone('memoria/letrero', estado)).toContain(`${String(libres)} MiB`);
  }
});

it('en cada paso se enciende la pieza de la que se habla', () => {
  for (const { id, pasos } of lamina.recorridos)
    pasos.forEach(({ pieza }, i) => {
      const encendidos = montaje(estadoDelPaso(id, i)).solidos.filter(({ luz = 0 }) => luz > 0.6);
      expect([...new Set(encendidos.map((solido) => solido.pieza))], `${id}, paso ${String(i + 1)}`).toEqual([
        pieza,
      ]);
    });
});

describe('los tiempos que se cuentan son los de la última vez que se ejecutaron los programas', () => {
  const contado = (pieza: string): string =>
    (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join('\n');
  const conComa = (cuanto: number): string => cuanto.toFixed(1).replace('.', ',');

  it('lo que aguanta una blanda según lo que quede libre', () => {
    const [[a, durante] = [], ...otras] = renglonesDe(blandas, 'reloj').flatMap((linea) => {
      const [, libres, dura] = /con +(\d+) MiB libres, la olvidada aguanta ([\d.]+) s/u.exec(linea) ?? [];
      return libres === undefined ? [] : [[Number(libres), Number(dura)] as const];
    });
    const toca = (libres = NaN): string => conComa(libres * 0.02);
    expect(otras).toHaveLength(2);
    expect(contado('memoria')).toContain(
      `${String(a)} MiB libres le tocaban ${toca(a)} segundos y duró ${conComa(durante ?? NaN)}, con ${otras
        .map(([libres, dura], i) =>
          i === 0
            ? `${String(libres)} le tocaban ${toca(libres)} y duró ${conComa(dura)}`
            : `${String(libres)} eran ${toca(libres)} y fueron ${conComa(dura)}`,
        )
        .join(', y con ')}.`,
    );
  });

  it('lo que tarda la caché con blandas y con tope', () => {
    const [tope, conBlandas] = renglonesDe(blandas, 'cache').flatMap((linea) => {
      const [, acierta, tarda] = /(\d+) % +([\d.]+) s/u.exec(linea) ?? [];
      return acierta === undefined ? [] : [{ acierta, tarda: conComa(Number(tarda)) }];
    });
    expect(contado('blanda')).toContain(
      `tardó ${conBlandas?.tarda ?? ''} segundos con blandas y ${tope?.tarda ?? ''} con un mapa que guardaba 3000 como mucho. ` +
        `La segunda encontraba la página ya hecha el ${tope?.acierta ?? ''} % de las veces, y la primera, el ${conBlandas?.acierta ?? ''} %.`,
    );
  });
});
