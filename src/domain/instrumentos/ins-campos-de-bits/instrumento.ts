/**
 * Instrumento «Campos de bits»: cambiar unos pocos bits de una palabra, paso a paso, con un hilo o con dos.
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
import { numeroEscrito } from '../../texto/numeros.ts';
import { cabenEn, colocar, enHexadecimal, leer, repartir, vaciar } from './palabra.ts';
import type { CampoDeclarado, CampoPuesto } from './palabra.ts';

const ID = 'ins-campos-de-bits';

/** Lo que hace un hilo con su campo: ponerle un valor o sumarle algo. */
export interface Tarea {
  readonly campo: string;
  readonly que: 'pon' | 'suma';
  readonly cuanto: number;
}

export interface Configuracion {
  readonly campos: readonly (CampoDeclarado & { readonly vale: number })[];
  /** Una por hilo. */
  readonly tareas: readonly Tarea[];
}

export interface Hilo {
  readonly tarea: Tarea;
  /** De los cuatro pasos, los que ya ha dado. */
  readonly hechos: number;
  /** Su copia de la palabra, o `null` si aún no la ha traído. */
  readonly registro: number | null;
  /** Lo que quiere dejar en el campo. Se decide al traer la palabra. */
  readonly nuevo: number | null;
}

export interface Estado {
  readonly campos: readonly CampoPuesto[];
  /** El valor de cada palabra de 32 bits. */
  readonly memoria: readonly number[];
  readonly hilos: readonly Hilo[];
  /** Lecturas y escrituras de memoria que han hecho los hilos. */
  readonly accesos: number;
  /** Si el lector ha puesto algún valor por su cuenta. */
  readonly aMano: boolean;
}

export type Accion =
  | { readonly tipo: 'avanzar'; readonly hilo: number }
  | { readonly tipo: 'poner'; readonly campo: string; readonly valor: number | bigint };

const PASOS = ['trae', 'vacia', 'coloca', 'guarda'] as const;
type Paso = (typeof PASOS)[number];

/** Un campo que vale otra cosa después de guardar la palabra. */
interface Cambiado {
  readonly campo: CampoPuesto;
  readonly antes: number;
  readonly despues: number;
}

export type Suceso =
  | {
      readonly tipo: 'paso';
      readonly paso: Paso;
      readonly hilo: number;
      readonly campo: CampoPuesto;
      readonly registro: number;
      readonly nuevo: number;
      readonly cambiados: readonly Cambiado[];
    }
  | {
      readonly tipo: 'puesto';
      readonly campo: CampoPuesto;
      readonly pedido: number | bigint;
      readonly queda: number;
    }
  | { readonly tipo: 'terminado'; readonly hilo: number }
  | { readonly tipo: 'no-existe' | 'sin-campo' | 'no-es-entero' };

function iniciar({ campos: declarados, tareas }: Configuracion): Estado {
  const campos = repartir(declarados);
  const palabras = Math.max(0, ...campos.map(({ palabra }) => palabra + 1));
  const memoria = Array.from({ length: palabras }, () => 0);
  for (const campo of campos) {
    const vale = declarados.find(({ nombre }) => nombre === campo.nombre)?.vale ?? 0;
    memoria[campo.palabra] = colocar(memoria[campo.palabra] ?? 0, campo, vale);
  }
  return {
    campos,
    memoria,
    hilos: tareas.map((tarea) => ({ tarea, hechos: 0, registro: null, nuevo: null })),
    accesos: 0,
    aMano: false,
  };
}

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}
const nada = (estado: Estado, suceso: Suceso): Hecho => ({ estado, sucesos: [suceso] });

const campoDe = ({ campos }: Estado, nombre: string): CampoPuesto | undefined =>
  campos.find((campo) => campo.nombre === nombre);

const conPalabra = ({ memoria }: Estado, cual: number, valor: number): readonly number[] =>
  memoria.map((palabra, i) => (i === cual ? valor : palabra));

/** Lo que queda en el campo y lo que queda en el registro después de un paso. */
function darPaso(
  paso: Paso,
  hilo: Hilo,
  campo: CampoPuesto,
  enMemoria: number,
): Pick<Hilo, 'registro' | 'nuevo'> {
  const registro = hilo.registro ?? enMemoria;
  const { que, cuanto } = hilo.tarea;
  const nuevo = hilo.nuevo ?? (que === 'pon' ? cuanto : leer(enMemoria, campo) + cuanto) % cabenEn(campo);
  switch (paso) {
    case 'trae':
    case 'guarda':
      return { registro, nuevo };
    case 'vacia':
      return { registro: vaciar(registro, campo), nuevo };
    case 'coloca':
      return { registro: colocar(registro, campo, nuevo), nuevo };
  }
}

