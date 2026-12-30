/** El nivel de la lámina se corta, se mira y se pinta de verdad, y el dibujo enseña lo que sale de esas cuentas. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  CASOS,
  CON_PASO,
  NIVEL,
  REPOSO,
  abiertosEn,
  cortesDe,
  estaMarcada,
  haLlegado,
} from '#contenido/laminas/lam-cauce-de-quake/casos.ts';
import type { Construido, Estado } from '#contenido/laminas/lam-cauce-de-quake/casos.ts';
import {
  CABEN,
  NADA,
  PANTALLA,
  VACIA,
  aLaVista,
  cercaEn,
  figuraDe,
  hacerImagen,
  ocupa,
  pasanLaPrueba,
  pasar,
} from '#contenido/laminas/lam-cauce-de-quake/imagen.ts';
import type { Imagen, Ojo, Pixel } from '#contenido/laminas/lam-cauce-de-quake/imagen.ts';
import lamina from '#contenido/laminas/lam-cauce-de-quake/lamina.ts';
import * as dibujo from '#contenido/laminas/lam-cauce-de-quake/montaje.ts';
import { montaje } from '#contenido/laminas/lam-cauce-de-quake/montaje.ts';
import { bajaHasta, nodosDe, rectaPor, seVe } from '#contenido/laminas/lam-cauce-de-quake/nivel.ts';
import type { Paso, Punto } from '#contenido/laminas/lam-cauce-de-quake/nivel.ts';
import { ESCALON } from '#contenido/laminas/lam-cauce-de-quake/taller.ts';
import { islas } from '#contenido/laminas/lam-cauce-de-quake/regiones.ts';
import type { Fila, Isla } from '#contenido/laminas/lam-cauce-de-quake/regiones.ts';
import { cuerposDe } from '#dominio/grabado/cuerpos.ts';
import { camaraDeEstampa, girar } from '#dominio/grabado/geometria.ts';
import { atravesar } from '#dominio/grabado/convexos.ts';
import { altoDeLetra, letrerosDe, SE_QUITA } from '#dominio/libro/legible.ts';
import { miradaDe } from '#dominio/libro/llamadas.ts';
import type { Mirada } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { por, resta, suma } from '#dominio/montaje/algebra.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { ANCHOS } from './anchos.ts';

/* — Contornos ————————————————————————————————————————————————————————————————————————————————————— */

const dentroDelAnillo = (anillo: readonly Pixel[], [x, y]: Pixel): boolean =>
  anillo.reduce((dentro, [ax, ay], i) => {
    const [bx, by] = anillo[(i + 1) % anillo.length] ?? [ax, ay];
    return ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !dentro : dentro;
  }, false);
const dentroDe = ({ contorno, huecos }: Isla, punto: Pixel): boolean =>
  dentroDelAnillo(contorno, punto) && !huecos.some((hueco) => dentroDelAnillo(hueco, punto));
/** Con signo: positiva si se recorre como las agujas del reloj. */
const area = (anillo: readonly Pixel[]): number =>
  anillo.reduce((suma, [ax, ay], i) => {
    const [bx, by] = anillo[(i + 1) % anillo.length] ?? [ax, ay];
    return suma + (ax * by - bx * ay) / 2;
  }, 0);

/** Una mancha cualquiera hecha de casillas, como filas de trozos. */
const enFilas = (casillas: readonly (readonly boolean[])[]): readonly Fila[] =>
  casillas.map((fila, y) => ({
    y0: y,
    y1: y + 1,
    trozos: fila.flatMap((esta, x): readonly (readonly [number, number])[] => {
      if (!esta || fila[x - 1] === true) return [];
      const fin = fila.findIndex((otra, i) => i > x && !otra);
      return [[x, fin === -1 ? fila.length : fin]];
    }),
  }));
/** Los grupos de casillas que se tocan por un lado. */
function gruposDe(casillas: readonly (readonly boolean[])[]): number {
  const vistas = new Set<string>();
  let grupos = 0;
  for (const [y, fila] of casillas.entries())
    for (const [x, esta] of fila.entries()) {
      if (!esta || vistas.has(`${String(x)} ${String(y)}`)) continue;
      grupos += 1;
      const quedan: Pixel[] = [[x, y]];
      while (quedan.length > 0) {
        const [a, b] = quedan.pop() ?? [x, y];
        if (casillas[b]?.[a] !== true || vistas.has(`${String(a)} ${String(b)}`)) continue;
        vistas.add(`${String(a)} ${String(b)}`);
        quedan.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]);
      }
    }
  return grupos;
}
const MANCHAS = fc
  .tuple(fc.integer({ min: 1, max: 8 }), fc.integer({ min: 1, max: 8 }))
  .chain(([ancho, alto]) =>
    fc.array(fc.array(fc.boolean(), { minLength: ancho, maxLength: ancho }), {
      minLength: alto,
      maxLength: alto,
    }),
  );

describe('el contorno de lo que se ve', () => {
  test.prop([MANCHAS])('encierra las mismas casillas, y una isla por cada grupo', (casillas) => {
    const todas = islas(enFilas(casillas));
    for (const [y, fila] of casillas.entries())
      for (const [x, esta] of fila.entries())
        expect(todas.filter((isla) => dentroDe(isla, [x + 0.5, y + 0.5]))).toHaveLength(esta ? 1 : 0);
    expect(todas).toHaveLength(gruposDe(casillas));
  });

  test.prop([MANCHAS])('va como las agujas del reloj, y el de los huecos, al revés', (casillas) => {
    const todas = islas(enFilas(casillas));
    expect(todas.every(({ contorno }) => area(contorno) > 0)).toBe(true);
    expect(todas.flatMap(({ huecos }) => huecos).every((hueco) => area(hueco) < 0)).toBe(true);
    const suma = todas
      .flatMap(({ contorno, huecos }) => [contorno, ...huecos])
      .reduce((total, uno) => total + area(uno), 0);
    expect(suma).toBeCloseTo(casillas.flat().filter(Boolean).length, 9);
  });
});

