/** Los sólidos de un montaje, convertidos en cuerpos convexos con caras que se pueden rayar. */
import type { Impreso, Material, Solido, V3 } from '../montaje/montaje.ts';
import { doblar } from '../papel/doblar.ts';
import type { HojaDoblada, Pano } from '../papel/doblar.ts';
import { convexoDe, lamina } from './convexos.ts';
import type { Convexo } from './convexos.ts';
import { cruz, estaDentro, girar, mas, punto, unidad } from './geometria.ts';
import { alcances, extremosDe, SOLO } from './renglones.ts';

export interface Cara {
  /** Esquinas de la cara, en orden. */
  readonly esquinas: readonly V3[];
  readonly normal: V3;
  /** Origen y ejes para rayarla: las líneas van a lo largo de `u` y se reparten por `v`. */
  readonly origen: V3;
  readonly u: V3;
  readonly v: V3;
  readonly mideU: number;
  readonly mideV: number;
  /** Los lados que son un borde de verdad. Si falta, todos: los que no están son costuras entre dos trozos. */
  readonly bordes?: readonly (readonly [V3, V3])[];
}

/** Letra impresa en una cara: su centro y hacia dónde va, con un vector tan largo como el cuerpo de la letra. */
export interface Letra {
  readonly impreso: Impreso;
  readonly centro: V3;
  readonly derecha: V3;
  readonly abajo: V3;
  readonly normal: V3;
  /** Los centros de las esquinas de su grupo de renglones, que se leen todos a la vez. */
  readonly extremos: readonly V3[];
}

/** Lo que se raya con anillos: un cilindro o una esfera, de base redonda u ovalada. */
export interface Redondo {
  /** Centro de la base. */
  readonly base: V3;
  readonly giro: V3 | undefined;
  readonly semi: readonly [x: number, z: number];
  readonly alto: number;
  readonly lleno: number;
  readonly esfera: boolean;
}

export interface Cuerpo {
  readonly solido: Solido;
  readonly pieza: string | undefined;
  readonly material: Material;
  readonly luz: number;
  readonly vertices: readonly V3[];
  readonly caras: readonly Cara[];
  /** Lo mismo, en trozos convexos: es lo que se mira para saber qué tapa a qué. */
  readonly convexos: readonly Convexo[];
  /** Un recorte de papel: su silueta se dibuja cara a cara y no con el contorno que la envuelve. */
  readonly recorte?: true;
  readonly redondo?: Redondo;
  /** Uno de los trozos seguidos de un hilo con arco o de la pared de un vaso: entre ellos no hay ningún borde. */
  readonly tramo?: true;
  readonly letras: readonly Letra[];
}

type Hechura = Pick<Cuerpo, 'vertices' | 'caras' | 'convexos'>;

function cara(esquinas: readonly V3[], normal: V3, rayarDePie = false): Cara {
  const [a = [0, 0, 0], b = a, , d = a] = esquinas;
  const [origen, hastaU, hastaV]: readonly [V3, V3, V3] = rayarDePie ? [a, d, b] : [a, b, d];
  const u = mas(hastaU, origen, -1);
  const v = mas(hastaV, origen, -1);
  const mideU = Math.hypot(...u);
  const mideV = Math.hypot(...v);
  return { esquinas, normal, origen, u: unidad(u), v: unidad(v), mideU, mideV };
}

function caja(solido: Solido, en: V3, mide: V3): Hechura {
  const v = (x: number, y: number, z: number): V3 =>
    mas(en, girar([(x - 0.5) * mide[0], y * mide[1], (z - 0.5) * mide[2]], solido.giro));
  const n = (x: number, y: number, z: number): V3 => girar([x, y, z], solido.giro);
  const vertices = [
    v(0, 0, 0),
    v(1, 0, 0),
    v(1, 0, 1),
    v(0, 0, 1),
    v(0, 1, 0),
    v(1, 1, 0),
    v(1, 1, 1),
    v(0, 1, 1),
  ];
  const caras = [
    cara([v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)], n(0, 1, 0)),
    cara([v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)], n(0, 0, 1)),
    cara([v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0)], n(0, 0, -1)),
    cara([v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)], n(1, 0, 0)),
    cara([v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)], n(-1, 0, 0)),
    cara([v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)], n(0, -1, 0)),
  ];
  return { vertices, caras, convexos: [convexoDe(caras)] };
}

