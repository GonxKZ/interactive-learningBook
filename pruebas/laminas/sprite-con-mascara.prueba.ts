/** El programa de los casos escribe donde dice la cuenta, y lo que se ve en el dibujo es lo que hay en la imagen. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type {
  Casillas,
  Estado,
  Punto,
  Regla,
  Sitio,
} from '#contenido/laminas/lam-sprite-con-mascara/casos.ts';
import {
  ALTO,
  AMARILLO,
  ANCHO,
  AQUI,
  BLANCO,
  bordesDe,
  CASOS,
  CIELO,
  CRUZADA,
  DE_LA_NAVE,
  direccionDe,
  EN_EL_BORDE,
  esDeFuera,
  esDeLaNave,
  FONDO,
  guardar,
  LADO,
  NAVE,
  NEGRO,
  numeroEn,
  pintar,
  reponer,
  REPOSO,
  sePinta,
  sitioDe,
  TODOS,
  trozosDe,
} from '#contenido/laminas/lam-sprite-con-mascara/casos.ts';
import lamina from '#contenido/laminas/lam-sprite-con-mascara/lamina.ts';
import { montaje } from '#contenido/laminas/lam-sprite-con-mascara/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const pasos = (caso: string): readonly Estado[] => {
  const suyos = CASOS[caso];
  if (suyos === undefined) throw new Error(`no hay ningún caso «${caso}»`);
  return suyos;
};
const paso = (caso: string, numero: number): Estado => {
  const suyo = pasos(caso)[numero - 1];
  if (suyo === undefined) throw new Error(`«${caso}» no tiene paso ${String(numero)}`);
  return suyo;
};
const buscar = (estado: Estado, cual: string): Solido => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
const loQueDice = (estado: Estado, cual: string): string =>
  (buscar(estado, cual).impresos ?? []).map(({ texto }) => texto).join(' ');
const todosLosPasos = Object.entries(CASOS).flatMap(([caso, estados]) =>
  estados.map((estado, i) => [`${caso} ${String(i + 1)}`, estado] as const),
);

const numeros = (casillas: Casillas): readonly number[] => casillas.map(({ numero }) => numero);
const cuantas = (casillas: Casillas, quien: (de: string) => boolean): number =>
  casillas.filter(({ de }) => quien(de)).length;
const deNave = (de: string): boolean => de.startsWith('a-') || de.startsWith('b-');
const delRectangulo: readonly Sitio[] = Array.from({ length: TODOS }, (_, i) => ({
  columna: i % LADO,
  fila: Math.floor(i / LADO),
}));

/** Si un punto cae dentro de un borde cerrado. */
const dentro = (borde: readonly Punto[], x: number, z: number): boolean =>
  borde.reduce((si, [ax, az], i) => {
    const [bx, bz] = borde[(i + 1) % borde.length] ?? [ax, az];
    return az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az) ? !si : si;
  }, false);

/** Un sitio en el que la nave cabe entera, y otro cualquiera del que se puede salir por la derecha o por abajo. */
const dondeCabe = fc.record<Sitio>({
  columna: fc.integer({ min: 0, max: ANCHO - LADO }),
  fila: fc.integer({ min: 0, max: ALTO - LADO }),
});
const donde = fc.record<Sitio>({
  columna: fc.integer({ min: 0, max: ANCHO - 1 }),
  fila: fc.integer({ min: 0, max: ALTO - 1 }),
});
const unaRegla = fc.constantFrom<Regla>('mascara', 'todo', 'reservado', 'tramos');

describe('la nave', () => {
  it('es un rectángulo de 16 × 16 números, 106 de la nave y 150 de fuera', () => {
    expect(NAVE).toHaveLength(LADO);
    for (const renglon of NAVE) expect(renglon).toMatch(/^[.\dA-F]{16}$/u);
    expect(delRectangulo.filter(esDeLaNave)).toHaveLength(106);
    expect(TODOS - 106).toBe(150);
  });
});

