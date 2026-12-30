/**
 * Cuál de varias plantillas se queda con la llamada: entre las que se pueden llamar, la que mejor recibe los
 * argumentos y, si empatan, la más concreta ([over.match.best.general] ¶2).
 *
 * «Más concreta» tiene una prueba: si el patrón de una encaja sobre los parámetros de la otra y al revés no,
 * la segunda es la más concreta. `T*` admite menos cosas que `T`, así que gana.
 */
import { citarCodigo } from '#dominio/texto/marcado.ts';
import { comparar } from './conversiones.ts';
import type { Conversion } from './conversiones.ts';
import type { Argumento, Deduccion } from './deduccion.ts';
import { huecosDe, mismoValor, rellenar } from './huecos.ts';
import type { Valor } from './huecos.ts';
import type { Molde } from './moldes.ts';
import { dondeChoca, respuestasDe, superponer } from './superponer.ts';
import { Taller } from './taller.ts';
import { cvDe, escribirTipo, mismoTipo, sinCv } from './tipos.ts';
import type { Tipo } from './tipos.ts';

export type EleccionDeMolde =
  | { readonly clase: 'una'; readonly cual: number; readonly porque: string; readonly regla: string }
  | { readonly clase: 'ninguna' }
  | { readonly clase: 'ambigua'; readonly entre: readonly number[]; readonly porque: string }
  | { readonly clase: 'limite'; readonly mensaje: string };

/** Negativo si gana la primera, positivo si gana la segunda, 0 si empatan. */
interface Duelo {
  readonly quien: number;
  readonly porque: string;
  readonly regla: string;
}

const REGLA = '[over.match.best.general]';

const empate = (porque: string): Duelo => ({ quien: 0, porque, regla: `${REGLA} ¶3` });

/** Cómo llega un argumento, para contar por qué se recibe mejor en un sitio que en otro. */
function comoLlega({ rango, hacia }: Conversion): string {
  switch (rango) {
    case 'exacta':
      return 'llega sin cambiar de tipo';
    case 'promocion':
      return `se agranda a \`${escribirTipo(sinCv(hacia))}\``;
    case 'conversion':
      return `se convierte en \`${escribirTipo(sinCv(hacia))}\``;
    case 'constructor':
      return `sirve para construir un \`${escribirTipo(sinCv(hacia))}\``;
    case 'puntos':
      return 'cae en los `...`';
  }
}

/** Qué tiene la conversión que gana que no tenga la otra ([over.ics.rank]). */
function porQueGana(texto: string, gana: Conversion, pierde: Conversion): string {
  const dado = citarCodigo(texto);
  if (gana.rango !== pierde.rango)
    return `Recibe mejor ${dado}: aquí ${comoLlega(gana)}, y en la otra ${comoLlega(pierde)}.`;
  if (gana.dePunteroABool !== pierde.dePunteroABool)
    return `Recibe mejor ${dado}: la otra convierte un puntero en \`bool\`, que es lo último que se elige.`;
  if (gana.califica !== pierde.califica)
    return `Recibe mejor ${dado}: la otra le añade un \`const\` por dentro.`;
  if (gana.enlace !== null && pierde.enlace !== null && gana.enlace.valor !== pierde.enlace.valor)
    return gana.enlace.valor === 'rvalue'
      ? `Recibe mejor ${dado}: es un rvalue, y para eso están las referencias con \`&&\`.`
      : `Recibe mejor ${dado}: a una función se le liga mejor un \`&\` que un \`&&\`.`;
  return `Recibe mejor ${dado}: la otra promete no cambiarlo, con un \`const\` que aquí no hace falta.`;
}

type Llegadas = Pick<Deduccion, 'llegadas' | 'tipo'>;

/** Qué argumentos recibe mejor cada una. `null` si hay una lista que cada una recibe a su manera. */
function porArgumentos(
  una: Llegadas,
  otra: Llegadas,
): { readonly mias: readonly number[]; readonly suyas: readonly number[] } | null {
  const [mias, suyas]: [number[], number[]] = [[], []];
  for (const [posicion, suya] of una.llegadas.entries()) {
    const rival = otra.llegadas[posicion];
    if (rival === undefined) continue;
    if (suya === null || rival === null) {
      const [mio, suyo] = [una, otra].map(({ tipo }) => tipo?.parametros[posicion]?.tipo);
      if (mio === undefined || suyo === undefined || !mismoTipo(mio, suyo)) return null;
      continue;
    }
    const cuenta = comparar(suya, rival);
    if (cuenta < 0) mias.push(posicion);
    if (cuenta > 0) suyas.push(posicion);
  }
  return { mias, suyas };
}