function avanzar(estado: Estado, cual: number): Hecho {
  const hilo = estado.hilos[cual];
  const campo = hilo === undefined ? undefined : campoDe(estado, hilo.tarea.campo);
  if (hilo === undefined || campo === undefined) return nada(estado, { tipo: 'no-existe' });
  const paso = PASOS[hilo.hechos];
  if (paso === undefined) return nada(estado, { tipo: 'terminado', hilo: cual });

  const enMemoria = estado.memoria[campo.palabra] ?? 0;
  const despues = darPaso(paso, hilo, campo, enMemoria);
  const registro = despues.registro ?? enMemoria;
  const cambiados =
    paso === 'guarda'
      ? estado.campos
          .filter(({ palabra }) => palabra === campo.palabra)
          .map((uno) => ({ campo: uno, antes: leer(enMemoria, uno), despues: leer(registro, uno) }))
          .filter(({ antes, despues: queda }) => antes !== queda)
      : [];
  return {
    estado: {
      ...estado,
      memoria: paso === 'guarda' ? conPalabra(estado, campo.palabra, registro) : estado.memoria,
      hilos: estado.hilos.map((otro, i) =>
        i === cual ? { ...otro, ...despues, hechos: otro.hechos + 1 } : otro,
      ),
      accesos: estado.accesos + (paso === 'trae' || paso === 'guarda' ? 1 : 0),
    },
    sucesos: [{ tipo: 'paso', paso, hilo: cual, campo, registro, nuevo: despues.nuevo ?? 0, cambiados }],
  };
}

/** Como en C: de cualquier entero, también de uno negativo, se quedan los bits que caben. */
function poner(estado: Estado, nombre: string, pedido: number | bigint): Hecho {
  const campo = campoDe(estado, nombre);
  if (campo === undefined) return nada(estado, { tipo: 'sin-campo' });
  if (typeof pedido === 'number' && !Number.isInteger(pedido)) return nada(estado, { tipo: 'no-es-entero' });
  const queda = Number(BigInt.asUintN(campo.ancho, BigInt(pedido)));
  const palabra = colocar(vaciar(estado.memoria[campo.palabra] ?? 0, campo), campo, queda);
  return {
    estado: { ...estado, memoria: conPalabra(estado, campo.palabra, palabra), aMano: true },
    sucesos: [{ tipo: 'puesto', campo, pedido, queda }],
  };
}

const reducir = (estado: Estado, accion: Accion): Hecho =>
  accion.tipo === 'avanzar' ? avanzar(estado, accion.hilo) : poner(estado, accion.campo, accion.valor);

const pendientes = ({ hilos }: Estado): readonly number[] =>
  hilos.flatMap(({ hechos }, i) => (hechos < PASOS.length ? [i] : []));

/** Avanza el que va más atrás, así que con dos hilos se alternan. */
function siguiente(estado: Estado): Accion | null {
  const hechosDe = (i: number): number => estado.hilos[i]?.hechos ?? 0;
  const [primero, ...resto] = pendientes(estado);
  if (primero === undefined) return null;
  const hilo = resto.reduce((atras, i) => (hechosDe(i) < hechosDe(atras) ? i : atras), primero);
  return { tipo: 'avanzar', hilo };
}

/** Lo que ha escrito quien programa. */
export const enC = ({ campo, que, cuanto }: Tarea): string =>
  que === 'pon' ? `d.${campo} = ${cuanto}` : `d.${campo} += ${cuanto}`;

const QUE_HACE: Readonly<Record<Paso, (campo: string) => string>> = {
  trae: (campo) => `trae a un registro la palabra donde está \`${campo}\``,
  vacia: (campo) => `vacía en su registro los bits de \`${campo}\``,
  coloca: (campo) => `coloca en su registro el valor nuevo de \`${campo}\``,
  guarda: () => 'guarda la palabra entera en la memoria',
};

const comoSeEscribe = (numero: number | bigint): string =>
  typeof numero === 'number' && !Number.isFinite(numero) ? String(numero) : numeroEscrito(numero);