describe('lo que hace el programa', () => {
  test.prop([donde, unaRegla, fc.integer({ min: 0, max: TODOS })])(
    'pintar escribe los píxeles que se pintan y caen dentro, y deja los demás como estaban',
    (en, regla, mirados) => {
      const imagen = pintar(FONDO, { en, regla, mirados });
      const tocadas = new Set(
        delRectangulo
          .slice(0, mirados)
          .filter((sitio) => sePinta(sitio, regla))
          .map(({ columna, fila }) => ({ columna: en.columna + columna, fila: en.fila + fila }))
          .filter(({ columna, fila }) => columna < ANCHO && fila < ALTO)
          .map((sitio) => direccionDe(sitio)),
      );
      expect(imagen).toHaveLength(ANCHO * ALTO);
      imagen.forEach((casilla, i) => {
        if (tocadas.has(i)) expect(deNave(casilla.de)).toBe(true);
        else expect(casilla).toBe(FONDO[i]);
      });
    },
  );

  test.prop([dondeCabe, unaRegla])('guardar, pintar y reponer deja la imagen como estaba', (en, regla) => {
    expect(reponer(pintar(FONDO, { en, regla }), guardar(FONDO, en), en)).toEqual(FONDO);
  });

  test.prop([dondeCabe, dondeCabe])(
    'con dos naves, reponer empezando por la última deja la imagen como estaba',
    (una, otra) => {
      const conUna = pintar(FONDO, { en: una });
      const conDos = pintar(conUna, { en: otra, quien: 'b' });
      expect(reponer(reponer(conDos, guardar(conUna, otra), otra), guardar(FONDO, una), una)).toEqual(FONDO);
    },
  );

  test.prop([donde, dondeCabe, fc.boolean()])(
    'los bordes rodean las casillas escritas, y ninguna más',
    (una, otra, recortar) => {
      // Sin recortar, lo que se sale por abajo cae fuera de la imagen: se mira solo lo que hay en ella.
      const imagen = pintar(pintar(FONDO, { en: una, recortar }), { en: otra, quien: 'b' }).slice(
        0,
        ANCHO * ALTO,
      );
      const bordes = bordesDe(imagen, ANCHO, deNave);
      imagen.forEach(({ de }, i) => {
        const { columna, fila } = sitioDe(i);
        const deLosBordes = bordes.filter((borde) => dentro(borde, columna + 0.5, fila + 0.5));
        const saldo = deLosBordes.reduce((suma, borde) => suma + (esDeFuera(borde) ? 1 : -1), 0);
        expect(saldo).toBe(deNave(de) ? 1 : 0);
      });
    },
  );
});

describe('lo que se dibuja', () => {
  it.each([['en el papel', REPOSO] as const, ...todosLosPasos])(
    'cada trozo está en una fila y sin cortes: %s',
    (_, { imagen, guardado }) => {
      for (const [casillas, ancho] of [[imagen, ANCHO] as const, [guardado ?? [], LADO] as const])
        for (const [de, { fila, desde, cuantos }] of trozosDe(casillas, ancho)) {
          if (de === 'cielo' || de === 'a-negro') continue;
          const suyas = casillas.slice(fila * ancho + desde, fila * ancho + desde + cuantos);
          expect(desde + cuantos, de).toBeLessThanOrEqual(ancho);
          expect(new Set(suyas.map((casilla) => casilla.de)), de).toEqual(new Set([de]));
        }
    },
  );

  it.each([['en el papel', REPOSO] as const, ...todosLosPasos])(
    'visto desde arriba, cada casilla enseña el color de su número: %s',
    (_, estado) => {
      const { solidos } = montaje(estado);
      const PIXEL = 0.55;
      const cielo = buscar(estado, 'cielo');
      const [x0, z0] = [cielo.en[0] - (ANCHO * PIXEL) / 2, cielo.en[2] - (ALTO * PIXEL) / 2];
      const colorDe = ({ material, tono = 0 }: Solido): string => `${material} ${tono.toFixed(2)}`;
      const colores = Array.from({ length: LADO }, (__, i) => colorDe(buscar(estado, `color-${String(i)}`)));
      const tapa = (solido: Solido, x: number, z: number): number | null => {
        if (solido.forma === 'hoja') {
          const [px, pz] = [x - solido.en[0], z - solido.en[2]];
          const esta =
            dentro(solido.hoja.contorno, px, pz) &&
            !(solido.hoja.huecos ?? []).some((uno) => dentro(uno, px, pz));
          return esta ? solido.en[1] + (solido.grosor ?? 0) : null;
        }
        if (solido.forma !== 'caja') return null;
        const [copias = 1] = solido.copias?.cuantas ?? [1];
        const [ancho, alto, fondo] = solido.mide;
        const esta =
          x > solido.en[0] - ancho / 2 &&
          x < solido.en[0] + (copias - 1) * PIXEL + ancho / 2 &&
          Math.abs(z - solido.en[2]) < fondo / 2;
        return esta ? solido.en[1] + alto : null;
      };
      const deLaImagen = solidos.filter(({ id }) => /^(?:cielo|paisaje|nave|negro|resultado)/u.test(id));
      const seVe = estado.imagen.map((__, i) => {
        const { columna, fila } = sitioDe(i);
        const [x, z] = [x0 + (columna + 0.5) * PIXEL, z0 + (fila + 0.5) * PIXEL];
        const encima = deLaImagen.reduce<{ alto: number; color: string }>(
          (antes, solido) => {
            const alto = tapa(solido, x, z);
            return alto !== null && alto > antes.alto ? { alto, color: colorDe(solido) } : antes;
          },
          { alto: 0, color: 'nada' },
        );
        return encima.color;
      });
      expect(seVe).toEqual(estado.imagen.map(({ numero }) => colores[numero]));
    },
  );

  it('la lista de tramos dice dónde empieza cada fila y cuántos son, y con ella sale la nave entera', () => {
    const lista = NAVE.map((_, fila) =>
      loQueDice(REPOSO, `tramo-${String(fila)}`)
        .split(' ')
        .map(Number),
    );
    const conLaLista = lista
      .map(([desde = 0, son = 0]) => '.'.repeat(desde) + '#'.repeat(son))
      .map((r) => r.padEnd(LADO, '.'));
    expect(conLaLista).toEqual(NAVE.map((renglon) => renglon.replaceAll(/[^.]/gu, '#')));
    expect(lista.reduce((suma, [, son = 0]) => suma + son, 0)).toBe(106);
  });
});