/* — El nivel ————————————————————————————————————————————————————————————————————————————————————— */

/** Un punto cualquiera de dentro del nivel, sin pegarse a ninguna pared. */
const sitioEn = ({ hojas, caras }: Construido): fc.Arbitrary<Punto> =>
  fc
    .constantFrom(...hojas)
    .chain(({ marco: [x0, y0, x1, y1] }) =>
      fc.tuple(fc.double({ min: x0, max: x1, noNaN: true }), fc.double({ min: y0, max: y1, noNaN: true })),
    )
    .filter((punto) =>
      caras.every(({ eje, en, desde, hasta }) => {
        const otro = eje === 0 ? 1 : 0;
        return Math.abs(punto[eje] - en) > 0.3 || punto[otro] < desde - 0.3 || punto[otro] > hasta + 0.3;
      }),
    );
const hojaDe = ({ arbol }: Construido, punto: Punto): number => {
  const { fin } = bajaHasta(arbol, punto);
  return fin.clase === 'hoja' ? fin.numero : 0;
};
const seVeDesde = ({ listas }: Construido, una: number, otra: number): boolean =>
  listas.get(una)?.has(otra) ?? false;
const cuantasVe = ({ listas }: Construido): number =>
  [...listas.values()].reduce((suma, vistas) => suma + vistas.size, 0);

describe('el nivel, cortado en hojas', () => {
  test.prop([sitioEn(NIVEL)])('un punto acaba en la hoja que lo rodea', (punto) => {
    const { fin } = bajaHasta(NIVEL.arbol, punto);
    const [x0, y0, x1, y1] = fin.marco;
    expect(fin.clase).toBe('hoja');
    expect(punto[0] >= x0 && punto[0] <= x1 && punto[1] >= y0 && punto[1] <= y1).toBe(true);
  });

  test.prop([sitioEn(NIVEL), sitioEn(NIVEL)])('dentro de una hoja no hay nada en medio', (uno, otro) => {
    fc.pre(hojaDe(NIVEL, uno) === hojaDe(NIVEL, otro));
    expect(seVe(NIVEL.caras, uno, otro)).toBe(true);
  });

  it('nueve cortes separan las salas y el pilar, y los otros diez solo quitan lo de fuera', () => {
    expect(cortesDe(NIVEL.arbol)).toHaveLength(9);
    expect(nodosDe(NIVEL.arbol)).toHaveLength(19);
    expect(NIVEL.hojas).toHaveLength(9);
    expect(NIVEL.caras).toHaveLength(38);
  });
});

describe('buscar una recta que quepa por unos huecos', () => {
  const hasta = (max: number, min = 0.05): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });
  /** Una recta cualquiera y huecos abiertos alrededor de ella, cada vez más lejos. Alguna recta pasa seguro: esa. */
  const CON_SALIDA = fc
    .tuple(
      hasta(2, -2),
      fc.array(fc.tuple(hasta(4, 0.5), hasta(3), hasta(3)), { minLength: 2, maxLength: 7 }),
    )
    .map(([sube, huecos]) => {
      let x = 0;
      return huecos.map(([avanza, arriba, abajo], i): Paso => {
        x += avanza;
        return { de: i, a: i + 1, izquierda: [x, sube * x + arriba], derecha: [x, sube * x - abajo] };
      });
    });

  test.prop([CON_SALIDA])('si hay alguna, la encuentra, y pasa por todos', (huecos) => {
    const [p, q] = rectaPor(huecos) ?? [];
    if (p === undefined || q === undefined) throw new Error('no ha encontrado ninguna');
    if (huecos.length > 1)
      for (const { izquierda, derecha } of huecos) {
        const y = p[1] + ((q[1] - p[1]) * (izquierda[0] - p[0])) / (q[0] - p[0]);
        expect(y).toBeGreaterThan(derecha[1]);
        expect(y).toBeLessThan(izquierda[1]);
      }
  });

  it('no la hay si los huecos no se alinean', () => {
    const hueco = (x: number, abajo: number): Paso => ({
      de: 0,
      a: 1,
      izquierda: [x, abajo + 1],
      derecha: [x, abajo],
    });
    expect(rectaPor([hueco(0, 0), hueco(1, 3), hueco(2, 0)])).toBeNull();
    expect(rectaPor([hueco(0, 0), hueco(1, 3), hueco(2, 6)])).not.toBeNull();
  });
});

describe('las listas de lo que se ve', () => {
  const niveles = [
    ['el de siempre', NIVEL],
    ['con el paso nuevo', CON_PASO],
  ] as const;
  for (const [cual, nivel] of niveles) {
    test.prop([sitioEn(nivel), sitioEn(nivel)])(
      `en ${cual}, si desde un punto se ve otro, su hoja está en la lista`,
      (uno, otro) => {
        fc.pre(seVe(nivel.caras, uno, otro));
        expect(seVeDesde(nivel, hojaDe(nivel, uno), hojaDe(nivel, otro))).toBe(true);
      },
    );

    it(`en ${cual}, si una hoja ve a otra, la otra la ve a ella`, () => {
      for (const { numero: una } of nivel.hojas)
        for (const { numero: otra } of nivel.hojas)
          expect(seVeDesde(nivel, una, otra)).toBe(seVeDesde(nivel, otra, una));
    });
  }

  it('se llenan 57 de los 81 sitios, y 71 cuando se abre el paso', () => {
    expect(cuantasVe(NIVEL)).toBe(57);
    expect(cuantasVe(CON_PASO)).toBe(71);
  });

  it('las rectas que se dibujan van de una pared a otra sin cruzar ninguna', () => {
    const rayas = Object.values(CASOS)
      .flat()
      .flatMap(({ trazos }) => trazos.vista ?? []);
    expect(rayas).toHaveLength(4);
    for (const { puntos } of rayas) {
      const [de, a] = [puntos.at(0), puntos.at(-1)];
      expect(de !== undefined && a !== undefined && seVe(NIVEL.caras, de, a)).toBe(true);
    }
  });
});

