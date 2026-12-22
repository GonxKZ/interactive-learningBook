/** Lo que se lee en la mesa `lab02/coherencia`: qué va a hacer cada núcleo y qué ha pasado en cada paso. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { contar, enumerar } from '../comun/palabras.ts';
import { copiaDe, enMemoria, lineaDe } from './protocolo.ts';
import type { Efecto } from './protocolo.ts';
import { TABLAS } from './tabla.ts';
import type { EstadoDeCopia } from './tabla.ts';
import type { Configuracion, Lugar, Operacion, Sistema, Transaccion } from './tipos.ts';

const codigo = (texto: string): string => `\`${texto}\``;

export const nombreDe = ({ variables }: Configuracion, variable: number): string =>
  codigo(variables[variable]?.nombre ?? '?');

const lineaDeLaVariable = ({ variables }: Configuracion, variable: number): number => {
  const cual = variables[variable];
  return cual === undefined ? 0 : lineaDe(cual);
};

const listar = (nucleos: readonly number[]): string => enumerar(nucleos.map(String));

/** «el núcleo 1», «los núcleos 1 y 2». */
export const losNucleos = (nucleos: readonly number[]): string =>
  nucleos.length === 1 ? `el núcleo ${listar(nucleos)}` : `los núcleos ${listar(nucleos)}`;

const alLugar = (lugar: Lugar): string => (lugar === 'memoria' ? 'a la memoria' : `al núcleo ${lugar}`);

/** Una operación en C, tal como se lee en el programa. */
export function enC(configuracion: Configuracion, operacion: Operacion): string {
  const nombre = configuracion.variables[operacion.variable]?.nombre ?? '?';
  switch (operacion.tipo) {
    case 'leer':
      return `r = ${nombre};`;
    case 'escribir':
      return `${nombre} = ${operacion.valor};`;
    case 'sumar':
      return `${nombre}++;`;
    case 'echar':
      return `/* echa la línea de ${nombre} */`;
  }
}

/** «leer `a`», «escribir 1 en `a`». */
function queQuiere(configuracion: Configuracion, operacion: Operacion): string {
  const nombre = nombreDe(configuracion, operacion.variable);
  switch (operacion.tipo) {
    case 'leer':
      return `leer ${nombre}`;
    case 'escribir':
      return `escribir ${numeroEscrito(operacion.valor)} en ${nombre}`;
    case 'sumar':
      return `sumar 1 a ${nombre}`;
    case 'echar':
      return `el sitio de la línea ${lineaDeLaVariable(configuracion, operacion.variable)}`;
  }
}

/** «Lee `a`, que vale 1», «Suma 1 a `a`, que pasa a valer 3». */
function queHace(configuracion: Configuracion, operacion: Operacion, valor: number): string {
  const nombre = nombreDe(configuracion, operacion.variable);
  switch (operacion.tipo) {
    case 'leer':
      return `lee ${nombre}, que vale ${numeroEscrito(valor)}`;
    case 'escribir':
      return `escribe ${numeroEscrito(valor)} en ${nombre}`;
    case 'sumar':
      return `suma 1 a ${nombre}, que pasa a valer ${numeroEscrito(valor)}`;
    case 'echar':
      return `echa la línea ${lineaDeLaVariable(configuracion, operacion.variable)}`;
  }
}

export function describirOperacion(
  configuracion: Configuracion,
  nucleo: number,
  operacion: Operacion,
): string {
  const nombre = nombreDe(configuracion, operacion.variable);
  switch (operacion.tipo) {
    case 'leer':
      return `El núcleo ${nucleo} lee ${nombre}`;
    case 'escribir':
      return `El núcleo ${nucleo} escribe ${numeroEscrito(operacion.valor)} en ${nombre}`;
    case 'sumar':
      return `El núcleo ${nucleo} suma 1 a ${nombre}`;
    case 'echar':
      return `El núcleo ${nucleo} echa la línea ${lineaDeLaVariable(configuracion, operacion.variable)}`;
  }
}

/** Lo que va a pasar al entregar los mensajes que hay de camino: «Llega el GetS del núcleo 1». */
export function describirEntrega({ protocolo }: Configuracion, { mensajes }: Sistema): string {
  const [primero, ...resto] = mensajes;
  if (primero === undefined) return 'No hay ningún mensaje de camino';
  const { clase, de, para } = primero;
  const laMemoria = protocolo === 'directorio' ? 'el directorio' : 'la memoria';
  const quien = de === 'memoria' ? 'del directorio' : `del núcleo ${de}`;
  const tambien =
    resto.length === 0
      ? ''
      : `, y ${resto.length === 1 ? 'otro mensaje' : `otros ${contar(resto.length, 'mensaje')}`}`;
  if (clase === 'Datos')
    return `Llega ${alLugar(para[0] ?? 'memoria')} la línea que manda ${de === 'memoria' ? laMemoria : `el núcleo ${de}`}${tambien}`;
  return resto.length === 0 ? `Llega el ${clase} ${quien}` : `Llegan el ${clase} ${quien}${tambien}`;
}