describe('los casos', () => {
  it('el píxel (8, 5) es un 14, y cae en la casilla 194, donde había cielo', () => {
    const dicen = pasos('uno-que-se-pinta').map((estado) => loQueDice(estado, 'pintado-numero'));
    expect(dicen).toEqual(['8', '8', '8', '8', '14', '14']);
    expect(loQueDice(paso('uno-que-se-pinta', 1), 'opaco-numero')).toBe('14');
    expect(loQueDice(paso('uno-que-se-pinta', 1), 'direccion')).toBe('6 × 30 + 13 = 193');
    expect(loQueDice(paso('uno-que-se-pinta', 4), 'direccion')).toBe('6 × 30 + 14 = 194');
    expect(paso('uno-que-se-pinta', 3).senala).toEqual({ columna: 14, fila: 6 });
    expect(paso('uno-que-se-pinta', 4).imagen[194]?.numero).toBe(CIELO);
    expect(paso('uno-que-se-pinta', 5).imagen[194]?.numero).toBe(AMARILLO);
  });

  it('en la esquina sigue la estrella, y la cuenta pasa a la casilla de al lado', () => {
    expect(pasos('uno-que-se-salta').map((estado) => loQueDice(estado, 'respetado-numero'))).toEqual([
      '15',
      '15',
      '15',
    ]);
    expect(pasos('uno-que-se-salta').map((estado) => loQueDice(estado, 'direccion'))).toEqual([
      '1 × 30 + 6 = 36',
      '1 × 30 + 6 = 36',
      '1 × 30 + 7 = 37',
    ]);
  });

  it('sin la máscara se escriben los 256, y la estrella de la esquina pasa de 15 a 0', () => {
    const { imagen } = paso('sin-mascara', 3);
    expect(cuantas(imagen, deNave)).toBe(256);
    expect(cuantas(imagen, (de) => de === 'a-negro')).toBe(150);
    expect(pasos('sin-mascara').map((estado) => loQueDice(estado, 'respetado-numero'))).toEqual([
      '15',
      '15',
      '0',
      '0',
      '15',
    ]);
  });

  it('una cabina negra se pinta con la máscara, y con el 0 reservado es un agujero de seis casillas', () => {
    const [negra, agujero] = [paso('cabina-negra', 2).imagen, paso('cabina-negra', 4).imagen];
    const distintas = negra.flatMap(({ numero }, i) => (numero === agujero[i]?.numero ? [] : [i]));
    expect(distintas).toHaveLength(6);
    for (const i of distintas) {
      expect(negra[i]?.numero).toBe(NEGRO);
      expect(agujero[i]?.numero).toBe(CIELO);
    }
    expect(['uno-numero', 'cero-numero'].map((cual) => loQueDice(paso('cabina-negra', 2), cual))).toEqual([
      '1',
      '0',
    ]);
    expect(['uno-numero', 'cero-numero'].map((cual) => loQueDice(paso('cabina-negra', 4), cual))).toEqual([
      '= 0',
      '= 0',
    ]);
  });

  it('al moverla sin borrar quedan trozos de la vieja, y guardando lo de debajo, ninguno', () => {
    const conRastro = paso('rastro', 3).imagen;
    const limpia = paso('guardar-y-reponer', 5).imagen;
    expect(cuantas(conRastro, (de) => de.startsWith('a-'))).toBeGreaterThan(0);
    expect(cuantas(limpia, deNave)).toBe(106);
    expect(numeros(paso('guardar-y-reponer', 3).imagen)).toEqual(numeros(FONDO));
  });

  it('dos naves: manda la última, y en la esquina de la segunda sigue un 15 de la primera', () => {
    const [segunda, primera] = [paso('dos-naves', 2).imagen, paso('dos-naves', 4).imagen];
    expect(cuantas(segunda, (de) => de.startsWith('b-'))).toBe(106);
    expect(cuantas(primera, (de) => de.startsWith('a-'))).toBe(106);
    expect(cuantas(segunda, (de) => de.startsWith('a-'))).toBe(cuantas(primera, (de) => de.startsWith('b-')));
    const esquina = segunda[direccionDe(CRUZADA)];
    expect(esquina?.numero).toBe(BLANCO);
    expect(esquina?.de.startsWith('a-')).toBe(true);
  });

  it('reponiendo primero lo de la primera vuelve media nave, y al revés queda el cielo limpio', () => {
    expect(cuantas(paso('en-mal-orden', 2).imagen, (de) => de.startsWith('a-'))).toBe(0);
    const fantasma = cuantas(paso('en-mal-orden', 3).imagen, (de) => de.startsWith('a-'));
    expect(fantasma).toBeGreaterThan(106 / 3);
    expect(fantasma).toBeLessThan((106 * 2) / 3);
    expect(cuantas(paso('en-mal-orden', 4).imagen, (de) => de.startsWith('a-'))).toBe(106);
    expect(paso('en-mal-orden', 5).imagen).toEqual(FONDO);
  });

  it('lo que se sale por la derecha entra por la izquierda, una fila más abajo', () => {
    expect(loQueDice(paso('por-la-derecha', 2), 'direccion')).toBe('10 × 30 + 32 = 332');
    expect(sitioDe(332)).toEqual({ columna: 2, fila: 11 });
    expect(paso('por-la-derecha', 2).senala).toEqual({ columna: 2, fila: 11 });
    const { imagen } = paso('por-la-derecha', 3);
    expect(imagen).toHaveLength(ANCHO * ALTO);
    expect(imagen[332]?.numero).toBe(BLANCO);
    const fuera = delRectangulo.filter(
      (sitio) => esDeLaNave(sitio) && EN_EL_BORDE.columna + sitio.columna >= ANCHO,
    );
    expect(cuantas(imagen, (de) => de.startsWith('b-'))).toBe(fuera.length);
    const recortada = paso('por-la-derecha', 4).imagen;
    expect(cuantas(recortada, (de) => de.startsWith('b-'))).toBe(0);
    expect(cuantas(recortada, (de) => de.startsWith('a-'))).toBe(106 - fuera.length);
    // Las diez columnas que dice el texto.
    expect(ANCHO - EN_EL_BORDE.columna).toBe(10);
  });

  it('con un 31 en la cuenta, cada fila de la nave se corre una casilla más que la de encima', () => {
    expect(loQueDice(paso('otro-ancho', 1), 'direccion')).toBe('6 × 31 + 14 = 200');
    expect(paso('otro-ancho', 1).senala).toEqual({ columna: 20, fila: 6 });
    const { imagen } = paso('otro-ancho', 3);
    expect(cuantas(imagen, deNave)).toBe(106);
    for (const sitio of delRectangulo.filter(esDeLaNave)) {
      const bien = direccionDe({ columna: AQUI.columna + sitio.columna, fila: AQUI.fila + sitio.fila });
      expect(imagen[bien + AQUI.fila + sitio.fila]?.numero).toBe(numeroEn(sitio));
    }
    // El de la cabina ha caído seis más allá, y la última fila, dieciséis.
    expect(loQueDice(paso('otro-ancho', 2), 'pintado-numero')).toBe(String(AMARILLO));
    expect(AQUI.fila + NAVE.length - 1).toBe(16);
    expect(paso('otro-ancho', 4).imagen).toEqual(REPOSO.imagen);
  });

  it('por tramos se pinta la misma nave que con la máscara', () => {
    expect(paso('sin-preguntar', 4).imagen).toEqual(REPOSO.imagen);
    expect(cuantas(paso('sin-preguntar', 2).imagen, deNave)).toBe(2);
    expect(loQueDice(REPOSO, 'tramo-0')).toBe('7 2');
    expect(loQueDice(REPOSO, 'tramo-9')).toBe('3 10');
  });

  it('cambiar el 8 no escribe en la imagen, y cambia el cielo y seis píxeles de la nave', () => {
    const [noche, ocaso] = [paso('otro-ocho', 1), paso('otro-ocho', 2)];
    expect(numeros(ocaso.imagen)).toEqual(numeros(noche.imagen));
    const deColor = (estado: Estado, cual: string): string => buscar(estado, cual).material;
    expect(deColor(ocaso, 'cielo')).not.toBe(deColor(noche, 'cielo'));
    expect(deColor(ocaso, 'sprite-13-5')).toBe(deColor(ocaso, 'cielo'));
    expect(buscar(ocaso, 'sprite-13-5').copias?.cuantas[0]).toBe(6);
  });
});