/* — La imagen ————————————————————————————————————————————————————————————————————————————————————— */

const OJOS_DE = (nivel: Construido): fc.Arbitrary<Ojo> =>
  fc.record({ en: sitioEn(nivel), rumbo: fc.double({ min: 0, max: 360, noNaN: true }) });
const conSuLista = (nivel: Construido, ojo: Ojo): Imagen =>
  hacerImagen(nivel.arbol, ojo, (hoja) => seVeDesde(nivel, hojaDe(nivel, ojo.en), hoja));
const conTodo = (nivel: Construido, ojo: Ojo): Imagen => hacerImagen(nivel.arbol, ojo, () => true);
const pintada = ({ tramos }: Imagen): readonly string[] =>
  tramos.map(({ de, v, u, cuantos }) => [de, v, u, cuantos].join(' '));

describe('una imagen, desde cualquier sitio y hacia cualquier lado', () => {
  test.prop([OJOS_DE(NIVEL)], { numRuns: 60 })(
    'cada línea se reparte entera, sin huecos y sin que se pise nadie',
    (ojo) => {
      const { tramos } = conSuLista(NIVEL, ojo);
      for (let v = 0; v < PANTALLA.alto; v += 1) {
        const suyos = tramos.filter((tramo) => tramo.v === v);
        const donde = suyos.reduce((hasta, { u, cuantos }) => {
          expect(u).toBe(hasta);
          return hasta + cuantos;
        }, 0);
        expect(donde).toBe(PANTALLA.ancho);
      }
    },
  );

  test.prop([OJOS_DE(NIVEL)], { numRuns: 60 })(
    'con el turno del árbol sale siempre lo que está más cerca',
    (ojo) => {
      const { poligonos, tramos } = conSuLista(NIVEL, ojo);
      const de = new Map(poligonos.map((uno) => [uno.id, uno]));
      for (const { de: quien, v, u, cuantos } of tramos.filter((tramo) => tramo.v % 7 === 0)) {
        const suyo = de.get(quien);
        const medio: Pixel = [u + cuantos / 2, v + 0.5];
        const abiertos = poligonos.filter((uno) => {
          const trozo = ocupa(uno, v);
          return trozo !== null && trozo[0] <= Math.floor(medio[0]) && Math.floor(medio[0]) < trozo[1];
        });
        const cercas = abiertos.map((uno) => cercaEn(uno, medio));
        expect(suyo === undefined ? 0 : cercaEn(suyo, medio)).toBeGreaterThan(Math.max(...cercas) - 2e-3);
      }
    },
  );

  test.prop([OJOS_DE(NIVEL)], { numRuns: 60 })('con la lista sale la misma imagen que sin ella', (ojo) => {
    expect(pintada(conSuLista(NIVEL, ojo))).toEqual(pintada(conTodo(NIVEL, ojo)));
  });

  test.prop([OJOS_DE(CON_PASO)], { numRuns: 40 })('y con el paso abierto, también', (ojo) => {
    expect(pintada(conSuLista(CON_PASO, ojo))).toEqual(pintada(conTodo(CON_PASO, ojo)));
  });
});

/* — La caché ——————————————————————————————————————————————————————————————————————————————————————— */

describe('una lista con poco sitio', () => {
  test.prop([OJOS_DE(NIVEL), fc.integer({ min: 0, max: 14 })], { numRuns: 40 })(
    'se quedan los que llegan antes, y donde faltan los demás no hay nadie',
    (ojo, sitio) => {
      const [entera, corta] = [undefined, sitio].map((cabe) =>
        hacerImagen(NIVEL.arbol, ojo, () => true, [], cabe),
      );
      if (entera === undefined || corta === undefined) throw new Error('faltan imágenes');
      expect(corta.poligonos).toEqual(entera.poligonos.slice(0, sitio));
      const dentro = new Set(corta.poligonos.map(({ id }) => id));
      // Lo que se veía de los que caben se sigue viendo, porque los que faltan iban detrás de todos ellos.
      const deLosQueCaben = ({ tramos }: Imagen) => tramos.filter(({ de }) => dentro.has(de));
      expect(deLosQueCaben(corta)).toEqual(deLosQueCaben(entera));
    },
  );
});

describe('la caché', () => {
  test.prop([fc.array(OJOS_DE(NIVEL), { minLength: 1, maxLength: 8 })], { numRuns: 40 })(
    'los bloques llenan los 80 KB sin pisarse, y se hace lo que falta y nada más',
    (vistas) => {
      let cache = VACIA;
      for (const ojo of vistas) {
        const { superficies } = conSuLista(NIVEL, ojo);
        const { cache: despues, hechas } = pasar(cache, superficies);
        const enOrden = despues.bloques.toSorted((a, b) => a.en - b.en);
        const fin = enOrden.reduce((hasta, { en, bytes }) => {
          expect(en).toBe(hasta);
          return hasta + bytes;
        }, 0);
        expect(fin).toBe(CABEN);
        const nombre = ({ id, tamano }: { id: string; tamano: number }): string => `${id} ${String(tamano)}`;
        const queria = new Set(superficies.map(nombre));
        expect(hechas.every((una) => queria.has(nombre(una)))).toBe(true);
        cache = despues;
      }
    },
  );
});

describe('una explosión', () => {
  it('se rehacen las paredes que alcanza y, al apagarse, una vez más las mismas', () => {
    const hechas = (paso: number): readonly string[] =>
      (CASOS['una-explosion']?.[paso - 1]?.hechas ?? []).map(({ id }) => id).toSorted();
    expect(CASOS['una-explosion']?.[2]?.explosion).toBeNull();
    expect(hechas(2)).toHaveLength(9);
    expect(hechas(3)).toEqual(hechas(2));
  });
});