/** La primera regla que distingue a las dos. `null` si aquí no se sabe. */
function enfrentar(
  una: Deduccion,
  otra: Deduccion,
  argumentos: readonly Pick<Argumento, 'texto'>[],
  taller: Taller,
): Duelo | null {
  const reparto = porArgumentos(una, otra);
  if (reparto === null) return null;
  const { mias, suyas } = reparto;
  const textoDe = (cual: number | undefined): string => argumentos[cual ?? 0]?.texto ?? '';
  if (mias.length > 0 && suyas.length > 0)
    return empate(
      `Una recibe mejor el argumento ${(mias[0] ?? 0) + 1}, ${citarCodigo(textoDe(mias[0]))}, y otra, el ${(suyas[0] ?? 0) + 1}, ${citarCodigo(textoDe(suyas[0]))}.`,
    );
  const [cual = -1] = [...mias, ...suyas];
  const [mia, rival] = [una.llegadas[cual] ?? null, otra.llegadas[cual] ?? null];
  if (mia !== null && rival !== null) {
    const gano = mias.length > 0;
    const porque = gano ? porQueGana(textoDe(cual), mia, rival) : porQueGana(textoDe(cual), rival, mia);
    return { quien: gano ? -1 : 1, porque, regla: `${REGLA} ¶2.1` };
  }
  const [a, b] = [una.molde, otra.molde];
  if ((a.huecos.length === 0) !== (b.huecos.length === 0))
    return {
      quien: a.huecos.length === 0 ? -1 : 1,
      porque: 'Reciben los argumentos igual de bien, y esta no es una plantilla.',
      regla: `${REGLA} ¶2.4`,
    };
  const porMolde = a.huecos.length === 0 ? null : porElMolde(a, b, argumentos.length, taller);
  if (porMolde !== null && porMolde.quien !== 0) return porMolde;
  for (const [parrafo, porque, laLleva] of DE_UNA_CLASE) {
    if (laLleva(a) !== laLleva(b))
      return { quien: laLleva(a) ? -1 : 1, porque, regla: `${REGLA} ${parrafo}` };
  }
  return porMolde ?? empate('Reciben los argumentos igual de bien, y ninguna es una plantilla.');
}

/** Cuál es más concreta y, si lo son igual, cuál exige más ([temp.func.order]). */
function porElMolde(a: Molde, b: Molde, dados: number, taller: Taller): Duelo {
  const suya = esAlMenosTanConcreta(a, b, dados, taller);
  const deLaOtra = esAlMenosTanConcreta(b, a, dados, taller);
  if (suya !== deLaOtra) {
    const quien = suya ? -1 : 1;
    // Sin mirar las referencias, ¿encajaba cada una sobre la otra? Entonces han decidido ellas.
    const encajan =
      esAlMenosTanConcreta(a, b, dados, taller, false) && esAlMenosTanConcreta(b, a, dados, taller, false);
    return encajan
      ? {
          quien,
          porque:
            'Reciben los argumentos igual de bien, y el patrón de cada una encaja sobre el de la otra. Entre dos referencias es más concreta la de `&` que la de `&&`, y la que lleva `const` que la que no.',
          regla: '[temp.deduct.partial] ¶9',
        }
      : {
          quien,
          porque:
            'Reciben los argumentos igual de bien, y esta es más concreta: el patrón de la otra encaja sobre el suyo, y al revés no.',
          regla: `${REGLA} ¶2.5`,
        };
  }
  if (!suya)
    return empate(
      'Reciben los argumentos igual de bien, y ninguna es más concreta: el patrón de una no encaja sobre el de la otra, ni al revés.',
    );
  const [miPaquete, suPaquete] = [leSobraUnPaquete(a, b), leSobraUnPaquete(b, a)];
  if (miPaquete !== suPaquete)
    return {
      quien: miPaquete ? 1 : -1,
      porque: 'Reciben los argumentos igual de bien, y a la otra le sobra un paquete que se queda vacío.',
      regla: '[temp.deduct.partial] ¶11',
    };
  if (mismosMoldes(a, b, taller)) {
    if (a.exigencias.length === 0 && b.exigencias.length > 0) return masExigente(1);
    if (b.exigencias.length === 0 && a.exigencias.length > 0) return masExigente(-1);
  }
  return empate(
    'Reciben los argumentos igual de bien, y ninguna es más concreta: el patrón de cada una encaja sobre el de la otra.',
  );
}