function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'poner') return `Poner \`${accion.campo}\` a ${comoSeEscribe(accion.valor)}`;
  const hilo = estado.hilos[accion.hilo];
  if (hilo === undefined) return 'No hay ningún hilo con ese número';
  const paso = PASOS[hilo.hechos];
  const quien = `El hilo ${accion.hilo + 1}`;
  return paso === undefined ? `${quien} ya ha terminado` : `${quien} ${QUE_HACE[paso](hilo.tarea.campo)}`;
}

const bitsDe = ({ ancho, desde }: CampoPuesto): string =>
  ancho === 1 ? `el bit ${desde}` : `los bits ${desde} a ${desde + ancho - 1}`;

export const idDePalabra = (palabra: number): IdPieza => `memoria/palabra-${palabra}`;
export const idDeCampo = ({ palabra, nombre }: CampoPuesto): IdPieza => `${idDePalabra(palabra)}/${nombre}`;

function contarPaso({
  paso,
  hilo,
  campo,
  registro,
  nuevo,
  cambiados,
}: Extract<Suceso, { tipo: 'paso' }>): string {
  const quien = `El hilo ${hilo + 1}`;
  switch (paso) {
    case 'trae':
      return `${quien} trae la palabra entera, \`${enHexadecimal(registro)}\`. No hay ninguna instrucción que traiga solo ${bitsDe(campo)}.`;
    case 'vacia':
      return `${quien} pone a cero ${bitsDe(campo)} con un \`and\`. De momento solo cambia su registro.`;
    case 'coloca':
      return `${quien} desplaza el ${nuevo} hasta su sitio y lo mete con un \`or\`. El registro vale \`${enHexadecimal(registro)}\`.`;
    case 'guarda': {
      const perdidos = cambiados
        .filter(({ campo: otro }) => otro.nombre !== campo.nombre)
        .map(
          ({ campo: otro, antes, despues }) =>
            `\`${otro.nombre}\` valía ${antes} y vuelve a valer ${despues}`,
        );
      return perdidos.length === 0
        ? `${quien} guarda la palabra. \`${campo.nombre}\` vale ${nuevo} y el resto queda como estaba.`
        : `${quien} guarda la palabra, y con ella lo que había en los demás campos cuando la trajo. ${perdidos.join('; ')}. Se ha perdido lo que se había escrito ahí mientras tanto.`;
    }
  }
}

const piezasDe = ({ paso, hilo, cambiados }: Extract<Suceso, { tipo: 'paso' }>): readonly IdPieza[] => [
  `hilo-${hilo}`,
  ...(paso === 'guarda' ? cambiados.map(({ campo }) => idDeCampo(campo)) : [`hilo-${hilo}/registro`]),
];

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'paso':
      return { texto: contarPaso(suceso), piezas: piezasDe(suceso) };
    case 'puesto': {
      const { campo, pedido, queda } = suceso;
      return {
        texto:
          BigInt(pedido) === BigInt(queda)
            ? `\`${campo.nombre}\` pasa a valer ${numeroEscrito(queda)}.`
            : `El ${numeroEscrito(pedido)} no cabe en ${campo.ancho === 1 ? 'un bit' : `${campo.ancho} bits`}, donde solo hay sitio del 0 al ${numeroEscrito(cabenEn(campo) - 1)}. Se pierden los bits de más y queda un ${numeroEscrito(queda)}.`,
        piezas: [idDeCampo(campo)],
      };
    }
    case 'terminado':
      return { texto: `El hilo ${suceso.hilo + 1} ya ha terminado.` };
    case 'no-existe':
      return { texto: 'No hay ningún hilo con ese número.' };
    case 'sin-campo':
      return { texto: 'No hay ningún campo que se llame así.' };
    case 'no-es-entero':
      return { texto: 'Aquí solo van números enteros.' };
  }
}

function examinarPalabra(estado: Estado, cual: number): PiezaViva | null {
  const palabra = estado.memoria[cual];
  if (palabra === undefined) return null;
  const suyos = estado.campos.filter(({ palabra: donde }) => donde === cual);
  return {
    id: idDePalabra(cual),
    padre: 'memoria',
    nombre: `Palabra ${cual + 1}`,
    valor: `\`${enHexadecimal(palabra)}\``,
    explicacion:
      suyos.length === 1
        ? 'Cuatro bytes con un solo campo. Nadie más escribe en ellos.'
        : `Cuatro bytes que comparten ${suyos.length} campos. Quien cambia uno tiene que volver a escribir los demás.`,
    partes: suyos.map(idDeCampo),
    relaciones: [],
  };
}

