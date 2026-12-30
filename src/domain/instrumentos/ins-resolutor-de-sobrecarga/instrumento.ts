/**
 * Instrumento «A cuál se llama»: varias funciones que se llaman igual y una llamada. Se reúnen, se descartan las que no se
 * pueden llamar y las que quedan se comparan de dos en dos, argumento por argumento, hasta que una les gana a todas.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  FichaDeMesa,
  Invariante,
  Mesa,
  Motor,
  Narracion,
  PiezaViva,
  RelacionViva,
} from '../../laboratorios/nucleo/motor.ts';
import { citarCodigo } from '../../texto/marcado.ts';
import { leerPrograma } from './programa.ts';
import type { Duelo, Funcion, Llegada, Programa } from './programa.ts';

const ID = 'ins-resolutor-de-sobrecarga';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export interface Configuracion {
  readonly funciones: string;
  readonly llamada: string;
}

export interface Estado {
  readonly programa: Programa;
  /** Las que ha apartado el lector. */
  readonly quitadas: readonly number[];
  readonly reunidas: boolean;
  /** Cuántas de las que se llaman igual se han mirado ya, en el orden en que están escritas. */
  readonly miradas: number;
  /** Cuántas comparaciones se han hecho. */
  readonly comparadas: number;
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'quitar'; readonly cual: number };

/** En qué queda la llamada. */
export type Final =
  | { readonly clase: 'una'; readonly cual: number; readonly firma: string; readonly borrada: boolean }
  | { readonly clase: 'ambigua'; readonly entre: readonly number[] }
  | { readonly clase: 'ninguna' };

export type Suceso =
  | {
      readonly tipo: 'reunidas';
      readonly nombre: string;
      readonly cuantas: number;
      readonly otras: readonly string[];
      readonly todas: readonly number[];
    }
  | {
      readonly tipo: 'mirada';
      readonly cual: number;
      readonly funcion: Funcion;
      readonly dados: readonly string[];
      readonly final: Final | null;
    }
  | {
      readonly tipo: 'comparadas';
      readonly comparacion: Comparacion;
      readonly firmas: readonly [string, string];
      readonly final: Final | null;
    }
  | {
      readonly tipo: 'apartada' | 'devuelta';
      readonly firma: string;
      readonly tocadas: readonly IdPieza[];
      readonly final: Final | null;
    }
  | { readonly tipo: 'no-cuenta'; readonly firma: string; readonly nombre: string }
  | { readonly tipo: 'nada-mas' };

const VACIO: Programa = { nombre: '', argumentos: [], funciones: [], duelos: [] };

function iniciar({ funciones, llamada }: Configuracion): Estado {
  const leido = leerPrograma(funciones, llamada);
  return {
    programa: 'error' in leido ? VACIO : leido,
    quitadas: [],
    reunidas: false,
    miradas: 0,
    comparadas: 0,
  };
}

/* — Las cuentas ————————————————————————————————————————————————————————————————————————— */

/** Las que se llaman igual y no están apartadas. */
export const candidatas = ({
  programa,
  quitadas,
}: Pick<Estado, 'programa' | 'quitadas'>): readonly number[] =>
  programa.funciones.flatMap(({ seLlamaIgual }, cual) =>
    seLlamaIgual && !quitadas.includes(cual) ? [cual] : [],
  );

const valen = (estado: Pick<Estado, 'programa' | 'quitadas'>): readonly number[] =>
  candidatas(estado).filter((cual) => estado.programa.funciones[cual]?.fallo === null);

const entreEllas = ({ duelos }: Programa, una: number, otra: number): Duelo | undefined =>
  duelos.find(
    (duelo) => (duelo.una === una && duelo.otra === otra) || (duelo.una === otra && duelo.otra === una),
  );

export interface Comparacion {
  readonly duelo: Duelo;
  /** Las que siguen sin perder con nadie, después de esta. */
  readonly enPie: readonly number[];
  /** Una de las dos había perdido ya con otra, y falta saber si la última también le gana. */
  readonly repesca: number | null;
}

/**
 * Cada una nueva se compara con las que siguen en pie. Al final, si solo queda una, tiene que ganarles también a las que
 * cayeron con otras: ganar no se hereda.
 */