const LADOS = 24;
const VUELTA = Array.from({ length: LADOS }, (_, i) => (i / LADOS) * Math.PI * 2);
/** Anillos con los que se hace una esfera, sin contar los polos. */
const PARALELOS = 9;

/** La normal de un polígono, hacia fuera de un cuerpo que tiene ese centro. */
function haciaFuera(esquinas: readonly V3[], centro: V3): V3 {
  const [a = centro, b = a, c = b] = esquinas;
  const n = unidad(cruz(mas(b, a, -1), mas(c, a, -1)));
  return punto(n, mas(a, centro, -1)) < 0 ? mas([0, 0, 0], n, -1) : n;
}

function cilindro(solido: Solido, en: V3, mide: V3, lleno: number): Hechura & Pick<Cuerpo, 'redondo'> {
  const semi = [mide[0] / 2, mide[2] / 2] as const;
  const eje = girar([0, 1, 0], solido.giro);
  const borde = (y: number): readonly V3[] =>
    VUELTA.map((a) =>
      mas(en, girar([Math.cos(a) * semi[0], y * mide[1], Math.sin(a) * semi[1]], solido.giro)),
    );
  const [abajo, arriba] = [borde(0), borde(1)];
  const tapa = (esquinas: readonly V3[], normal: V3, y: number): Cara => ({
    esquinas,
    normal,
    origen: mas(en, girar([-semi[0], y, semi[1]], solido.giro)),
    u: girar([1, 0, 0], solido.giro),
    v: girar([0, 0, -1], solido.giro),
    mideU: mide[0],
    mideV: mide[2],
  });
  const caras = [tapa(arriba, eje, mide[1]), tapa(abajo, mas([0, 0, 0], eje, -1), 0)];
  const centro = mas(en, eje, mide[1] / 2);
  const costado = abajo.map((p, i) => {
    const esquinas = [p, abajo[(i + 1) % LADOS] ?? p, arriba[(i + 1) % LADOS] ?? p, arriba[i] ?? p];
    return { esquinas, normal: haciaFuera(esquinas, centro) };
  });
  return {
    vertices: [...abajo, ...arriba],
    caras,
    convexos: [convexoDe([...caras, ...costado])],
    redondo: { base: en, giro: solido.giro, semi, alto: mide[1], lleno, esfera: false },
  };
}

function esfera(solido: Solido, en: V3, mide: V3): Hechura & Pick<Cuerpo, 'redondo'> {
  const semi = [mide[0] / 2, mide[2] / 2] as const;
  const radio = mide[1] / 2;
  const paralelo = (k: number): readonly V3[] => {
    const latitud = (k / (PARALELOS + 1) - 0.5) * Math.PI;
    const [ancho, alto] = [Math.cos(latitud), radio * (1 + Math.sin(latitud))];
    return VUELTA.map((a) =>
      mas(en, girar([Math.cos(a) * semi[0] * ancho, alto, Math.sin(a) * semi[1] * ancho], solido.giro)),
    );
  };
  const anillos = Array.from({ length: PARALELOS }, (_, k) => paralelo(k + 1));
  const centro = mas(en, girar([0, radio, 0], solido.giro));
  const [sur, norte] = [en, mas(en, girar([0, mide[1], 0], solido.giro))];
  const gajos = [...anillos, null].flatMap((anillo, k) =>
    VUELTA.map((_, i): readonly V3[] => {
      const j = (i + 1) % LADOS;
      const previo = anillos[k - 1];
      const [a = sur, b = sur] = previo === undefined ? [] : [previo[i], previo[j]];
      const [c = norte, d = norte] = anillo === null ? [] : [anillo[j], anillo[i]];
      if (previo === undefined) return [sur, c, d];
      return anillo === null ? [a, b, norte] : [a, b, c, d];
    }),
  );
  return {
    vertices: [sur, norte, ...anillos.flat()],
    caras: [],
    convexos: [convexoDe(gajos.map((esquinas) => ({ esquinas, normal: haciaFuera(esquinas, centro) })))],
    redondo: { base: en, giro: solido.giro, semi, alto: mide[1], lleno: 0, esfera: true },
  };
}