function examinarCampo(estado: Estado, campo: CampoPuesto): PiezaViva {
  const valor = leer(estado.memoria[campo.palabra] ?? 0, campo);
  return {
    id: idDeCampo(campo),
    padre: idDePalabra(campo.palabra),
    nombre: `\`${campo.nombre}\``,
    valor: `${valor}, \`${valor.toString(2).padStart(campo.ancho, '0')}\` en binario`,
    explicacion: `Está en ${bitsDe(campo)} de la palabra ${campo.palabra + 1}. Le caben valores del 0 al ${cabenEn(campo) - 1}.`,
    partes: [],
    relaciones: [],
    termino: 'campo-de-bits',
  };
}

function relacionesDelHilo(estado: Estado, { tarea, hechos }: Hilo): readonly RelacionViva[] {
  const campo = campoDe(estado, tarea.campo);
  if (campo === undefined || hechos === PASOS.length) return [];
  return [
    {
      tipo: 'alimenta',
      hacia: idDeCampo(campo),
      explicacion: 'Es el campo que quiere cambiar. Para hacerlo reescribe la palabra entera.',
    },
  ];
}

function examinarHilo(estado: Estado, cual: number, hilo: Hilo): PiezaViva {
  return {
    id: `hilo-${cual}`,
    padre: null,
    nombre: `Hilo ${cual + 1}`,
    valor: `\`${enC(hilo.tarea)}\`, ${hilo.hechos} de ${PASOS.length} pasos`,
    explicacion:
      'En C es una sola línea. El procesador la hace en cuatro pasos, y entre uno y otro la memoria puede cambiar.',
    partes: [`hilo-${cual}/registro`],
    relaciones: relacionesDelHilo(estado, hilo),
  };
}

function examinarRegistro(estado: Estado, cual: number, { tarea, registro, hechos }: Hilo): PiezaViva {
  const campo = campoDe(estado, tarea.campo);
  return {
    id: `hilo-${cual}/registro`,
    padre: `hilo-${cual}`,
    nombre: 'Su registro',
    valor: registro === null ? 'vacío' : `\`${enHexadecimal(registro)}\``,
    explicacion:
      registro === null
        ? 'Todavía no ha traído nada de la memoria.'
        : 'Una copia de la palabra que solo ve este hilo. Si la memoria cambia después de traerla, la copia no se entera.',
    partes: [],
    relaciones:
      campo === undefined || registro === null
        ? []
        : [
            {
              tipo: 'copia',
              hacia: idDePalabra(campo.palabra),
              explicacion:
                hechos === PASOS.length
                  ? 'Ya la ha devuelto a la memoria.'
                  : 'La trajo de aquí para cambiarla.',
            },
          ],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'memoria')
    return {
      id,
      padre: null,
      nombre: 'La memoria',
      valor: `${4 * estado.memoria.length} bytes`,
      explicacion: 'Lo que ocupa la `struct`. La ven todos los hilos.',
      partes: estado.memoria.map((_, i) => idDePalabra(i)),
      relaciones: [],
    };
  const campo = estado.campos.find((candidato) => idDeCampo(candidato) === id);
  if (campo !== undefined) return examinarCampo(estado, campo);
  const [, palabra] = /^memoria\/palabra-(\d+)$/u.exec(id) ?? [];
  if (palabra !== undefined) return examinarPalabra(estado, Number(palabra));
  const [, numero, registro] = /^hilo-(\d+)(\/registro)?$/u.exec(id) ?? [];
  const hilo = estado.hilos[Number(numero)];
  if (hilo === undefined) return null;
  return registro === undefined
    ? examinarHilo(estado, Number(numero), hilo)
    : examinarRegistro(estado, Number(numero), hilo);
}

const todosHanAcabado = (estado: Estado): boolean => pendientes(estado).length === 0;

/** Los hilos que, al acabar todo, no encuentran en su campo lo que escribieron. */
const perdidas = (estado: Estado): readonly string[] =>
  estado.hilos.flatMap(({ tarea, nuevo }) => {
    const campo = campoDe(estado, tarea.campo);
    if (campo === undefined || nuevo === null) return [];
    return leer(estado.memoria[campo.palabra] ?? 0, campo) === nuevo ? [] : [tarea.campo];
  });