export function comparaciones(estado: Pick<Estado, 'programa' | 'quitadas'>): readonly Comparacion[] {
  const [primera, ...siguen] = valen(estado);
  const hechas: Comparacion[] = [];
  if (primera === undefined) return hechas;
  let enPie: readonly number[] = [primera];
  for (const nueva of siguen) {
    let cae = false;
    for (const vieja of enPie) {
      const duelo = entreEllas(estado.programa, vieja, nueva);
      if (duelo === undefined || cae) continue;
      cae = duelo.gana === vieja;
      if (duelo.gana === nueva) enPie = enPie.filter((una) => una !== vieja);
      hechas.push({
        duelo,
        enPie: cae ? enPie : [...enPie.filter((una) => una !== nueva), nueva],
        repesca: null,
      });
    }
    if (!cae) enPie = [...enPie, nueva];
  }
  const [ultima, ...mas] = enPie;
  if (ultima === undefined || mas.length > 0) return hechas;
  for (const caida of valen(estado)) {
    const duelo: Duelo | undefined =
      caida === ultima ? undefined : entreEllas(estado.programa, caida, ultima);
    if (duelo !== undefined && duelo.gana !== ultima) {
      enPie = [...enPie, caida];
      hechas.push({ duelo, enPie, repesca: caida });
    }
  }
  return hechas;
}

const haAcabado = (estado: Estado): boolean =>
  estado.reunidas &&
  estado.miradas === candidatas(estado).length &&
  estado.comparadas === comparaciones(estado).length;

/** En qué queda la llamada, o `null` si todavía no se sabe. */
export function comoAcaba(estado: Estado): Final | null {
  if (!haAcabado(estado)) return null;
  const quedan = comparaciones(estado).at(-1)?.enPie ?? valen(estado);
  const [cual] = quedan;
  if (cual === undefined) return { clase: 'ninguna' };
  if (quedan.length > 1) return { clase: 'ambigua', entre: quedan };
  const funcion = estado.programa.funciones[cual];
  return { clase: 'una', cual, firma: funcion?.firma ?? '', borrada: funcion?.borrada ?? false };
}

/** Las que siguen sin perder con nadie. Vacío mientras no se haya comparado nada. */
export const quedanEnPie = (estado: Estado): readonly number[] =>
  comparaciones(estado)[estado.comparadas - 1]?.enPie ?? [];

/* — Los pasos ——————————————————————————————————————————————————————————————————————————— */

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

function seguir(estado: Estado): Hecho {
  const { programa, reunidas, miradas, comparadas } = estado;
  const { funciones, nombre, argumentos } = programa;
  const suyas = candidatas(estado);
  if (!reunidas) {
    if (funciones.length === 0) return { estado, sucesos: [{ tipo: 'nada-mas' }] };
    return {
      estado: { ...estado, reunidas: true },
      sucesos: [
        {
          tipo: 'reunidas',
          nombre,
          cuantas: suyas.length,
          otras: funciones.flatMap(({ firma, seLlamaIgual }) => (seLlamaIgual ? [] : [firma])),
          todas: funciones.flatMap((_, cual) => (estado.quitadas.includes(cual) ? [] : [cual])),
        },
      ],
    };
  }
  const cual = suyas[miradas];
  const funcion = cual === undefined ? undefined : funciones[cual];
  if (cual !== undefined && funcion !== undefined) {
    const despues = { ...estado, miradas: miradas + 1 };
    const dados = argumentos.map(({ texto }) => texto);
    return {
      estado: despues,
      sucesos: [{ tipo: 'mirada', cual, funcion, dados, final: comoAcaba(despues) }],
    };
  }
  const comparacion = comparaciones(estado)[comparadas];
  if (comparacion === undefined) return { estado, sucesos: [{ tipo: 'nada-mas' }] };
  const despues = { ...estado, comparadas: comparadas + 1 };
  const { una, otra } = comparacion.duelo;
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'comparadas',
        comparacion,
        firmas: [funciones[una]?.firma ?? '', funciones[otra]?.firma ?? ''],
        final: comoAcaba(despues),
      },
    ],
  };
}