/* — El dibujo —————————————————————————————————————————————————————————————————————————————————————— */

const PASOS: readonly (readonly [string, Estado])[] = [
  ['en el papel', REPOSO],
  ...Object.entries(CASOS).flatMap(([cual, pasos]) =>
    pasos.map((estado, i): readonly [string, Estado] => [`${cual} ${String(i + 1)}`, estado]),
  ),
];
const queEmpiezanPor = (estado: Estado, por: string): readonly Solido[] =>
  montaje(estado).solidos.filter(({ id }) => id.startsWith(por));
const suSolido = (estado: Estado, cual: string): Solido => {
  const suyo = montaje(estado).solidos.find(({ id }) => id === cual);
  if (suyo === undefined) throw new Error(`no hay ningún sólido ${cual}`);
  return suyo;
};
const loQuePone = ({ impresos }: Solido): readonly string[] => (impresos ?? []).map(({ texto }) => texto);
const anillosDe = (solido: Solido): readonly (readonly Pixel[])[] =>
  solido.forma === 'hoja' ? [solido.hoja.contorno, ...(solido.hoja.huecos ?? [])] : [];
/** Lo que no está en un paso se guarda en un cuadrado de una décima de lado. */
const GUARDADO = 0.01;
/** Lo que ocupa un recorte en la mesa, sin contar los huecos. */
const ocupaEnLaMesa = (solido: Solido): number => {
  const [fuera = 0, ...huecos] = anillosDe(solido).map((anillo) => Math.abs(area(anillo)));
  return huecos.reduce((queda, uno) => queda - uno, fuera);
};
const puestos = (solidos: readonly Solido[]): readonly Solido[] =>
  solidos.filter((solido) => solido.forma === 'hoja' && Math.abs(ocupaEnLaMesa(solido) - GUARDADO) > 1e-6);
const PIXEL = 8.3 / PANTALLA.ancho;
/** El rectángulo de la mesa que tapa un sólido visto desde arriba, ya girado. */
const vistoDesdeArriba = (solido: Solido): readonly [x0: number, z0: number, x1: number, z1: number] => {
  const puntos = cuerposDe(solido).flatMap(({ vertices }) => vertices);
  const [xs, zs] = [puntos.map(([x]) => x), puntos.map(([, , z]) => z)];
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
};