/** Si ninguna palabra la escriben dos hilos. */
const cadaUnoLaSuya = (estado: Estado): boolean => {
  const palabras = estado.hilos.map(({ tarea }) => campoDe(estado, tarea.campo)?.palabra);
  return new Set(palabras).size === palabras.length;
};

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'cada hilo encuentra al final lo que escribió',
    seCumple: (estado) => !todosHanAcabado(estado) || perdidas(estado).length === 0,
    exigible: (estado) => !estado.aMano && cadaUnoLaSuya(estado),
  },
  {
    nombre: 'ningún campo se sale de su palabra',
    seCumple: ({ campos }) => campos.every(({ desde, ancho }) => desde + ancho <= 32),
  },
];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: ID,
  iniciar,
  reducir,
  siguiente,
  alternativas: (estado) => pendientes(estado).map((hilo) => ({ tipo: 'avanzar', hilo })),
  describir,
  narrar,
  piezas: ({ hilos }) => ['memoria', ...hilos.map((_, i) => `hilo-${i}`)],
  examinar,
  invariantes,
};

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Cambiar unos pocos bits',
  resumen:
    'Qué hace el procesador para escribir en un campo de bits, y qué pasa si dos hilos lo hacen a la vez.',
  representa: [
    'El reparto de los campos `unsigned` que fija la ABI de System V para x86-64, de los bits de menos peso a los de más.',
    'La lectura, la máscara, el desplazamiento y la escritura que hacen falta para cambiar un campo.',
    'Todas las maneras de mezclar los pasos de dos hilos.',
  ],
  omite: [
    'Cuántos bytes trae el compilador. Aquí trae siempre los cuatro del `unsigned`; GCC trae solo uno cuando el campo cabe en él.',
    'Las instrucciones que leen y escriben de una vez, como `or` sobre la memoria. En una máquina con varios núcleos tampoco protegen si no llevan el prefijo `lock`.',
    'Lo que la optimización puede juntar o quitar. Con una carrera de datos, el compilador puede hacer cosas más raras que perder una escritura.',
  ],
  fuentes: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2, «Bit-Fields», p. 20' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.17 y §6.7.3.2, párr. 13 y 14' },
  ],
};

const DATO: Configuracion['campos'] = [
  { nombre: 'x', ancho: 3, vale: 5 },
  { nombre: 'y', ancho: 5, vale: 17 },
  { nombre: 'z', ancho: 1, vale: 1 },
];
const PAR = { nombre: 'par', ancho: 1, vale: 0 } as const;
const VUELTAS = { nombre: 'vueltas', ancho: 31, vale: 41 } as const;
const CADA_UNO_EL_SUYO: Configuracion['tareas'] = [
  { campo: 'par', que: 'pon', cuanto: 1 },
  { campo: 'vueltas', que: 'suma', cuanto: 1 },
];
const JUNTOS: Configuracion = { campos: [PAR, VUELTAS], tareas: CADA_UNO_EL_SUYO };
const SEPARADOS: Configuracion = {
  campos: [PAR, { nombre: '', ancho: 0, vale: 0 }, VUELTAS],
  tareas: CADA_UNO_EL_SUYO,
};

const valorDe = (estado: Estado, nombre: string): number => {
  const campo = campoDe(estado, nombre);
  return campo === undefined ? -1 : leer(estado.memoria[campo.palabra] ?? 0, campo);
};