function tira(de: V3, a: V3, radio: number, acaba: readonly [boolean, boolean] = [true, true]): Hechura {
  // Un hilo se graba como una tira de cuatro caras: de cerca no se distingue y pesa seis veces menos.
  const eje = unidad(mas(a, de, -1));
  const lado = unidad(cruz(eje, Math.abs(eje[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const alza = cruz(lado, eje);
  const q = (p: V3, i: number): V3 =>
    mas(mas(p, lado, i === 0 || i === 3 ? -radio : radio), alza, i < 2 ? -radio : radio);
  const vertices = [0, 1, 2, 3].flatMap((i) => [q(de, i), q(a, i)]);
  const normales: readonly V3[] = [mas([0, 0, 0], alza, -1), lado, alza, mas([0, 0, 0], lado, -1)];
  const caras = normales.map((normal, i) => {
    const j = (i + 1) % 4;
    const suya = cara([q(de, i), q(a, i), q(a, j), q(de, j)], normal);
    if (acaba[0] && acaba[1]) return suya;
    // Donde el hilo sigue en otro tramo no hay arista.
    const puntas = [de, a].flatMap((p, k): (readonly [V3, V3])[] =>
      acaba[k] === true ? [[q(p, i), q(p, j)]] : [],
    );
    return { ...suya, bordes: [[q(de, i), q(a, i)], [q(de, j), q(a, j)], ...puntas] as const };
  });
  const puntas = [
    { esquinas: [0, 1, 2, 3].map((i) => q(de, i)), normal: mas([0, 0, 0], eje, -1) },
    { esquinas: [0, 1, 2, 3].map((i) => q(a, i)), normal: eje },
  ];
  return { vertices, caras, convexos: [convexoDe([...caras, ...puntas])] };
}

/** Un vaso vacío y sin tapa: el fondo, y la pared en trozos convexos, para que se vea lo que lleva dentro. */
function vasoAbierto(
  solido: Extract<Solido, { forma: 'vaso' }>,
  en: V3,
): readonly (Hechura & Pick<Cuerpo, 'redondo' | 'tramo'>)[] {
  const { mide, pared, giro } = solido;
  const eje = girar([0, 1, 0], giro);
  const vuelta = (metida: number, y: number): readonly V3[] =>
    VUELTA.map((a) =>
      mas(en, girar([Math.cos(a) * (mide[0] / 2 - metida), y, Math.sin(a) * (mide[2] / 2 - metida)], giro)),
    );
  const [fuera0, fuera1, dentro0, dentro1] = [
    vuelta(0, 0),
    vuelta(0, mide[1]),
    vuelta(pared, 0),
    vuelta(pared, mide[1]),
  ];
  const centro = mas(en, eje, mide[1] / 2);
  const paredes = fuera0.map((a, i) => {
    const j = (i + 1) % LADOS;
    const [b, bAlta, aAlta] = [fuera0[j] ?? a, fuera1[j] ?? a, fuera1[i] ?? a];
    const [c, d, cAlta, dAlta] = [dentro0[j] ?? a, dentro0[i] ?? a, dentro1[j] ?? a, dentro1[i] ?? a];
    const porFuera = [a, b, bAlta, aAlta];
    const porDentro = [c, d, dAlta, cAlta];
    const caras: readonly Cara[] = [
      { ...cara(porFuera, haciaFuera(porFuera, centro)), bordes: [[a, b]] },
      { ...cara(porDentro, mas([0, 0, 0], haciaFuera(porDentro, centro), -1)), bordes: [] },
      {
        ...poligono([aAlta, bAlta, cAlta, dAlta], eje),
        bordes: [
          [aAlta, bAlta],
          [cAlta, dAlta],
        ],
      },
      { ...poligono([a, d, c, b], mas([0, 0, 0], eje, -1)), bordes: [] },
    ];
    const enMedio = mas(a, mas(cAlta, a, -1), 1 / 2);
    const costados = [
      [a, aAlta, dAlta, d],
      [b, c, cAlta, bAlta],
    ].map((esquinas) => ({ esquinas, normal: haciaFuera(esquinas, enMedio) }));
    return {
      vertices: [a, b, c, d, aAlta, bAlta, cAlta, dAlta],
      caras,
      convexos: [convexoDe([...caras, ...costados])],
      tramo: true as const,
    };
  });
  const fondo = cilindro(solido, en, [mide[0] - 2 * pared, pared, mide[2] - 2 * pared], 0);
  return [fondo, ...paredes];
}

/** Tramos rectos de un hilo que se levanta en el centro: la misma curva que le da el motor. */
const TRAMOS = 16;

function hilo(
  { en: suyo, hasta, arco = 0, radio }: Extract<Solido, { forma: 'hilo' }>,
  en: V3,
): readonly Hechura[] {
  const va = mas(hasta, suyo, -1);
  if (arco === 0) return [tira(en, mas(en, va), radio)];
  const enLaCurva = (k: number): V3 => {
    const t = k / TRAMOS;
    return mas(mas(en, va, t), [0, 4 * arco * t * (1 - t), 0]);
  };
  return Array.from({ length: TRAMOS }, (_, k) =>
    tira(enLaCurva(k), enLaCurva(k + 1), radio, [k === 0, k === TRAMOS - 1]),
  );
}

/** Los trozos de una hoja que están en el mismo plano, por el primero de ellos. */
function enPlanos(panos: readonly Pano[]): readonly (readonly number[])[] {
  const planos: { normal: V3; lejos: number; suyos: number[] }[] = [];
  panos.forEach(({ esquinas: [p = [0, 0, 0]], normal }, i) => {
    const suyo = planos.find(
      (plano) => punto(plano.normal, normal) > 1 - 1e-9 && Math.abs(punto(normal, p) - plano.lejos) < 1e-6,
    );
    if (suyo === undefined) planos.push({ normal, lejos: punto(normal, p), suyos: [i] });
    else suyo.suyos.push(i);
  });
  return planos.map(({ suyos }) => suyos);
}

const mismoPunto = (a: V3, b: V3): boolean => Math.hypot(...mas(a, b, -1)) < 1e-6;

/** Varios trozos de un plano, rayados de una vez: las líneas pasan de uno a otro y las costuras no se ven. */
function enUna(poligonos: readonly (readonly V3[])[], normal: V3): readonly Cara[] {
  const { esquinas: _, ...rayado } = poligono(poligonos.flat(), normal);
  const lados = poligonos.map((esquinas) =>
    esquinas.map((a, i) => [a, esquinas[(i + 1) % esquinas.length] ?? a] as const),
  );
  return poligonos.map((esquinas, k) => ({
    ...rayado,
    esquinas,
    bordes: (lados[k] ?? []).filter(
      ([a, b]) =>
        !lados.some((otros, i) => i !== k && otros.some(([c, d]) => mismoPunto(a, d) && mismoPunto(b, c))),
    ),
  }));
}

/** Un recorte de papel: un cuerpo por cada plano en el que queda al doblarlo. */
function recorte(
  solido: Extract<Solido, { forma: 'hoja' }>,
  en: V3,
): readonly (Hechura & Pick<Cuerpo, 'letras'>)[] {
  const { hoja, giro, grosor = 0 } = solido;
  const poner = (p: V3): V3 => mas(en, girar(p, giro));
  const { haz, enves, canto, letreros }: HojaDoblada = doblar(hoja, grosor);
  const planos = enPlanos(haz);
  /** De qué plano es cada canto: del que comparte su filo de arriba. */
  const dueno = canto.map(({ esquinas }) => {
    const [, , c, d] = esquinas;
    const suyo = planos.findIndex((panos) =>
      panos.some(
        (i) =>
          c !== undefined &&
          d !== undefined &&
          haz[i] !== undefined &&
          [c, d].every((p) => enUnLado(haz[i]?.esquinas ?? [], p)),
      ),
    );
    return Math.max(0, suyo);
  });
  // Sin pliegues, cada cara es el recorte entero, y sus ventanas se quedan sin costuras.
  const lisa = (hoja.pliegues ?? []).length === 0 && (hoja.huecos ?? []).length === 0;
  return planos.map((panos, plano) => {
    const deUnaCara = (lista: readonly Pano[], alto: number, sentido: 1 | -1): readonly Cara[] => {
      if (lisa)
        return [
          poligono(
            hoja.contorno.map(([x, z]) => poner([x, alto, z])),
            girar([0, sentido, 0], giro),
          ),
        ];
      const suyos = panos.flatMap((i) => lista[i] ?? []);
      const normal = girar(suyos[0]?.normal ?? [0, sentido, 0], giro);
      return enUna(
        suyos.map(({ esquinas }) => esquinas.map(poner)),
        normal,
      );
    };
    const suyos = canto.filter((_, i) => dueno[i] === plano);
    const caras = [
      ...deUnaCara(haz, grosor, 1),
      ...deUnaCara(enves, 0, -1),
      ...suyos.map((pano) => poligono(pano.esquinas.map(poner), girar(pano.normal, giro))),
    ];
    const convexos = panos.flatMap((i): Convexo[] => {
      const pano = haz[i];
      return pano === undefined ? [] : [lamina(pano.esquinas.map(poner), girar(pano.normal, giro))];
    });
    const letras = letreros.flatMap(({ impreso, esquinas: [a, b, c, d], normal, alcance }): Letra[] => {
      const suyo = haz.findIndex((pano) => estaDentro(pano.plano, impreso.en));
      if (!panos.includes(Math.max(0, suyo))) return [];
      const centro = mas(mas(mas(mas([0, 0, 0], a, 0.25), b, 0.25), c, 0.25), d, 0.25);
      const [derecha, abajo] = [unidad(mas(b, a, -1)), unidad(mas(a, d, -1))];
      return [
        {
          impreso,
          centro: poner(centro),
          derecha: girar(mas([0, 0, 0], derecha, impreso.cuerpo), giro),
          abajo: girar(mas([0, 0, 0], abajo, impreso.cuerpo), giro),
          normal: girar(normal, giro),
          extremos: extremosDe(centro, derecha, abajo, alcance).map(poner),
        },
      ];
    });
    return { vertices: caras.flatMap(({ esquinas }) => esquinas), caras, convexos, letras };
  });
}

/** Si un punto está en alguno de los lados de un polígono. */
const enUnLado = (esquinas: readonly V3[], p: V3): boolean =>
  esquinas.some((a, i) => {
    const b = esquinas[(i + 1) % esquinas.length] ?? a;
    const [ab, ap] = [mas(b, a, -1), mas(p, a, -1)];
    const t = punto(ab, ap) / (punto(ab, ab) || 1);
    return t > -1e-6 && t < 1 + 1e-6 && mismoPunto(mas(a, ab, t), p);
  });

/** Lo impreso en la cara de arriba de un sólido, en el sitio de esa copia. */
function letrasDe(solido: Solido, en: V3): readonly Letra[] {
  const alto = 'mide' in solido ? solido.mide[1] : solido.forma === 'hoja' ? (solido.grosor ?? 0) : 0;
  const impresos = solido.impresos ?? [];
  const hastaDonde = alcances(impresos);
  const [derecha, abajo] = [girar([1, 0, 0], solido.giro), girar([0, 0, 1], solido.giro)];
  return impresos.map((impreso, i) => {
    const centro = mas(en, girar([impreso.en[0], alto, impreso.en[1]], solido.giro));
    return {
      impreso,
      centro,
      derecha: mas([0, 0, 0], derecha, impreso.cuerpo),
      abajo: mas([0, 0, 0], abajo, impreso.cuerpo),
      normal: girar([0, 1, 0], solido.giro),
      extremos: extremosDe(centro, derecha, abajo, hastaDonde[i] ?? SOLO),
    };
  });
}

/** A partir de aquí no hay estampa que lo aguante: ni se distingue ni cabe en una página. */
const COPIAS_COMO_MUCHO = 20_000;

/** Un sólido puede dar varios cuerpos: sus copias, o las paredes de un recorte de papel. */
export function cuerposDe(solido: Solido): readonly Cuerpo[] {
  // Los puntos sueltos son lo que se mueve: en la estampa, quieta, no están.
  if (solido.forma === 'nube') return [];
  const { copias } = solido;
  const sueltos: { en: V3; luz: number }[] = [];
  if (copias === undefined) sueltos.push({ en: solido.en, luz: solido.luz ?? 0 });
  else {
    const [nx, ny, nz] = copias.cuantas;
    if (nx * ny * nz > COPIAS_COMO_MUCHO)
      throw new RangeError(`«${solido.id}» tiene ${String(nx * ny * nz)} copias, y así no se puede grabar`);
    for (let y = 0; y < ny; y += 1) {
      for (let z = 0; z < nz; z += 1) {
        for (let x = 0; x < nx; x += 1) {
          const { menos, luces, paso } = copias;
          if (menos?.[0] === x && menos[1] === y && menos[2] === z) continue;
          // Cada una gira en su sitio, y la fila no gira con ellas. El motor hace lo mismo.
          const desvio: V3 = [x * paso[0], y * paso[1], z * paso[2]];
          const luz = luces === undefined ? (solido.luz ?? 0) : (luces[(y * nz + z) * nx + x] ?? 0) / 255;
          sueltos.push({ en: mas(solido.en, desvio), luz });
        }
      }
    }
  }
  return sueltos.flatMap(({ en, luz }): readonly Cuerpo[] => {
    const comun = { solido, pieza: solido.pieza, material: solido.material, luz };
    const letras = letrasDe(solido, en);
    switch (solido.forma) {
      case 'caja':
        return [{ ...comun, letras, ...caja(solido, en, solido.mide) }];
      case 'cilindro':
        return [{ ...comun, letras, ...cilindro(solido, en, solido.mide, luz) }];
      case 'esfera':
        return [{ ...comun, letras, ...esfera(solido, en, solido.mide) }];
      case 'vaso': {
        const lleno = copias?.luces === undefined ? (solido.lleno ?? 0) : luz;
        // Muchos vasos iguales se ven de lejos, y su hueco no se distingue.
        if (copias === undefined && lleno === 0)
          return vasoAbierto(solido, en).map((hechura, i) => ({
            ...comun,
            letras: i === 0 ? letras : [],
            ...hechura,
          }));
        return [{ ...comun, letras, ...cilindro(solido, en, solido.mide, lleno) }];
      }
      case 'hilo':
        return hilo(solido, en).map((hechura, _, tramos) => ({
          ...comun,
          letras: [],
          ...hechura,
          ...(tramos.length > 1 && { tramo: true }),
        }));
      case 'hoja':
        return recorte(solido, en).map((plano, i) => ({
          ...comun,
          recorte: true,
          ...plano,
          letras: i === 0 ? [...letras, ...plano.letras] : plano.letras,
        }));
    }
  });
}

/** Cara de un polígono cualquiera, rayada a lo largo de su primer lado. */
export function poligono(esquinas: readonly V3[], normal: V3): Cara {
  const [a = [0, 0, 0], b = a] = esquinas;
  const u = unidad(mas(b, a, -1));
  const v = cruz(normal, u);
  const us = esquinas.map((p) => punto(mas(p, a, -1), u));
  const vs = esquinas.map((p) => punto(mas(p, a, -1), v));
  const origen = mas(mas(a, u, Math.min(...us)), v, Math.min(...vs));
  return {
    esquinas,
    normal,
    origen,
    u,
    v,
    mideU: Math.max(...us) - Math.min(...us),
    mideV: Math.max(...vs) - Math.min(...vs),
  };
}