describe.each(PASOS)('el dibujo de %s', (_, estado) => {
  const { nivel, marcas, enJuego, imagen, barrido } = estado;

  it('en cada lista pone las hojas que tiene', () => {
    for (const { numero } of nivel.hojas)
      expect(loQuePone(suSolido(estado, `lista/${String(numero)}`))).toEqual(
        (estado.filas.get(numero) ?? []).map(String),
      );
  });

  it('en el árbol, cada hoja lleva su marca y solo se levantan las que se miran', () => {
    const ramas = queEmpiezanPor(estado, 'rama/');
    for (const { numero } of nivel.hojas) {
      const suya = ramas.find((solido) => loQuePone(solido).join('') === String(numero));
      if (estado.cortes < 9) {
        expect(suya).toBeUndefined();
        continue;
      }
      if (suya === undefined || !('mide' in suya)) throw new Error(`falta la hoja ${String(numero)}`);
      const marca = suSolido(estado, `${suya.id}/marca`);
      const puesta = enJuego ? marcas.de.get(numero) : undefined;
      expect(loQuePone(marca)).toEqual(puesta === undefined ? [] : [String(puesta)]);
      const alta = suya.mide[1] > 0.3;
      if (!haLlegado(estado, 'marcas')) expect(alta).toBe(true);
      else if (haLlegado(estado, 'recorrido')) expect(alta).toBe(imagen.recorrido.hojas.has(numero));
      else expect(alta).toBe(estaMarcada(marcas, numero));
    }
  });

  it('por donde se ha bajado en el árbol, los hilos son de cobre', () => {
    const tendidos = queEmpiezanPor(estado, 'rama/').filter(
      (uno) => uno.forma === 'hilo' && Math.hypot(...resta(uno.hasta, uno.en)) > 0.1,
    );
    expect(tendidos).toHaveLength(2 * estado.cortes);
    for (const { id, material } of tendidos) {
      const tarjeta = suSolido(estado, id.replace('/hilo', ''));
      const levantada = 'mide' in tarjeta && tarjeta.mide[1] > 0.3;
      expect(material, id).toBe(levantada ? 'cobre' : 'resina');
    }
  });

  it('hay un aro por cada polígono, y van apilados por su turno', () => {
    const aros = puestos(queEmpiezanPor(estado, 'aristas/').filter(({ id }) => /\d$/u.test(id)));
    expect(aros).toHaveLength(haLlegado(estado, 'aristas') ? imagen.poligonos.length : 0);
    const turnos = imagen.poligonos.map(({ turno }) => turno);
    expect(turnos).toEqual(turnos.toSorted((a, b) => a - b));
    const altos = aros.map(({ en }) => en[1]);
    expect(altos).toEqual(altos.toSorted((a, b) => b - a));
  });

  it('los tramos cubren la pantalla hasta donde se ha llegado', () => {
    const trozos = puestos(queEmpiezanPor(estado, 'tramos/').filter(({ id }) => /^tramos\/\d+$/u.test(id)));
    const cubierto = trozos.reduce((suma, uno) => suma + ocupaEnLaMesa(uno), 0);
    const lineas = !haLlegado(estado, 'tramos') ? 0 : barrido === PANTALLA.ancho ? 200 : 100;
    // De cada diez líneas se enseña la de en medio. Lo que no es de nadie se queda sin tapar.
    const sinDueno = estado.imagen.tramos
      .filter(({ de, v }) => de === NADA && v % 10 === 5)
      .reduce((suma, { cuantos }) => suma + cuantos * 10, 0);
    expect(cubierto).toBeCloseTo((PANTALLA.ancho * lineas - (lineas === 0 ? 0 : sinDueno)) * PIXEL ** 2, 6);
    const ojos = queEmpiezanPor(estado, 'tramos/ojos/').flatMap((uno) =>
      'mide' in uno && uno.mide[1] > 0.3 ? [uno.mide[0] + 0.01] : [],
    );
    const enLaLinea = haLlegado(estado, 'tramos')
      ? aLaVista(imagen).filter(({ u: [desde] }) => desde < barrido)
      : [];
    expect(ojos).toHaveLength(enLaLinea.length);
    expect(ojos.reduce((suma, uno) => suma + uno, 0)).toBeCloseTo(
      (haLlegado(estado, 'tramos') ? barrido : 0) * PIXEL,
      6,
    );
  });

  it('las tablas de la imagen van de un borde al otro', () => {
    const tablas = puestos(queEmpiezanPor(estado, 'imagen/').filter(({ id }) => /^imagen\/\d+$/u.test(id)));
    const ancho = tablas.reduce((suma, tabla) => {
      const xs = (anillosDe(tabla)[0] ?? []).map(([x]) => x);
      return suma + Math.max(...xs) - Math.min(...xs);
    }, 0);
    expect(ancho).toBeCloseTo(haLlegado(estado, 'imagen') ? 8.3 : 0, 6);
  });

  it.each(['aristas', 'tramos', 'imagen', 'profundidad'])('en %s, nada se sale del cristal', (cual) => {
    const [x0, z0, x1, z1] = vistoDesdeArriba(suSolido(estado, `${cual}/cristal`));
    // Las láminas en cuesta asoman lo que miden de canto.
    const canto = 0.07;
    const seSalen = queEmpiezanPor(estado, `${cual}/`)
      .filter(({ id }) => id !== `${cual}/nombre`)
      .filter((solido) => {
        const [a, b, c, d] = vistoDesdeArriba(solido);
        return a < x0 - canto || b < z0 - canto || c > x1 + canto || d > z1 + canto;
      });
    expect(seSalen.map(({ id }) => id)).toEqual([]);
  });

  it('los escalones de la luz suman lo que mide cada punto de la pared', () => {
    const escalones = puestos(queEmpiezanPor(estado, 'luz/').filter(({ id }) => /^luz\/\d+\//u.test(id)));
    const volumen = escalones.reduce((suma, uno) => suma + ocupaEnLaMesa(uno), 0);
    const medidas = (estado.medidas ?? []).map((una) => Math.min(15, Math.floor(una / ESCALON)));
    expect(volumen).toBeCloseTo(medidas.reduce((suma, una) => suma + una, 0) * 0.82 * 0.58, 6);
  });

  it('cada gajo del anillo ocupa lo que su superficie en la memoria', () => {
    const gajos = puestos(queEmpiezanPor(estado, 'cache/'));
    const guardadas = estado.cache.bloques.flatMap(({ de }) => (de === null ? [] : [de]));
    expect(gajos.map(({ id }) => id).toSorted()).toEqual(
      guardadas.map(({ id, tamano }) => `cache/${id}/${String(tamano)}`).toSorted(),
    );
    const anillo = Math.PI * (2.9 ** 2 - 1.35 ** 2);
    for (const { id, tamano, bytes } of guardadas) {
      const suyo = ocupaEnLaMesa(suSolido(estado, `cache/${id}/${String(tamano)}`));
      expect(Math.abs(suyo / anillo - bytes / CABEN)).toBeLessThan(0.008);
    }
  });
});

describe('el monstruo', () => {
  it.each(PASOS.filter(([, estado]) => haLlegado(estado, 'monstruo')))(
    'en %s se ven de él los píxeles que pasan la prueba',
    (_, estado) => {
      const suyos = puestos(queEmpiezanPor(estado, 'imagen/monstruo/'));
      const dibujados = suyos.reduce((suma, uno) => suma + ocupaEnLaMesa(uno), 0) / PIXEL ** 2;
      const { pasan } = pasanLaPrueba(figuraDe(estado.ojo, estado.monstruo), estado.imagen);
      // Las líneas se dibujan de dos en dos, y en los bordes se va algún píxel.
      expect(Math.abs(dibujados - pasan)).toBeLessThanOrEqual(0.02 * pasan + 4);
    },
  );
});

describe('el relieve de la profundidad', () => {
  /** La mesa con su cristal, y lo que mide de canto cada lámina. */
  const [ENCIMA, CANTO] = [0.4, 0.06];
  /** Los puntos de una lámina, ya en su sitio. La que está de frente es maciza, y lo que sube es su grosor. */
  const puntosDe = (solido: Solido): readonly V3[] => {
    if (solido.forma !== 'hoja') return [];
    const { en, giro, grosor = 0 } = solido;
    return solido.hoja.contorno.map(([x, z]): V3 => {
      const [dx, dy, dz] = girar([x, 0, z], giro);
      return [en[0] + dx, en[1] + dy + (giro === undefined ? grosor - CANTO : 0), en[2] + dz];
    });
  };

  it.each(PASOS.filter(([, estado]) => haLlegado(estado, 'profundidad')))(
    'en %s, lo que está el doble de cerca queda el doble de alto',
    (_, estado) => {
      const alturas = aLaVista(estado.imagen).flatMap(({ poligono }, i) =>
        puntosDe(suSolido(estado, `profundidad/${String(i)}`)).map(([x, y, z]) => ({
          sube: y - ENCIMA,
          cerca: cercaEn(poligono, [(x - 4.55) / PIXEL, (z + 5.1) / PIXEL]),
        })),
      );
      expect(alturas.length).toBeGreaterThan(3);
      const [primero] = alturas.toSorted((a, b) => b.cerca - a.cerca);
      const porCerca = primero === undefined ? 0 : primero.sube / primero.cerca;
      expect(porCerca).toBeGreaterThan(0);
      // La que casi está de frente se hace plana, y se aparta como mucho una décima de milímetro.
      for (const { sube, cerca } of alturas) expect(Math.abs(sube - cerca * porCerca)).toBeLessThan(0.0101);
    },
  );

  it('ni el relieve ni el monstruo suben más de un centímetro en ningún paso', () => {
    for (const [, estado] of PASOS)
      for (const solido of queEmpiezanPor(estado, 'profundidad/')) {
        const puntos = puntosDe(solido).map(([, y]) => y);
        expect(Math.max(0, ...puntos)).toBeLessThan(ENCIMA + 1);
      }
  });
});

/* — La letra —————————————————————————————————————————————————————————————————————————————————————— */

/** Cómo se ve la lámina entera en una pantalla corriente. Sin piezas ni recorridos no se calcula ninguna otra cámara. */
const enElPapel = (): Mirada => {
  const pantalla = ANCHOS['1366'];
  if (pantalla === undefined) throw new Error('no hay medidas de 1366');
  const { tamano, ancho, alto } = pantalla;
  const { reposo } = planoDe({ ...lamina, piezas: [], recorridos: [] }, leerMontaje(dibujo));
  return miradaDe(camaraDeEstampa(reposo[tamano], ancho, alto));
};
/** Nueve puntos repartidos por la tinta de un letrero, que son los tres cuartos de en medio de lo que mide. */
const TINTA = [-0.9, 0, 0.9].flatMap((a) => [-0.7, 0, 0.7].map((b) => [a, b] as const));

/** Si algo suyo queda por encima de los letreros del plano y de los nombres, que están a menos de medio centímetro. */
const asoma = (solido: Solido): boolean => {
  const { en } = solido;
  if (solido.forma === 'hilo') return Math.max(en[1], solido.hasta[1]) > 0.5;
  if (solido.forma === 'hoja') return en[1] + (solido.grosor ?? 0) > 0.5 || solido.giro !== undefined;
  return 'mide' in solido && en[1] + solido.mide[1] > 0.5;
};

describe('la letra', () => {
  it('nada tapa los números del plano ni los nombres de las mesas', () => {
    const mirada = enElPapel();
    const aMedias = [
      REPOSO,
      estadoDe('cortar-el-nivel', 4),
      estadoDe('quien-ve-a-quien', 4),
      estadoDe('medir-la-luz', 1),
    ].flatMap((estado) => {
      const { solidos } = montaje(estado);
      // Lo que queda por debajo de la letra no la puede tapar, y es casi todo.
      const tapan = solidos
        .filter(asoma)
        .flatMap((uno) =>
          cuerposDe(uno).flatMap(({ convexos }) => convexos.map((convexo) => ({ id: uno.id, convexo }))),
        );
      const suyos = solidos.filter(({ id }) => /^suelo\/|\/nombre$/u.test(id));
      return suyos.flatMap((solido) =>
        letrerosDe([solido]).flatMap(({ texto, centro, derecha, abajo, normal }) => {
          const tapados = TINTA.filter(([a, b]) => {
            const punto = suma(suma(centro, suma(por(derecha, a), por(abajo, b))), por(normal, 0.03));
            const haciaElOjo = resta(mirada.ojo, punto);
            return tapan.some(({ id, convexo }) => {
              const corte = id === solido.id ? null : atravesar(convexo, punto, haciaElOjo);
              return corte !== null && corte[1] > 1e-4 && corte[0] < 1;
            });
          });
          return tapados.length > TINTA.length / 4 ? [`${solido.id} «${texto}»`] : [];
        }),
      );
    });
    expect(aMedias).toEqual([]);
  }, 60_000);

  it('en el papel se lee toda, con la lámina entera', () => {
    const mirada = enElPapel();
    const chicas = montaje(REPOSO)
      .solidos.flatMap((solido) => letrerosDe([solido]).map((uno) => ({ id: solido.id, uno })))
      .filter(({ uno }) => altoDeLetra(uno, mirada) < SE_QUITA)
      .map(({ id, uno }) => `${id} «${uno.texto}» ${altoDeLetra(uno, mirada).toFixed(1)}`);
    expect(chicas).toEqual([]);
  });

  it('al separar las piezas, cada nombre sube tanto como lo que podría taparlo', () => {
    const loQueSuben = (solidos: readonly Solido[]): readonly number[] => [
      ...new Set(solidos.map(({ aparte }) => aparte?.[1] ?? 0)),
    ];
    const listas = queEmpiezanPor(REPOSO, 'lista').filter(({ id }) => id !== 'listas');
    expect(listas).toHaveLength(11);
    expect(loQueSuben(listas)).toEqual([1]);
    const arbol = queEmpiezanPor(REPOSO, 'rama/').filter((solido) => loQuePone(solido).length > 0);
    expect(loQueSuben([...arbol, suSolido(REPOSO, 'arbol/titulo'), suSolido(REPOSO, 'vuelta')])).toHaveLength(
      1,
    );
    // Detrás de cada una de estas mesas hay otra, y lo de delante sube por encima de su nombre.
    for (const [detras, delante] of [
      ['aristas', 'imagen'],
      ['tramos', 'profundidad'],
      ['luz', 'cache'],
    ] as const) {
      const [nombre = -1] = loQueSuben([suSolido(REPOSO, `${detras}/nombre`)]);
      const suben = loQueSuben(queEmpiezanPor(REPOSO, `${delante}/`));
      expect(nombre).toBeGreaterThanOrEqual(Math.max(...suben));
    }
  });
});

/* — Los números de los pasos ——————————————————————————————————————————————————————————————————————— */

const EN_LETRA = [
  'ninguna',
  'una',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
  'nueve',
  'diez',
];
const enLetra = (n: number): string => EN_LETRA[n] ?? String(n);
const textoDe = (cual: string, paso: number): string =>
  lamina.recorridos.find(({ id }) => id === cual)?.pasos[paso - 1]?.texto ?? '';
const estadoDe = (cual: string, paso: number): Estado => {
  const suyo = CASOS[cual]?.[paso - 1];
  if (suyo === undefined) throw new Error(`no hay paso ${String(paso)} en ${cual}`);
  return suyo;
};
/** Los polígonos de las hojas marcadas, sin repetir los que tocan dos, y con el suelo y el techo. */
const enLasMarcadas = ({ nivel, marcas }: Estado): number =>
  new Set(nivel.hojas.filter(({ numero }) => estaMarcada(marcas, numero)).flatMap(({ caras }) => caras))
    .size + 2;
const conTramo = ({ imagen }: Estado): number => new Set(imagen.tramos.map(({ de }) => de)).size;
const marcadas = ({ nivel, marcas }: Estado): readonly number[] =>
  nivel.hojas.filter(({ numero }) => estaMarcada(marcas, numero)).map(({ numero }) => numero);
const saltadas = (estado: Estado): readonly number[] =>
  marcadas(estado).filter((hoja) => !estado.imagen.recorrido.hojas.has(hoja));
const bytesDeLoHecho = ({ hechas }: Estado): number => hechas.reduce((suma, { bytes }) => suma + bytes, 0);
const enMiles = (n: number): string =>
  n < 10_000 ? String(n) : `${String(Math.floor(n / 1000))}\u202F${String(n % 1000).padStart(3, '0')}`;

const LO_QUE_DICEN: readonly (readonly [string, number, (estado: Estado) => readonly string[]])[] = [
  [
    'una-imagen',
    1,
    ({ nivel, ojo }) => [
      `A los ${enLetra(bajaHasta(nivel.arbol, ojo.en).por.length)} cortes`,
      `hoja ${String(hojaDe(nivel, ojo.en))}.`,
    ],
  ],
  [
    'una-imagen',
    2,
    (estado) => [
      `hay ${enLetra(marcadas(estado).length)} hojas`,
      `un ${String(estado.marcas.vuelta)}.`,
      `De ${String(estado.nivel.caras.length + 2)} polígonos quedan ${String(enLasMarcadas(estado))}.`,
    ],
  ],
  ['una-imagen', 3, ({ imagen }) => [`quedan ${String(imagen.recorrido.lista.length)}.`]],
  ['una-imagen', 4, ({ imagen }) => [`${String(imagen.poligonos.length)} caen en la pantalla`]],
  [
    'una-imagen',
    5,
    (estado) => [
      `A ${enLetra(estado.imagen.poligonos.length - conTramo(estado))} polígonos`,
      `quedan ${String(conTramo(estado))}.`,
    ],
  ],
  [
    'una-imagen',
    6,
    (estado) => [
      `hacer ${enLetra(estado.hechas.length)} paredes`,
      `${enMiles(bytesDeLoHecho(estado))} bytes de los ${enMiles(CABEN)}.`,
    ],
  ],
  ['cortar-el-nivel', 2, ({ nivel }) => [`y = ${String(cortesDe(nivel.arbol)[0]?.en)}.`]],
  [
    'cortar-el-nivel',
    3,
    ({ cortes }) => [`Con ${enLetra(cortes - estadoDe('cortar-el-nivel', 2).cortes)} cortes más`],
  ],
  [
    'cortar-el-nivel',
    4,
    ({ cortes, nivel }) => [
      `otros ${enLetra(cortes - estadoDe('cortar-el-nivel', 3).cortes)},`,
      `${enLetra(nivel.hojas.length)} hojas`,
    ],
  ],
  [
    'quien-ve-a-quien',
    5,
    ({ nivel }) => [`De los 81 sitios de la tabla se llenan ${String(cuantasVe(nivel))}.`],
  ],
  [
    'medir-la-luz',
    3,
    ({ medidas }) => [
      `van de ${String(Math.min(...(medidas ?? [])))} a ${String(Math.max(...(medidas ?? [])))}.`,
    ],
  ],
  [
    'mover-una-pared',
    2,
    ({ medidas }) => {
      // A media altura, que es la fila cuarta de siete, en la punta de la derecha.
      const enLaPunta = (de: readonly number[]): string => String(Math.round(de[3 * 11 + 10] ?? 0));
      return [`pasa de ${enLaPunta(REPOSO.medidas ?? [])} a ${enLaPunta(medidas ?? [])}.`];
    },
  ],
  ['una-rendija', 2, (estado) => [`las ${enLetra(marcadas(estado).length)} hojas`]],
  [
    'andar',
    2,
    (estado) => [`hay ${enLetra(marcadas(estado).length)} hojas`, `un ${String(estado.marcas.vuelta)}.`],
  ],
  ['andar', 3, (estado) => [`un ${String(estado.marcas.vuelta)}.`]],
  ['girar', 1, (estado) => [`Se saltan la ${saltadas(estado).join(' y la ')}.`]],
  ['girar', 2, (estado) => [`se saltan la ${saltadas(estado).toReversed().join(' y la ')}.`]],
  ['una-linea', 1, ({ barrido }) => [`Hasta la columna ${String(barrido)} `]],
  [
    'una-linea',
    2,
    ({ imagen }) => {
      const [primero, segundo] = abiertosEn(imagen, 100);
      return [`el turno ${String(primero?.turno)} y otra con el ${String(segundo?.turno)}.`];
    },
  ],
  [
    'una-linea',
    3,
    ({ imagen }) => [
      `En la ${String(aLaVista(imagen)[2]?.u[0])} `,
      `el turno ${String(aLaVista(imagen)[2]?.poligono.turno)}.`,
    ],
  ],
  ['una-linea', 4, ({ imagen }) => [`En la ${String(aLaVista(imagen)[2]?.u[1])} `]],
  ['una-linea', 5, ({ imagen }) => [`${enLetra(aLaVista(imagen).length)} tramos`]],
  [
    'no-caben',
    1,
    ({ sitio }) => [
      `sitio para ${sitio === 11 ? 'once' : String(sitio)}.`,
      ...REPOSO.imagen.poligonos.slice(sitio).map(({ id }) => `el ${id}`),
    ],
  ],
  [
    'cerrar-la-puerta',
    2,
    (estado) => [`De ${String(conTramo(REPOSO))} se pasa a ${String(conTramo(estado))}.`],
  ],
  [
    'se-llena-la-cache',
    1,
    ({ hechas, imagen }) => [`mismas ${enLetra(imagen.superficies.length)} paredes`, enLetra(hechas.length)],
  ],
  ['se-llena-la-cache', 4, ({ hechas }) => [`rehacer ${enLetra(hechas.length)}.`]],
  ['una-explosion', 1, ({ hechas }) => [`Las ${enLetra(hechas.length)} paredes`]],
  ['una-explosion', 2, ({ hechas }) => [`las ${enLetra(hechas.length)} otra vez`]],
];

describe('los números que se leen en los pasos', () => {
  it.each(LO_QUE_DICEN)('%s %i', (cual, paso, cuentas) => {
    const dice = textoDe(cual, paso);
    for (const trozo of cuentas(estadoDe(cual, paso))) expect(dice).toContain(trozo);
  });
});

/** Los renglones del cartel que se escriben a mano, con la cuenta de la que tienen que salir. */
const deUnaPared = ({ medidas }: Estado): string =>
  `De ${String(Math.min(...(medidas ?? [])))} a ${String(Math.max(...(medidas ?? [])))}`;
const enLista = (hojas: readonly number[]): string =>
  `${hojas.slice(0, -1).join(', ')} y ${String(hojas.at(-1))}`;
const nuevasEnLaFila = (paso: number): readonly number[] => {
  const fila = (cual: number): readonly number[] =>
    cual === 0 ? [6] : (estadoDe('quien-ve-a-quien', cual).filas.get(6) ?? []);
  return fila(paso).filter((hoja) => !fila(paso - 1).includes(hoja));
};
const divisionesDe = (estado: Estado, cada: number): string => {
  const pared = aLaVista(estado.imagen).find(({ poligono }) => poligono.id === 'salon-oeste');
  const [desde = 0, hasta = 0] = pared?.u ?? [];
  return `${String(Math.ceil((hasta - desde) / cada) + (cada === 1 ? 0 : 1))} divisiones`;
};
const delMonstruo = ({ ojo, imagen, monstruo }: Estado): string => {
  const { todos, pasan } = pasanLaPrueba(figuraDe(ojo, monstruo), imagen);
  return `${String(pasan)} de ${String(todos)} píxeles`;
};
it.each([1, 2, 3, 4])('la recta del paso %i pasa por la hoja 6 y por las que se le añaden', (paso) => {
  const [de, a] = estadoDe('quien-ve-a-quien', paso).trazos.vista?.[0]?.puntos ?? [];
  if (de === undefined || a === undefined) throw new Error('no hay recta');
  const cruzadas = Array.from({ length: 199 }, (_, i): number => {
    const t = (i + 1) / 200;
    return hojaDe(NIVEL, [de[0] + (a[0] - de[0]) * t, de[1] + (a[1] - de[1]) * t]);
  });
  expect(cruzadas).toEqual(expect.arrayContaining([6, ...nuevasEnLaFila(paso)]));
});

const EN_EL_CARTEL: readonly (readonly [string, number, (estado: Estado) => readonly string[]])[] = [
  ['cortar-el-nivel', 1, ({ nivel }) => ['Antes de cortar', `${String(nivel.caras.length + 2)} polígonos`]],
  ['cortar-el-nivel', 2, ({ cortes }) => ['Con un corte', `${String(cortes + 1)} trozos`]],
  ['cortar-el-nivel', 3, ({ cortes }) => [`Con ${enLetra(cortes)} cortes`, `${String(cortes + 1)} salas`]],
  [
    'cortar-el-nivel',
    4,
    ({ cortes, nivel }) => [
      `Con ${enLetra(cortes)} cortes`,
      `${String(nivel.hojas.length)} hojas y un macizo`,
    ],
  ],
  ['quien-ve-a-quien', 1, () => ['Pegadas a la hoja 6', `La ${nuevasEnLaFila(1).join(' y la ')}`]],
  ['quien-ve-a-quien', 2, () => ['Por dos huecos', `Se llega a la ${nuevasEnLaFila(2).join(' y la ')}`]],
  ['quien-ve-a-quien', 3, () => ['Por tres huecos', `Se llega a la ${nuevasEnLaFila(3).join(' y la ')}`]],
  ['quien-ve-a-quien', 4, ({ filas }) => ['La lista de la hoja 6', enLista(filas.get(6) ?? [])]],
  [
    'quien-ve-a-quien',
    5,
    ({ nivel }) => [
      `Las ${enLetra(nivel.hojas.length)} listas`,
      `${String(cuantasVe(nivel))} de ${String(nivel.hojas.length ** 2)}`,
    ],
  ],
  ['medir-la-luz', 1, (estado) => ['Solo con la del oeste', deUnaPared(estado)]],
  ['medir-la-luz', 2, (estado) => ['Solo con la del este', deUnaPared(estado)]],
  ['medir-la-luz', 3, (estado) => ['Con las siete lámparas', deUnaPared(estado)]],
  ['de-16-en-16', 1, (estado) => ['Una división por píxel', divisionesDe(estado, 1)]],
  ['de-16-en-16', 3, (estado) => ['Cada 16 píxeles', divisionesDe(estado, 16)]],
  ['detras-del-pilar', 1, (estado) => ['Asoma por un lado', delMonstruo(estado)]],
  ['detras-del-pilar', 2, (estado) => ['Detrás del todo', delMonstruo(estado)]],
];

describe('el cartel de la cuenta', () => {
  it.each(EN_EL_CARTEL)('%s %i', (cual, paso, renglones) => {
    const estado = estadoDe(cual, paso);
    expect(loQuePone(suSolido(estado, 'cuenta'))).toEqual(renglones(estado));
  });
});