/** Las piezas que no están como estaban. */
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...antes.programa.funciones.map((_, cual) => idDeFuncion(cual)), 'elegida'].filter(
    (id) => examinar(antes, id)?.valor !== examinar(ahora, id)?.valor,
  );

function quitar(estado: Estado, cual: number): Hecho {
  const { programa, quitadas, miradas } = estado;
  const funcion = programa.funciones[cual];
  if (funcion === undefined) return { estado, sucesos: [{ tipo: 'nada-mas' }] };
  const { firma, seLlamaIgual } = funcion;
  if (!seLlamaIgual) return { estado, sucesos: [{ tipo: 'no-cuenta', firma, nombre: programa.nombre }] };
  const estaba = !quitadas.includes(cual);
  const yaMiradas = candidatas(estado).slice(0, miradas);
  const mirabaTodas = miradas === candidatas(estado).length;
  const sin = {
    ...estado,
    quitadas: estaba ? [...quitadas, cual].sort((a, b) => a - b) : quitadas.filter((una) => una !== cual),
  };
  const suyas = candidatas(sin);
  const ultima = yaMiradas.at(-1) ?? -1;
  const mirando = {
    ...sin,
    miradas: suyas.filter((una) => yaMiradas.includes(una) || (una === cual && (mirabaTodas || una < ultima)))
      .length,
    comparadas: 0,
  };
  // Si ya se había decidido, se decide otra vez de golpe. Si no, se vuelve a comparar desde el principio.
  const despues = haAcabado(estado) ? { ...mirando, comparadas: comparaciones(mirando).length } : mirando;
  return {
    estado: despues,
    sucesos: [
      {
        tipo: estaba ? 'apartada' : 'devuelta',
        firma,
        tocadas: cambiadas(estado, despues),
        final: comoAcaba(despues),
      },
    ],
  };
}

const reducir = (estado: Estado, accion: Accion): Hecho =>
  accion.tipo === 'seguir' ? seguir(estado) : quitar(estado, accion.cual);

/* — Lo que se cuenta ———————————————————————————————————————————————————————————————————— */

const CANTIDADES = ['ninguna función', 'una función', 'dos', 'tres', 'cuatro', 'cinco', 'seis'] as const;

function comoLlega(texto: string, { rango, hacia }: Llegada): string {
  const dado = citarCodigo(texto);
  switch (rango) {
    case 'exacta':
      return `${dado} llega tal cual`;
    case 'promocion':
      return `${dado} se agranda a ${citarCodigo(hacia)}`;
    case 'conversion':
      return `${dado} se convierte en ${citarCodigo(hacia)}`;
    case 'constructor':
      return `con ${dado} se construye un ${citarCodigo(hacia)}`;
    case 'puntos':
      return `${dado} cae en los \`...\``;
  }
}