// ---------------------------------------------------------------------------------------------------
// Lo que ha pasado

const DEJA: Readonly<Record<EstadoDeCopia, string>> = {
  M: 'M',
  O: 'O, que deja leer y no escribir',
  E: 'E',
  S: 'S, que deja leer y no escribir',
  I: 'I',
};

/** Por qué no puede usar lo que tiene. */
function porQuePide(
  configuracion: Configuracion,
  { operacion, linea, motivo }: Transaccion,
  estaba: EstadoDeCopia,
  caducada: number | null,
): string {
  const nombre = nombreDe(configuracion, operacion.variable);
  switch (motivo) {
    case 'sin-copia':
      return `No tiene la línea ${linea}`;
    case 'permiso':
      return `Tiene la línea ${linea} en ${DEJA[estaba]}`;
    case 'verdadera':
      return `Su copia de la línea ${linea} ya no vale, y en ella ${nombre} se quedó en ${numeroEscrito(caducada ?? 0)}`;
    case 'falsa':
      return `Su copia de la línea ${linea} ya no vale, aunque nadie ha tocado ${nombre}`;
    case 'sitio':
      return `La tenía en ${estaba}`;
  }
}

const donde = ({ protocolo }: Configuracion): string =>
  protocolo === 'directorio' ? 'al directorio' : 'por el bus';

type De<Tipo extends Efecto['tipo']> = Extract<Efecto, { readonly tipo: Tipo }>;

function contarPeticion(configuracion: Configuracion, efecto: De<'pide'>): string {
  const { transaccion, estaba, mensaje, caducada } = efecto;
  const { nucleo, operacion } = transaccion;
  const porque = porQuePide(configuracion, transaccion, estaba, caducada?.valor ?? null);
  if (operacion.tipo === 'echar') {
    const lleva = mensaje.datos === null ? 'avisa de que ya no la tiene' : 'manda la línea a la memoria';
    return `El núcleo ${nucleo} necesita ${queQuiere(configuracion, operacion)}. ${porque}, así que ${lleva} con un ${mensaje.clase}.`;
  }
  return `El núcleo ${nucleo} quiere ${queQuiere(configuracion, operacion)}. ${porque}. Pide ${mensaje.clase} ${donde(configuracion)}.`;
}

/** Las cachés que se quedan sin su copia y no tienen que mandarla. Se cuentan juntas, porque les pasa a la vez. */
function contarPerdidas(perdidas: readonly De<'cede'>[], aQuien: number): readonly string[] {
  const [primera] = perdidas;
  if (primera === undefined) return [];
  const quienes = losNucleos(perdidas.map(({ nucleo }) => nucleo));
  const varios = perdidas.length > 1;
  const sujeto = `${quienes.charAt(0).toUpperCase()}${quienes.slice(1)}`;
  if (!primera.acusa)
    return [`${sujeto} ${varios ? 'pierden' : 'pierde'} su copia, que estaba en ${primera.estaba}.`];
  return [
    `${sujeto} ${varios ? 'tiran' : 'tira'} su copia, que estaba en ${primera.estaba}, y se lo ${varios ? 'dicen' : 'dice'} al ${aQuien}.`,
  ];
}

function contarCesion({ nucleo, estaba, queda, manda }: De<'cede'>, aQuien: number): string {
  const destinos = manda.includes('la-memoria')
    ? `al núcleo ${aQuien} y a la memoria`
    : `al núcleo ${aQuien}`;
  const despues =
    queda === 'I'
      ? ' y se queda sin ella'
      : queda === estaba
        ? ` y sigue teniéndola en ${queda}`
        : `, y la suya pasa a ${queda}`;
  return `El núcleo ${nucleo} la tenía en ${estaba}: la manda ${destinos}${despues}.`;
}