/** Termina en un paquete que no tiene enfrente ningún parámetro de la otra, que no lleva ninguno. */
const leSobraUnPaquete = (una: Molde, otra: Molde): boolean =>
  una.parametros.at(-1)?.paquete === true &&
  otra.parametros.at(-1)?.paquete !== true &&
  una.parametros.length > otra.parametros.length;

/**
 * ¿Tienen los mismos huecos y los mismos parámetros? Si no, da igual lo que exija cada uno: `T` y `T&&` no se
 * comparan por sus condiciones ([temp.func.order] ¶6.4).
 */
function mismosMoldes(uno: Molde, otro: Molde, taller: Taller): boolean {
  if (uno.huecos.length !== otro.huecos.length || uno.parametros.length !== otro.parametros.length)
    return false;
  const comunes = (molde: Molde): readonly string[] => {
    const valores = new Map(
      molde.huecos.map(({ nombre, forma }, posicion): [string, Valor] => [
        nombre,
        forma === 'valor'
          ? { clase: 'numero', numero: NUMERO_INVENTADO + posicion }
          : {
              clase: 'tipo',
              tipo: { clase: 'nombrado', nombre: unico(posicion), clave: null, completo: true, cv: [] },
            },
      ]),
    );
    const biblioteca = { leerArgumento: taller.leerCon(molde.huecos), resolver: taller.resolver };
    return molde.parametros.map(({ tipo, paquete }) => {
      const relleno = rellenar(tipo, valores, biblioteca);
      return `${escribirTipo(relleno.ok ? relleno.tipo : tipo)}${paquete ? '...' : ''}`;
    });
  };
  const [suyos, deLaOtra] = [comunes(uno), comunes(otro)];
  return suyos.every((tipo, posicion) => tipo === deLaOtra[posicion]);
}

const masExigente = (quien: number): Duelo => ({
  quien,
  porque: 'Los dos patrones son iguales, y este además exige algo.',
  regla: '[temp.func.order] ¶6',
});

/** Lo que decide entre dos guías de la misma clase que siguen empatadas. */
const DE_UNA_CLASE: readonly (readonly [string, string, (molde: Molde) => boolean])[] = [
  [
    '¶2.11',
    'Empata con otra, y a esta la ha escrito alguien a mano: es una guía de deducción.',
    ({ origen }) => origen === 'guia',
  ],
  [
    '¶2.12',
    'Empata con otra, y esta es la que copia un objeto de la misma clase.',
    ({ origen }) => origen === 'copia',
  ],
  [
    '¶2.13',
    'Empata con otra, y esta sale de un constructor que no es una plantilla.',
    ({ origen, conHuecosPropios }) => origen === 'constructor' && !conHuecosPropios,
  ],
];

export function elegirMolde(
  candidatas: readonly Deduccion[],
  argumentos: readonly Pick<Argumento, 'texto'>[],
  taller: Taller,
): EleccionDeMolde {
  const limite = candidatas.find(({ fallo }) => fallo?.clase === 'limite');
  if (limite?.fallo !== undefined && limite.fallo !== null)
    return { clase: 'limite', mensaje: limite.fallo.mensaje };
  const viables = candidatas.flatMap(({ fallo }, cual) => (fallo === null ? [cual] : []));
  const [sola, ...otras] = viables;
  if (sola === undefined) return { clase: 'ninguna' };
  if (otras.length === 0)
    return {
      clase: 'una',
      cual: sola,
      porque: candidatas.length === 1 ? 'Es la única.' : 'Es la única que se puede llamar.',
      regla: '[over.match.viable] ¶1',
    };
  const duelo = (i: number, j: number): Duelo | null => {
    const [una, otra] = [candidatas[i], candidatas[j]];
    return una === undefined || otra === undefined ? null : enfrentar(una, otra, argumentos, taller);
  };
  let empatan: Duelo | null = null;
  let seSabe = true;
  for (const una of viables) {
    const duelos = viables.filter((otra) => otra !== una).map((otra) => duelo(una, otra));
    const decide = duelos.at(-1) ?? null;
    if (decide !== null && duelos.every((uno) => uno !== null && uno.quien < 0))
      return { clase: 'una', cual: una, porque: decide.porque, regla: decide.regla };
    seSabe &&= !duelos.includes(null);
    empatan ??= duelos.find((uno) => uno?.quien === 0) ?? null;
  }
  if (!seSabe)
    return {
      clase: 'limite',
      mensaje: 'Esta mesa no sabe cuál de las que valen recibe mejor una lista entre llaves.',
    };
  const conCondiciones = viables.filter((cual) => (candidatas[cual]?.molde.exigencias.length ?? 0) > 0);
  if (conCondiciones.length > 1)
    return {
      clase: 'limite',
      mensaje: 'Esta mesa no compara las condiciones de dos plantillas para ver cuál pide más.',
    };
  return { clase: 'ambigua', entre: viables, porque: empatan?.porque ?? '' };
}