const enLista = (partes: readonly string[]): string =>
  partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1) ?? ''}`;
const conMayuscula = (frase: string): string => frase.replace(/^\p{Ll}/u, (letra) => letra.toUpperCase());

/** «la llamada es a `f(int)`», o por qué no compila. */
function enQueQueda(final: Final): string {
  if (final.clase === 'ninguna') return 'no compila, porque no queda ninguna a la que se pueda llamar';
  if (final.clase === 'ambigua') return 'no compila, porque no hay una mejor que todas';
  return `la llamada es a ${citarCodigo(final.firma)}${final.borrada ? '. Está borrada, y no compila' : ''}`;
}

function narrarReunion({ nombre, cuantas, otras, todas }: Extract<Suceso, { tipo: 'reunidas' }>): Narracion {
  const hay =
    cuantas === 1
      ? `Hay una función que se llama ${citarCodigo(nombre)}.`
      : `Hay ${CANTIDADES[cuantas] ?? String(cuantas)}${cuantas > 1 ? ' funciones' : ''} que se llaman ${citarCodigo(nombre)}.`;
  const fuera =
    otras.length === 0
      ? ''
      : ` ${enLista(otras.map(citarCodigo))} se ${otras.length === 1 ? 'queda' : 'quedan'} fuera, aunque ${otras.length === 1 ? 'le' : 'les'} viniera bien.`;
  return { texto: `${hay}${fuera}`, piezas: todas.map(idDeFuncion) };
}

function narrarMirada({ cual, funcion, dados, final }: Extract<Suceso, { tipo: 'mirada' }>): Narracion {
  const { firma, huecos, llegadas, fallo } = funcion;
  const dice =
    fallo === null
      ? `${citarCodigo(firma)} se puede llamar${huecos === null ? '' : `, con ${citarCodigo(huecos)}`}. ${conMayuscula(enLista(llegadas.map((llegada, i) => comoLlega(dados[i] ?? '', llegada))))}.`
      : `${citarCodigo(firma)} no se puede llamar. ${fallo.largo}`;
  const fin =
    final === null
      ? ''
      : final.clase === 'una'
        ? ` Solo queda una, y ${enQueQueda(final)}.`
        : ' No queda ninguna, y no compila.';
  return {
    texto: `${dice}${fin}`,
    piezas: [
      idDeFuncion(cual),
      ...(fallo === null ? llegadas.map((_, i) => idDeLlegada(cual, i)) : []),
      ...(final === null ? [] : ['elegida']),
      ...(final?.clase === 'una' && final.cual !== cual ? [idDeFuncion(final.cual)] : []),
    ],
  };
}

function narrarComparacion({
  comparacion: { duelo, repesca, enPie },
  firmas: [una, otra],
  final,
}: Extract<Suceso, { tipo: 'comparadas' }>): Narracion {
  const { gana, porque } = duelo;
  const [laUna, laOtra] = [citarCodigo(una), citarCodigo(otra)];
  const quien =
    repesca === null
      ? ''
      : `Falta comparar ${repesca === duelo.una ? laOtra : laUna} con ${repesca === duelo.una ? laUna : laOtra}, que perdió con otra. `;
  const resultado =
    gana === null
      ? `${repesca === null ? `Entre ${laUna} y ${laOtra} no` : 'No'} gana ninguna.`
      : `Gana ${gana === duelo.una ? laUna : laOtra}.`;
  const fin =
    final === null
      ? ''
      : final.clase === 'una'
        ? ` No queda ninguna por comparar, y ${enQueQueda(final)}.`
        : ' No hay una mejor que todas, y no compila.';
  const pierde = gana === null ? [] : [gana === duelo.una ? duelo.otra : duelo.una];
  const deciden = final?.clase === 'una' ? [final.cual] : final?.clase === 'ambigua' ? enPie : [];
  return {
    texto: `${quien}${resultado} ${porque}${fin}`,
    piezas: [...new Set([...pierde, ...deciden, ...(gana === null ? [duelo.una, duelo.otra] : [])])]
      .map(idDeFuncion)
      .concat('elegida'),
  };
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'reunidas':
      return narrarReunion(suceso);
    case 'mirada':
      return narrarMirada(suceso);
    case 'comparadas':
      return narrarComparacion(suceso);
    case 'apartada':
    case 'devuelta': {
      const { tipo, firma, final, tocadas } = suceso;
      const aparta = tipo === 'apartada';
      return {
        texto:
          final === null
            ? `${citarCodigo(firma)} ${aparta ? 'se queda aparte, y ya no cuenta' : 'vuelve con las demás'}.`
            : `${aparta ? 'Sin' : 'Con'} ${citarCodigo(firma)}, ${enQueQueda(final)}.`,
        piezas: tocadas,
      };
    }
    case 'no-cuenta':
      return {
        texto: `${citarCodigo(suceso.firma)} no se llama ${citarCodigo(suceso.nombre)}. Esté o no, da lo mismo.`,
      };
    case 'nada-mas':
      return { texto: 'Ya está decidido. No queda nada por comparar.' };
  }
}

function describir(accion: Accion, estado: Estado): string {
  const { programa, quitadas, reunidas, miradas, comparadas } = estado;
  const firmaDe = (cual: number): string => {
    const firma = programa.funciones[cual]?.firma;
    return firma === undefined ? 'una función que no está' : citarCodigo(firma);
  };
  if (accion.tipo === 'quitar')
    return `${quitadas.includes(accion.cual) ? 'Devolver' : 'Apartar'} ${firmaDe(accion.cual)}`;
  if (!reunidas) return `Reunir las que se llaman ${citarCodigo(programa.nombre)}`;
  const cual = candidatas(estado)[miradas];
  if (cual !== undefined) return `Mirar si se puede llamar a ${firmaDe(cual)}`;
  const siguiente = comparaciones(estado)[comparadas]?.duelo;
  return siguiente === undefined
    ? 'Seguir, aunque ya está decidido'
    : `Comparar ${firmaDe(siguiente.una)} con ${firmaDe(siguiente.otra)}`;
}

/* — Las piezas ———————————————————————————————————————————————————————————————————————————— */

export const idDeFuncion = (cual: number): IdPieza => `funcion-${cual}`;
export const idDeLlegada = (cual: number, argumento: number): IdPieza =>
  `funcion-${cual}/argumento-${argumento}`;
export const idDeArgumento = (cual: number): IdPieza => `llamada/argumento-${cual}`;

export type ComoEsta =
  | 'sin-mirar'
  | 'apartada'
  | 'otro-nombre'
  | 'candidata'
  | 'no-vale'
  | 'vale'
  | 'pierde'
  | 'empata'
  | 'elegida';

export function comoEsta(estado: Estado, cual: number): ComoEsta {
  const { programa, quitadas, reunidas, miradas, comparadas } = estado;
  const funcion = programa.funciones[cual];
  if (quitadas.includes(cual)) return 'apartada';
  if (!reunidas || funcion === undefined) return 'sin-mirar';
  if (!funcion.seLlamaIgual) return 'otro-nombre';
  if (candidatas(estado).indexOf(cual) >= miradas) return 'candidata';
  if (funcion.fallo !== null) return 'no-vale';
  const final = comoAcaba(estado);
  if (final?.clase === 'una' && final.cual === cual) return 'elegida';
  if (final?.clase === 'ambigua' && final.entre.includes(cual)) return 'empata';
  const haPerdido = comparaciones(estado)
    .slice(0, comparadas)
    .some(
      ({ duelo: { una, otra, gana } }) => gana !== null && gana !== cual && (una === cual || otra === cual),
    );
  return haPerdido ? 'pierde' : 'vale';
}

const VALOR: Readonly<Record<Exclude<ComoEsta, 'no-vale'>, string>> = {
  'sin-mirar': 'sin mirar',
  apartada: 'apartada',
  'otro-nombre': 'no se llama igual',
  candidata: 'se llama igual',
  vale: 'se puede llamar',
  pierde: 'ha perdido',
  empata: 'no la gana nadie, y ella no gana a todas',
  elegida: 'la elegida',
};

const QUE_HAY_QUE_HACER: Readonly<Record<Llegada['rango'], { nombre: string; que: string }>> = {
  exacta: {
    nombre: 'tal cual',
    que: 'No hay que convertir nada. Añadir un `const` o pasar un array a puntero también cuenta como llegar tal cual.',
  },
  promocion: {
    nombre: 'se agranda',
    que: 'Un entero pequeño pasa a `int`, o un `float` a `double`. No se puede perder nada.',
  },
  conversion: { nombre: 'se convierte', que: 'Una conversión de las que trae el lenguaje.' },
  constructor: { nombre: 'se construye', que: 'Hay que llamar a un constructor que ha escrito alguien.' },
  puntos: { nombre: 'en los `...`', que: 'Ahí cabe cualquier cosa, y por eso es lo último que se elige.' },
};
export const rotuloDe = (rango: Llegada['rango']): string => QUE_HAY_QUE_HACER[rango].nombre;

function examinarFuncion(estado: Estado, cual: number): PiezaViva | null {
  const funcion = estado.programa.funciones[cual];
  if (funcion === undefined) return null;
  const { firma, huecos, fallo, llegadas, borrada } = funcion;
  const como = comoEsta(estado, cual);
  const seHaMirado = ['vale', 'pierde', 'empata', 'elegida'].includes(como);
  const venceA: readonly RelacionViva[] = comparaciones(estado)
    .slice(0, estado.comparadas)
    .flatMap(({ duelo: { una, otra, gana, porque } }) =>
      gana === cual
        ? [{ tipo: 'compite', hacia: idDeFuncion(una === cual ? otra : una), explicacion: porque }]
        : [],
    );
  return {
    id: idDeFuncion(cual),
    padre: null,
    nombre: citarCodigo(firma),
    valor: como === 'no-vale' ? (fallo?.corto ?? '') : VALOR[como],
    explicacion:
      como === 'no-vale'
        ? (fallo?.largo ?? '')
        : [
            huecos === null ? '' : `Es una plantilla, y aquí queda con ${citarCodigo(huecos)}.`,
            borrada ? 'Está borrada, y puede ganar igual. Que no se pueda usar se mira después.' : '',
            como === 'otro-nombre' ? 'Solo se miran las que se llaman como la llamada.' : '',
          ]
            .filter((frase) => frase !== '')
            .join(' ') || 'Una de las funciones que hay escritas.',
    partes: seHaMirado ? llegadas.map((_, i) => idDeLlegada(cual, i)) : [],
    relaciones: venceA,
    ...(seHaMirado ? { termino: 'funcion-viable' } : {}),
  };
}

function examinarLlegada(estado: Estado, cual: number, argumento: number): PiezaViva | null {
  const suya = examinarFuncion(estado, cual);
  const llegada = estado.programa.funciones[cual]?.llegadas[argumento];
  const dado = estado.programa.argumentos[argumento];
  if (suya === null || suya.partes.length === 0 || llegada === undefined || dado === undefined) return null;
  return {
    id: idDeLlegada(cual, argumento),
    padre: idDeFuncion(cual),
    nombre: `${citarCodigo(dado.texto)} en ${suya.nombre}`,
    valor: `${rotuloDe(llegada.rango)}${llegada.rango === 'exacta' || llegada.rango === 'puntos' ? '' : `, a ${citarCodigo(llegada.hacia)}`}`,
    explicacion: QUE_HAY_QUE_HACER[llegada.rango].que,
    partes: [],
    relaciones: [],
    termino: 'secuencia-de-conversion-implicita',
  };
}

function examinarElegida(estado: Estado): PiezaViva {
  const final = comoAcaba(estado);
  const firmaDe = (cual: number): string => citarCodigo(estado.programa.funciones[cual]?.firma ?? '');
  const quedan = quedanEnPie(estado);
  return {
    id: 'elegida',
    padre: null,
    nombre: 'La elegida',
    valor:
      final === null
        ? quedan.length === 0
          ? 'todavía no se sabe'
          : `de momento, ${enLista(quedan.map(firmaDe))}`
        : final.clase === 'una'
          ? `${firmaDe(final.cual)}${final.borrada ? ', que está borrada' : ''}`
          : final.clase === 'ambigua'
            ? `no hay, por empate entre ${enLista(final.entre.map(firmaDe))}`
            : 'no hay ninguna',
    explicacion:
      'La que en ningún argumento sale perdiendo con otra, y en alguno sale ganando. Si en todos hay empate, deciden otras reglas, como que no sea una plantilla.',
    partes: [],
    relaciones:
      final?.clase === 'una'
        ? [{ tipo: 'apunta', hacia: idDeFuncion(final.cual), explicacion: 'A esta es a la que se llama.' }]
        : [],
    termino: 'resolucion-de-sobrecarga',
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { nombre, argumentos } = estado.programa;
  if (id === 'elegida') return examinarElegida(estado);
  if (id === 'llamada')
    return {
      id,
      padre: null,
      nombre: 'La llamada',
      valor: citarCodigo(`${nombre}(${argumentos.map(({ texto }) => texto).join(', ')})`),
      explicacion: 'Dice cómo se llama lo que se busca y qué se le da.',
      partes: argumentos.map((_, cual) => idDeArgumento(cual)),
      relaciones: [],
    };
  const [, dado] = /^llamada\/argumento-(\d+)$/u.exec(id) ?? [];
  if (dado !== undefined) {
    const suyo = argumentos[Number(dado)];
    if (suyo === undefined) return null;
    return {
      id,
      padre: 'llamada',
      nombre: citarCodigo(suyo.texto),
      valor: citarCodigo(suyo.tipo),
      explicacion: suyo.lvalue
        ? 'El tipo de lo que se da. Está guardado en algún sitio, y una referencia con `&` puede apuntar a él.'
        : 'El tipo de lo que se da. Es un valor de paso, y una referencia con `&` a secas no puede apuntar a él.',
      partes: [],
      relaciones: [],
    };
  }
  const [, cual, argumento] = /^funcion-(\d+)(?:\/argumento-(\d+))?$/u.exec(id) ?? [];
  if (cual === undefined) return null;
  return argumento === undefined
    ? examinarFuncion(estado, Number(cual))
    : examinarLlegada(estado, Number(cual), Number(argumento));
}

/** En qué argumentos la elegida sale perdiendo con otra. */
const pierdeEnAlgo = (estado: Estado): boolean => {
  const final = comoAcaba(estado);
  if (final?.clase !== 'una') return false;
  return valen(estado).some((otra) => {
    const duelo = entreEllas(estado.programa, final.cual, otra);
    return duelo?.enCada.some((cuenta) => (duelo.una === final.cual ? cuenta : -cuenta) > 0) === true;
  });
};

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'la elegida no recibe ningún argumento peor que otra a la que se pueda llamar',
    seCumple: (estado) => !pierdeEnAlgo(estado),
  },
];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: ID,
  iniciar,
  reducir,
  siguiente: (estado) =>
    estado.programa.funciones.length === 0 || haAcabado(estado) ? null : { tipo: 'seguir' },
  describir,
  narrar,
  piezas: ({ programa }) => ['llamada', ...programa.funciones.map((_, cual) => idDeFuncion(cual)), 'elegida'],
  examinar,
  invariantes,
};

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'A cuál se llama',
  resumen: 'Varias funciones con el mismo nombre y una llamada. Se ve por qué se queda con una de ellas.',
  representa: [
    'Los tres pasos, que son reunir las que se llaman igual, descartar las que no se pueden llamar y comparar las demás de dos en dos.',
    'Las conversiones del lenguaje, los constructores, las referencias, los `...` y las plantillas. El resultado se ha contrastado con GCC 15.2 y Clang 21 en más de mil quinientos programas.',
  ],
  omite: [
    'Dónde se busca el nombre. Aquí todas las funciones están a la vista.',
    'Las clases que heredan de otras, los operadores de conversión como `operator int` y las listas entre llaves.',
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§12.2.1, párr. 2' },
    { recurso: CPP23, lugar: '§12.2.4.1, párr. 2' },
    { recurso: CPP23, lugar: '§12.2.4.3' },
  ],
};

const NO_COMPILA = 'A ninguna, no compila';
/** Qué opción es la buena, si cada una es la firma de una función. */
const laDe =
  (opciones: readonly string[]) =>
  ([{ estado }]: readonly [{ readonly estado: Estado }]): number => {
    const final = comoAcaba(estado);
    return opciones.indexOf(final?.clase === 'una' ? final.firma : NO_COMPILA);
  };

/** Primero lo que ha salido, y después por qué. */
const explicarCon =
  (porQue: string) =>
  ([{ estado }]: readonly [{ readonly estado: Estado }]): string => {
    const final = comoAcaba(estado);
    return final === null ? porQue : `${conMayuscula(enQueQueda(final))}. ${porQue}`;
  };

const MOSTRAR = ['mostrar(int)', 'mostrar(double)', 'mostrar(const char*)', NO_COMPILA] as const;
const PAGAR = ['pagar(int, double)', 'pagar(double, int)', NO_COMPILA] as const;
const ESCRIBIR = ['escribir(bool)', 'escribir(std::string)', NO_COMPILA] as const;
const GUARDAR = ['guardar(long)', 'guardar(double)', 'guardar(T)', NO_COMPILA] as const;

const escenarios: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  {
    id: 'una-letra',
    titulo: 'Una letra',
    invitacion:
      'A `mostrar` se le da una letra y ninguna de las que se llaman así recibe letras. Avanza y mira cuáles valen y cuál se queda más arriba.',
    configuracion: {
      funciones: `void mostrar(int);