function contarDirectorio({ pide, nucleo, antes, avisa }: De<'mira-el-directorio'>, linea: number): string {
  const { apunte, dueno, lectores } = antes;
  const empieza = `El directorio mira lo que tiene apuntado de la línea ${linea}`;
  if (apunte === 'con-dueno' && dueno !== null) {
    const encargo =
      pide === 'GetS'
        ? `Le reenvía la petición para que se la mande al ${nucleo}`
        : `Le reenvía la petición para que se la mande al ${nucleo} y se quede sin ella, y apunta que ahora responde el ${nucleo}`;
    return `${empieza}: responde de ella el núcleo ${dueno}. ${encargo}.`;
  }
  if (lectores.length === 0)
    return `${empieza}: no la tiene nadie. Se la manda al núcleo ${nucleo} y lo apunta.`;
  const quienes =
    lectores.length === 1
      ? `la tiene para leer el núcleo ${listar(lectores)}`
      : `la tienen para leer los núcleos ${listar(lectores)}`;
  if (pide === 'GetS')
    return `${empieza}: ${quienes}. La memoria está al día, así que se la manda él mismo al ${nucleo}.`;
  if (avisa.length === 0)
    return `${empieza}: ${quienes}, que es quien pide. Se la manda y apunta que ahora responde de ella.`;
  return `${empieza}: ${quienes}. Se la manda al ${nucleo}, le dice que espere ${contar(avisa.length, 'acuse')} y avisa ${avisa.length === 1 ? `al núcleo ${listar(avisa)}` : `a los núcleos ${listar(avisa)}`} para que ${avisa.length === 1 ? 'tire su copia' : 'tiren la suya'}.`;
}

function contarFinal(
  configuracion: Configuracion,
  { transaccion, queda, dato }: De<'acaba'>,
  loTenia: boolean,
): string {
  const { nucleo, operacion, linea } = transaccion;
  if (operacion.tipo === 'echar') return `El núcleo ${nucleo} ya puede usar ese sitio para otra línea.`;
  const llega = loTenia
    ? `El núcleo ${nucleo} ya puede escribir: su copia de la línea ${linea} pasa a ${queda}.`
    : `Al núcleo ${nucleo} le llega la línea ${linea}, y la guarda en ${queda}.`;
  const hace = queHace(configuracion, operacion, dato?.valor ?? 0);
  return `${llega} ${hace.charAt(0).toUpperCase()}${hace.slice(1)}.`;
}

function contarUso(
  configuracion: Configuracion,
  { nucleo, operacion, estaba, queda, dato }: De<'usa'>,
): string {
  const linea = lineaDeLaVariable(configuracion, operacion.variable);
  if (operacion.tipo === 'echar') {
    return estaba === 'I'
      ? `El núcleo ${nucleo} no tiene ninguna copia de la línea ${linea} que valga, así que no hay nada que echar.`
      : `El núcleo ${nucleo} echa la línea ${linea}, que tenía en ${estaba}. No avisa a nadie, porque de una línea en S no responde esta caché.`;
  }
  const hace = `El núcleo ${nucleo} ${queHace(configuracion, operacion, dato?.valor ?? 0)}.`;
  if (operacion.tipo === 'leer')
    return `${hace} Tiene la línea ${linea} en ${estaba}, y no necesita pedir nada.`;
  return estaba === queda
    ? `${hace} Tiene la línea ${linea} en ${estaba}, y no necesita avisar a nadie.`
    : `${hace} Tenía la línea ${linea} en ${estaba} y sabe que nadie más la tiene, así que la pasa a ${queda} sin decir nada.`;
}

/** Si quien pide la línea para leer es el único que la va a tener, en un protocolo con el estado E. */
function leeEstandoSola({ protocolo }: Configuracion, { enCurso, copias }: Sistema): boolean {
  if (enCurso?.operacion.tipo !== 'leer') return false;
  const { nucleo, linea } = enCurso;
  return (
    TABLAS[protocolo].I.leer.siEstaSola !== undefined &&
    copias.every((suyas, cual) => cual === nucleo || (suyas[linea]?.estado ?? 'I') === 'I')
  );
}