// ─── Cuál es más concreta ───────────────────────────────────────────────────────────────────────

/** Un tipo que no se parece a ningún otro, para ponerlo en el hueco de una plantilla ([temp.func.order] ¶3). */
const unico = (posicion: number): string => `tipo_inventado_${posicion + 1}`;
const NUMERO_INVENTADO = 918_273;

type Respuestas = ReturnType<typeof respuestasDe>;

/**
 * Pone el patrón de `otra` encima de los parámetros de `una`, con un tipo inventado en cada hueco de esta. De
 * cada parámetro da lo que contesta cada hueco, o `null` si no encaja.
 */
function ponerEncima(una: Molde, otra: Molde, taller: Taller): (posicion: number) => Respuestas | null {
  const inventados = una.huecos.map((_, posicion) => `struct ${unico(posicion)};`).join(' ');
  const suTaller = new Taller(`${taller.analisis.texto}\n${inventados}`);
  const inventado = new Map(
    una.huecos.map(({ nombre, forma }, posicion): [string, Valor] => {
      const propio: Valor =
        forma === 'valor'
          ? { clase: 'numero', numero: NUMERO_INVENTADO + posicion }
          : {
              clase: 'tipo',
              tipo: { clase: 'nombrado', nombre: unico(posicion), clave: 'struct', completo: false, cv: [] },
            };
      return [nombre, propio];
    }),
  );
  /** En `std::tuple<Ts...>` el paquete va entero. En `Ts... xs`, cada parámetro lleva uno de los suyos. */
  const enteros = new Map(
    una.huecos.flatMap(({ nombre, paquete }): [string, Valor][] => {
      const propio = inventado.get(nombre);
      if (propio === undefined) return [];
      return [[nombre, paquete ? { clase: 'lista', valores: [propio] } : propio]];
    }),
  );
  const tablero = {
    huecos: new Map(otra.huecos.map((hueco) => [hueco.nombre, hueco])),
    leerArgumento: suTaller.leerCon(otra.huecos),
    tipoDelNumero: suTaller.tipoDelNumero,
  };
  // `std::type_identity_t<T>` se queda como está: hasta que no se sepa `T`, es un tipo distinto de `T`.
  const biblioteca = { leerArgumento: suTaller.leerCon(una.huecos), resolver: () => null };
  return (posicion) => {
    const [suyo, molde] = [elDe(una, posicion), elDe(otra, posicion)];
    if (suyo === undefined || molde === undefined) return null;
    // Un paquete puede traer cualquier número de cosas: sobre un parámetro suelto no encaja.
    if (suyo.paquete && !molde.paquete) return null;
    const relleno = rellenar(suyo.tipo, suyo.paquete ? inventado : enteros, biblioteca);
    if (!relleno.ok) return null;
    const puesta = superponer(sinAdornos(molde.tipo), sinAdornos(relleno.tipo), tablero, true);
    return dondeChoca(puesta) === null ? respuestasDe(puesta) : null;
  };
}

/**
 * ¿Encaja el patrón de `otra` sobre los parámetros de `una`? Entonces todo lo que admite `una` lo admite `otra`,
 * y `una` es al menos tan concreta ([temp.deduct.partial] ¶10).
 */