void mostrar(double);
void mostrar(const char*);
void mostrar(char, int);
void apuntar(char);`,
      llamada: "mostrar('A');",
    },
    horizonte: 8,
    fotogramas: [0, 1, 3, 6],
    prediccion: {
      pregunta: "¿A cuál llama `mostrar('A')`?",
      opciones: ['`mostrar(int)`', '`mostrar(double)`', '`mostrar(const char*)`', NO_COMPILA],
      segun: 'esta-historia',
      correcta: laDe(MOSTRAR),
      explicacion: explicarCon(
        'Una letra es un entero pequeño, y pasarla a `int` es lo que menos cuesta. Por eso un programa así enseña un 65. A `apuntar(char)` le habría llegado tal cual, pero no se llama `mostrar`.',
      ),
    },
  },
  {
    id: 'una-cada-una',
    titulo: 'Una cada una',
    invitacion:
      'A `pagar` se le dan dos enteros. La tercera función está apartada. Cuando acabe, tócala para devolverla.',
    configuracion: {
      funciones: `void pagar(int, double);
void pagar(double, int);
void pagar(int, int);`,
      llamada: 'pagar(20, 12);',
    },
    preparacion: [{ tipo: 'quitar', cual: 2 }],
    horizonte: 8,
    fotogramas: [0, 3, 4],
    prediccion: {
      pregunta: '¿A cuál llama `pagar(20, 12)`, con las dos primeras?',
      opciones: ['`pagar(int, double)`', '`pagar(double, int)`', NO_COMPILA],
      segun: 'esta-historia',
      correcta: laDe(PAGAR),
      explicacion: explicarCon(
        'La primera recibe mejor el 20, y la segunda, el 12. Los hilos se cruzan, y entonces no gana ninguna. A `pagar(int, int)` le llegan los dos tal cual, y con ella sí compila.',
      ),
    },
  },
  {
    id: 'entre-comillas',
    titulo: 'Entre comillas',
    invitacion:
      'Hay una función para textos y otra para `bool`, y se le da un texto. La tercera está apartada, y al acabar la puedes tocar.',
    configuracion: {
      funciones: `void escribir(bool);