const escenarios: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  {
    id: 'cambiar-un-campo',
    titulo: 'Un 9 en cinco bits',
    invitacion: 'El hilo quiere poner `y` a 9. Avanza y mira en qué momento cambia la memoria.',
    configuracion: { campos: DATO, tareas: [{ campo: 'y', que: 'pon', cuanto: 9 }] },
    horizonte: 4,
    fotogramas: [0, 1, 2, 3, 4],
    prediccion: {
      pregunta: '¿Cuántas veces hay que ir a la memoria para poner un 9 en `y`?',
      opciones: ['Una', 'Dos', 'Tres, una por campo'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => estado.accesos - 1,
      explicacion: ([{ estado }]) =>
        `${estado.accesos} veces, una para traer la palabra y otra para guardarla. La memoria se lee y se escribe por bytes enteros, así que para no estropear \`x\` y \`z\` hay que saber antes qué valían.`,
    },
  },
  {
    id: 'dar-la-vuelta',
    titulo: 'Uno más que siete',
    invitacion:
      '`x` tiene tres bits y vale 7, todo lo que le cabe. Detrás va `y`, que vale 17. El hilo suma 1 a `x`.',
    configuracion: {
      campos: DATO.map((campo) => (campo.nombre === 'x' ? { ...campo, vale: 7 } : campo)),
      tareas: [{ campo: 'x', que: 'suma', cuanto: 1 }],
    },
    horizonte: 4,
    fotogramas: [0, 2, 4],
    prediccion: {
      pregunta: '¿Cuánto valen `x` e `y` después de sumar 1 a `x`?',
      opciones: ['`x` vale 8', '`x` vale 0 e `y` vale 17', '`x` vale 0 e `y` vale 18'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        if (valorDe(estado, 'x') === 8) return 0;
        return valorDe(estado, 'y') === 17 ? 1 : 2;
      },
      explicacion: ([{ estado }]) =>
        `\`x\` vale ${valorDe(estado, 'x')} e \`y\`, ${valorDe(estado, 'y')}. El 8 necesita cuatro bits, y el que sobra se quita antes de colocar el valor. El vecino no se entera, aunque sus bits estén pegados.`,
    },
  },
  {
    id: 'dos-hilos',
    titulo: 'Dos hilos y dos campos',
    invitacion:
      'Un hilo pone `par` a 1 y el otro suma 1 a `vueltas`, que vale 41. Elige tú quién avanza e intenta que se pierda algo.',
    configuracion: JUNTOS,
    horizonte: 8,
    fotogramas: [0, 2, 7, 8],
    prediccion: {
      pregunta: '¿Se puede perder una de las dos escrituras, si cada hilo toca solo su campo?',
      opciones: [
        'No, porque son campos distintos',
        'Solo la de `vueltas`, que es una suma',
        'Cualquiera de las dos, pero nunca las dos a la vez',
      ],
      segun: 'todas-las-historias',
      correcta: (finales) => {
        const perdidos = new Set(finales.flatMap(({ estado }) => perdidas(estado)));
        if (perdidos.size === 0) return 0;
        return perdidos.size === 1 ? 1 : 2;
      },
      explicacion: (finales) => {
        const parejas = new Set(
          finales.map(({ estado }) => `${valorDe(estado, 'par')} y ${valorDe(estado, 'vueltas')}`),
        );
        return `Según cómo se mezclen los pasos, \`par\` y \`vueltas\` acaban valiendo ${[...parejas].sort().join(', o ')}. Si los dos traen la palabra antes de que ninguno la guarde, el segundo en guardar devuelve a la memoria el campo del otro tal como estaba al principio.`;
      },
    },
  },
  {
    id: 'separados',
    titulo: 'Con una raya en medio',
    invitacion:
      'Los mismos pasos en el mismo orden. A la derecha hay un campo sin nombre de cero bits entre `par` y `vueltas`.',
    configuracion: JUNTOS,
    comparar: { rotulos: ['Juntos', 'Con `unsigned : 0` en medio'], configuracion: SEPARADOS },
    horizonte: 8,
    fotogramas: [2, 8],
    prediccion: {
      pregunta: '¿Qué cambia al poner entre los dos campos otro que no guarda nada?',
      opciones: [
        'Nada, porque mide cero bits',
        'Ya no se pierde ninguna escritura y la `struct` ocupa el doble',
        'Ya no se pierde ninguna escritura y la `struct` ocupa lo mismo',
      ],
      segun: 'las-dos-historias',
      correcta: ([juntos, aparte]) => {
        if (perdidas(aparte.estado).length > 0) return 0;
        return aparte.estado.memoria.length > juntos.estado.memoria.length ? 1 : 2;
      },
      explicacion: ([juntos, aparte]) =>
        `Juntos ocupan ${4 * juntos.estado.memoria.length} bytes y se pierde lo que escribió un hilo. Separados ocupan ${4 * aparte.estado.memoria.length}, cada hilo trae y guarda su propia palabra, y da igual en qué orden lo hagan.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Tus valores',
    invitacion: 'Pon en cada campo el número que quieras y mira los bytes. Prueba con uno que no quepa.',
    configuracion: { campos: DATO, tareas: [{ campo: 'z', que: 'pon', cuanto: 0 }] },
    horizonte: 40,
    fotogramas: [0, 4],
  },
];

export const camposDeBits: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(camposDeBits);