function esAlMenosTanConcreta(
  una: Molde,
  otra: Molde,
  dados: number,
  taller: Taller,
  conReferencias = true,
): boolean {
  const [encima, alReves] = [ponerEncima(una, otra, taller), ponerEncima(otra, una, taller)];
  const dichos = new Map<string, Valor>();
  for (let posicion = 0; posicion < dados; posicion += 1) {
    const respuestas = encima(posicion);
    if (respuestas === null) return false;
    for (const { hueco, valor } of respuestas) {
      const sitio = elDe(otra, posicion)?.paquete === true ? `${hueco} ${posicion}` : hueco;
      const anterior = dichos.get(sitio);
      if (anterior !== undefined && !mismoValor(anterior, valor)) return false;
      dichos.set(sitio, valor);
    }
    // Solo si encajan los dos, uno sobre otro, se mira en qué se distinguen por fuera (¶9).
    if (
      conReferencias &&
      seCorresponden(una, otra, posicion) &&
      alReves(posicion) !== null &&
      pierdePorLaReferencia(elDe(una, posicion), elDe(otra, posicion))
    )
      return false;
  }
  // Un hueco que se usa y del que nadie ha dicho nada: la deducción falla (¶12).
  const respondidos = new Set([...dichos.keys()].map((sitio) => sitio.split(' ')[0]));
  const nombres = new Set(otra.huecos.flatMap(({ nombre, paquete }) => (paquete ? [] : [nombre])));
  return Array.from({ length: dados }, (_, posicion) => elDe(otra, posicion)?.tipo).every(
    (tipo) => tipo === undefined || [...huecosDe(tipo, nombres)].every((cual) => respondidos.has(cual)),
  );
}

type Parametro = Molde['parametros'][number];

const elDe = ({ parametros }: Molde, posicion: number): Parametro | undefined => {
  const ultimo = parametros.at(-1);
  return parametros[posicion] ?? (ultimo?.paquete === true ? ultimo : undefined);
};

/**
 * Si a los dos les toca un paquete, ¿empieza en el mismo sitio? Si no, uno ya se ha llevado un parámetro suelto
 * del otro, y al revés eso no se puede (¶8): lo que hay detrás no se compara en las dos direcciones.
 */
function seCorresponden(una: Molde, otra: Molde, posicion: number): boolean {
  const conPaquete = [una, otra].every((molde) => elDe(molde, posicion)?.paquete === true);
  return !conPaquete || una.parametros.length === otra.parametros.length;
}

/** Sin la referencia ni los calificadores de fuera ([temp.deduct.partial] ¶5 y ¶7). */
const sinAdornos = (tipo: Tipo): Tipo => sinCv(tipo.clase === 'referencia' ? tipo.a : tipo);

/**
 * Entre dos referencias que por dentro piden lo mismo, `&` es más concreta que `&&`, y la que lleva más `const`,
 * más que la otra ([temp.deduct.partial] ¶9). Aquí se pregunta si la que pierde es la primera.
 */
function pierdePorLaReferencia(una: Parametro | undefined, otra: Parametro | undefined): boolean {
  const [suyo, molde] = [una?.tipo, otra?.tipo];
  if (suyo?.clase !== 'referencia' || molde?.clase !== 'referencia') return false;
  if (molde.valor !== suyo.valor) return molde.valor === 'lvalue';
  const [deAqui, deAlla] = [cvDe(suyo.a), cvDe(molde.a)];
  return deAlla.length > deAqui.length && deAqui.every((cual) => deAlla.includes(cual));
}

/**
 * ¿Es la misma función, declarada dos veces? Tienen que coincidir los huecos, los parámetros, lo que devuelven y
 * lo que exigen. El `const` de fuera de un parámetro no cuenta ([dcl.fct] ¶5).
 */
export function esLaMisma(uno: Molde, otro: Molde, taller: Taller): boolean {
  if (uno.variadica !== otro.variadica || uno.exigencias.length + otro.exigencias.length > 0) return false;
  const conLoQueDevuelve = (molde: Molde): Molde =>
    molde.devuelve === null
      ? molde
      : {
          ...molde,
          parametros: [
            ...molde.parametros,
            { nombre: null, tipo: molde.devuelve, comoArray: null, paquete: false, conOmision: false },
          ],
        };
  return mismosMoldes(conLoQueDevuelve(uno), conLoQueDevuelve(otro), taller);
}