/** Lo que ha pasado en un paso, en el orden en que se entiende mejor. */
export function contarPaso(
  configuracion: Configuracion,
  antes: Sistema,
  despues: Sistema,
  efectos: readonly Efecto[],
): string {
  const enCurso = antes.enCurso ?? despues.enCurso;
  const quien = enCurso?.nucleo ?? 0;
  const linea = enCurso?.linea ?? 0;
  const oida = antes.mensajes.find(({ clase }) => clase === 'GetS' || clase === 'GetM');
  const acuses = efectos.filter(({ tipo }) => tipo === 'recibe-acuses').length;
  const cesiones = efectos.filter((efecto): efecto is De<'cede'> => efecto.tipo === 'cede');
  const frases = efectos.flatMap((efecto): readonly string[] => {
    switch (efecto.tipo) {
      case 'usa':
        return [contarUso(configuracion, efecto)];
      case 'pide':
        return [contarPeticion(configuracion, efecto)];
      case 'cede':
      case 'recibe-acuses':
        return [];
      case 'contesta-la-memoria':
        if (efecto.exclusiva)
          return ['No la tiene nadie. Contesta la memoria, y dice que es la única copia.'];
        if (efecto.yaLaTiene)
          return [`Contesta la memoria, que manda la línea aunque el ${quien} ya la tenga.`];
        return [
          'Contesta la memoria, que está al día.',
          ...(leeEstandoSola(configuracion, antes)
            ? [
                'La había repartido para leer y nadie le dice cuándo se echa una copia en S, así que no puede asegurar que esta sea la única.',
              ]
            : []),
        ];
      case 'mira-el-directorio':
        return [contarDirectorio(efecto, linea)];
      case 'guarda-la-memoria':
        return [
          efecto.cambia
            ? 'La memoria la guarda y vuelve a estar al día.'
            : 'La memoria también la recibe, y ya tenía lo mismo.',
        ];
      case 'apunta-la-salida':
        if (efecto.apunte.apunte === 'nadie') return [`Apunta que la línea ${linea} ya no la tiene nadie.`];
        return [
          efecto.apunte.lectores.length > 0
            ? `El directorio borra al núcleo ${quien} de su lista. En ella ${efecto.apunte.lectores.length === 1 ? 'queda' : 'quedan'} ${losNucleos(efecto.apunte.lectores)}.`
            : `Apunta que la línea ${linea} puede estar todavía en otras cachés, para leer.`,
        ];
      case 'espera-acuses':
        return [
          `Al núcleo ${quien} le llega la línea ${linea}, pero todavía no puede escribir en ella: ${efecto.cuantos === 1 ? 'le falta un acuse' : `le faltan ${contar(efecto.cuantos, 'acuse')}`}.`,
        ];
      case 'acaba':
        return [
          contarFinal(
            configuracion,
            efecto,
            efecto.transaccion.datos !== null && copiaDe(antes, quien, linea).estado !== 'I',
          ),
        ];
    }
  });
  const principio = [
    ...(oida === undefined || configuracion.protocolo === 'directorio'
      ? []
      : [
          `Todos oyen que el núcleo ${quien} quiere la línea ${linea} para ${oida.clase === 'GetS' ? 'leer' : 'escribir'}.`,
        ]),
    ...(acuses === 0
      ? []
      : [acuses === 1 ? 'Llega el acuse que faltaba.' : `Llegan los ${contar(acuses, 'acuse')}.`]),
  ];
  return [
    ...principio,
    ...cesiones.filter(({ manda }) => manda.length > 0).map((cesion) => contarCesion(cesion, quien)),
    ...contarPerdidas(
      cesiones.filter(({ manda }) => manda.length === 0),
      quien,
    ),
    ...frases,
  ].join(' ');
}

/** Una operación entera, en dos frases como mucho: qué ha hecho y qué ha costado. */
export function contarOperacion(
  configuracion: Configuracion,
  antes: Sistema,
  despues: Sistema,
  nucleo: number,
  operacion: Operacion,
  efectos: readonly Efecto[],
): string {
  const linea = lineaDeLaVariable(configuracion, operacion.variable);
  const uso = efectos.find((efecto): efecto is De<'usa'> => efecto.tipo === 'usa');
  if (uso !== undefined) return contarUso(configuracion, uso);
  const valor = despues.vigente[operacion.variable]?.valor ?? 0;
  const hace = `El núcleo ${nucleo} ${queHace(configuracion, operacion, valor)}.`;
  const cesiones = efectos.filter((efecto): efecto is De<'cede'> => efecto.tipo === 'cede');
  const manda = cesiones.find((cesion) => cesion.manda.length > 0);
  const pierden = cesiones.filter(({ queda, manda: destinos }) => queda === 'I' && destinos.length === 0);
  if (operacion.tipo === 'echar') {
    return `${hace} ${enMemoria(despues, linea).apunte === 'nadie' ? 'Ya no la tiene nadie.' : 'Puede quedar alguna copia para leer.'}`;
  }
  const origen =
    manda === undefined
      ? copiaDe(antes, nucleo, linea).estado === 'O'
        ? 'Ya tenía la línea y ha pedido permiso para escribir'
        : `La línea ${linea} se la ha mandado la memoria`
      : `La línea ${linea} se la ha mandado el núcleo ${manda.nucleo}, que ${manda.queda === 'I' ? 'se queda sin ella' : `la tiene ahora en ${manda.queda}`}`;
  const perdidas =
    pierden.length === 0
      ? ''
      : `, y ${losNucleos(pierden.map((cesion) => cesion.nucleo))} ${pierden.length === 1 ? 'pierde' : 'pierden'} su copia`;
  return `${hace} ${origen}${perdidas}.`;
}