describe('las cuentas de los relatos', () => {
  const [deLaNave, deFuera] = [106, 150];

  it('mirar los 256 cuesta más de seis veces lo que copiar los dieciséis tramos', () => {
    // Leer, comparar, no saltar y escribir; leer, comparar y saltar, que son 7 y al menos uno más.
    const [pintado, saltado] = [4 + 2 + 3 + 2, 4 + 2 + 8];
    expect([pintado * deLaNave, saltado * deFuera]).toEqual([1166, 2100]);
    const porTramos = 5 * NAVE.length + 4 * deLaNave;
    expect(porTramos).toBe(504);
    expect(Math.floor((1166 + 2100) / porTramos)).toBe(6);
  });

  it('la lista ocupa 138 bytes, y el rectángulo con una máscara de bits, 288', () => {
    expect(deLaNave + 2 * NAVE.length).toBe(138);
    expect(TODOS + TODOS / 8).toBe(288);
  });

  it('las dos naves se pisan en 17 casillas', () => {
    expect(deLaNave - cuantas(paso('dos-naves', 2).imagen, (de) => de.startsWith('a-'))).toBe(17);
  });

  it('hay nueve estrellas, y tres están debajo de la nave', () => {
    expect(cuantas(FONDO, (de) => de.startsWith('paisaje')) > 0).toBe(true);
    expect(FONDO.filter(({ numero }) => numero === BLANCO)).toHaveLength(9);
    expect((REPOSO.guardado ?? []).filter(({ numero }) => numero === BLANCO)).toHaveLength(3);
  });
});

describe('lo que cuentan los pasos', () => {
  it('los números que se leen son los de los estados', () => {
    const texto = (caso: string, numero: number): string =>
      lamina.recorridos.find(({ id }) => id === caso)?.pasos[numero - 1]?.texto ?? '';
    expect(texto('uno-que-se-pinta', 1)).toContain(
      `(${String(DE_LA_NAVE.columna)}, ${String(DE_LA_NAVE.fila)})`,
    );
    expect(texto('uno-que-se-pinta', 3)).toContain('columna 14, fila 6');
    expect(texto('uno-que-se-pinta', 4)).toContain('194');
    expect(texto('sin-mascara', 1)).toMatch(/256.*150/u);
    expect(texto('dos-naves', 1)).toContain(
      `la columna ${String(CRUZADA.columna)} y la fila ${String(CRUZADA.fila)}`,
    );
    expect(texto('por-la-derecha', 2)).toContain('332, que es la fila 11, columna 2');
    expect(AQUI).toEqual({ columna: 6, fila: 1 });
  });
});