void escribir(std::string);
void escribir(const char*);`,
      llamada: 'escribir("hola");',
    },
    preparacion: [{ tipo: 'quitar', cual: 2 }],
    horizonte: 8,
    fotogramas: [0, 3, 4],
    prediccion: {
      pregunta: '¿A cuál llama `escribir("hola")`, con las dos primeras?',
      opciones: ['`escribir(bool)`', '`escribir(std::string)`', NO_COMPILA],
      segun: 'esta-historia',
      correcta: laDe(ESCRIBIR),
      explicacion: explicarCon(
        'Lo que hay entre comillas es un array de letras. Pasa a puntero y de puntero a `bool` sin salir de las conversiones del lenguaje. Para hacer un `std::string` hay que llamar a su constructor, y eso va siempre detrás. Con `escribir(const char*)` llega tal cual.',
      ),
    },
  },
  {
    id: 'una-plantilla',
    titulo: 'Una plantilla',
    invitacion:
      'Dos funciones corrientes y una plantilla. La cuarta está apartada, y al acabar la puedes tocar.',
    configuracion: {
      funciones: `void guardar(long);
void guardar(double);
template <class T> void guardar(T);
void guardar(int);`,
      llamada: 'guardar(7);',
    },
    preparacion: [{ tipo: 'quitar', cual: 3 }],
    horizonte: 9,
    fotogramas: [0, 4, 6],
    prediccion: {
      pregunta: '¿A cuál llama `guardar(7)`, con las tres primeras?',
      opciones: ['`guardar(long)`', '`guardar(double)`', 'La plantilla, `guardar(T)`', NO_COMPILA],
      segun: 'esta-historia',
      correcta: laDe(GUARDAR),
      explicacion: explicarCon(
        'La plantilla se hace a la medida, con `T = int`, y el 7 llega tal cual. En las otras hay que convertirlo. Si devuelves `guardar(int)`, el 7 llega a las dos igual de bien, y gana la que no es una plantilla.',
      ),
    },
  },
  {
    id: 'libre',
    titulo: 'Las tuyas',
    invitacion:
      'Escribe tus funciones y tu llamada. Toca una función para apartarla y mira a quién le toca entonces.',
    configuracion: {
      funciones: `int n = 7;
void ver(int&);
void ver(const int&);
void ver(int&&);`,
      llamada: 'ver(n);',
    },
    horizonte: 16,
    fotogramas: [0, 5],
  },
];

export const sobrecarga: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(sobrecarga);
