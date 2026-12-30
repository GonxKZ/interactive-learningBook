/** Todo lo que cuenta la mesa `coma-flotante`: cada etapa, cada línea del programa y cada acción. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { decimal } from '../comun/bits.ts';
import { BITS_DE_MAS, type Etapa, type Operacion, type Regla, type Separado } from '../comun/camino.ts';
import {
  decodificar,
  FORMATOS,
  legible,
  valorDe,
  type FormatoFlotante,
  type Modo,
  type NombreDeFormato,
} from '../comun/flotante.ts';
import { enPocasCifras, restarRacionales, valorAbsoluto, type Racional } from '../comun/racional.ts';
import type { AccionDeFlotante, Contexto, EstadoDeFlotante, Linea, SucesoDeFlotante } from './estado.ts';
import { mirarCuenta } from './programa.ts';

const SIMBOLOS: Readonly<Record<Operacion, string>> = {
  sumar: '+',
  restar: '-',
  multiplicar: '*',
  dividir: '/',
};

export const NOMBRES_DE_MODO: Readonly<Record<Modo, string>> = {
  'al-par': 'al más cercano, y en un empate al par',
  'hacia-cero': 'hacia el cero',
  'hacia-arriba': 'hacia +∞',
  'hacia-abajo': 'hacia −∞',
};

/** Cómo se llama cada formato en C, y cómo en la norma si C no tiene un tipo para él. */
export const NOMBRES_DE_TIPO: Readonly<Record<NombreDeFormato, string>> = {
  'ocho-bits': 'el formato de 8 bits',
  binary16: '`_Float16`',
  bfloat16: 'bfloat16',
  binary32: '`float`',
  binary64: '`double`',
};

/** «s = a + b», tal como se escribe en C. */
export function escribirLinea(linea: Linea): string {
  switch (linea.clase) {
    case 'cuenta':
      return `${linea.en} = ${linea.a} ${SIMBOLOS[linea.operacion]} ${linea.b}`;
    case 'copia':
      return `${linea.en} = ${linea.de}`;
    case 'compara':
      return `${linea.a} == ${linea.b}`;
    case 'siguiente':
      return `bits(${linea.en}) + 1`;
  }
}

/** Un número entero en binario con su coma: «1,1001 1001», con `tras` cifras detrás de la coma. */
export function enBinario(valor: bigint, tras: number): string {
  const cifras = valor.toString(2).padStart(tras + 1, '0');
  const corte = cifras.length - tras;
  const fraccion = cifras.slice(corte).replace(/(?<=^(?:.{4})+)(?=.)/gu, ' ');
  return fraccion === '' ? cifras : `${cifras.slice(0, corte)},${fraccion}`;
}

/** Un registro con sus tres bits de más, separados por una barra. */
export const conBitsDeMas = (f: FormatoFlotante, registro: bigint): string =>
  `${enBinario(registro >> BigInt(BITS_DE_MAS), f.bitsFraccion)} | ${(registro & 7n).toString(2).padStart(BITS_DE_MAS, '0')}`;

const exponenteEnTexto = (e: number): string => decimal(BigInt(e));

/** Lo que vale la variable y cuánto se aparta de lo que valdría sin haber redondeado nunca. */
function compararConExacto(
  f: FormatoFlotante,
  nombre: string,
  patron: bigint,
  exacto: Racional | null,
): string {
  const [valor, suTexto] = [valorDe(f, patron), legible(f, patron)];
  const vale = `\`${nombre}\` vale ${suTexto}`;
  if (valor === null || exacto === null) return `${vale}.`;
  const error = restarRacionales(valor, exacto);
  if (error.num === 0n) return `${vale}, lo mismo que sin redondear.`;
  const cuanto = `${enPocasCifras(valorAbsoluto(error), 3)} ${error.num > 0n ? 'de más' : 'de menos'}`;
  const seria = enPocasCifras(exacto, 5);
  return seria === suTexto
    ? `\`${nombre}\` se escribe ${suTexto}, igual que sin redondear, pero lo que guarda lleva ${cuanto}.`
    : `${vale}. Sin redondear nunca sería ${seria}, así que lleva ${cuanto}.`;
}

/* Las etapas -------------------------------------------------------------------------------------- */

function contarSeparado(nombre: string, { clase, exponente, volcado }: Separado, f: FormatoFlotante): string {
  if (volcado) return `\`${nombre}\` es subnormal y, como están apagados, entra como 0`;
  switch (clase) {
    case 'normal':
      return `\`${nombre}\` tiene exponente ${exponenteEnTexto(exponente)}`;
    case 'subnormal':
      return `\`${nombre}\` es subnormal, con el exponente más bajo, ${exponenteEnTexto(f.eMin)}, y sin 1 delante`;
    case 'cero':
      return `\`${nombre}\` es cero`;
    case 'infinito':
      return `\`${nombre}\` es infinito`;
    case 'nan':
      return `\`${nombre}\` es un \`NaN\``;
  }
}

function contarSeparar({ a, b, formato }: Contexto, etapa: Etapa & { etapa: 'separar' }): string {
  const f = FORMATOS[formato];
  const uno = contarSeparado(a, etapa.a, f);
  const frase = a === b ? uno : `${uno}, y ${contarSeparado(b, etapa.b, f)}`;
  const conUno = etapa.a.clase === 'normal' || etapa.b.clase === 'normal';
  return `Se separan el signo, el exponente y el significando: ${frase}.${
    conUno ? ' A los normales se les pone delante el 1 que no está guardado.' : ''
  }`;
}

type EtapaDeRegla = Etapa & { readonly etapa: 'regla' };

const ceroEscrito = (signo: 0 | 1): string => (signo === 1 ? '−0' : '+0');

const REGLAS: Readonly<Record<Regla, (c: Contexto, de: string, etapa: EtapaDeRegla) => string>> = {
  nan: (_, de, { avisos }) =>
    avisos.invalida
      ? `Con un \`NaN\` no se opera. Aquí hay uno de los que avisan, los que tienen a 0 el primer bit de la fracción, y se enciende el aviso de operación inválida. El resultado lleva los bits del de \`${de}\`, con ese primer bit a 1.`
      : `Con un \`NaN\` no se opera. El resultado es otro \`NaN\` con los mismos bits que el de \`${de}\`, para poder saber de dónde salió.`,
  'infinito-menos-infinito': () =>
    'Infinito menos infinito no tiene respuesta, porque puede ser cualquier número. El resultado es `NaN`, y queda encendido el aviso de operación inválida.',
  'infinito-mas-algo': (_, de) =>
    `Sumarle o quitarle algo a un infinito lo deja igual. El resultado es el infinito de \`${de}\`, con el signo que le toca.`,
  'cero-por-infinito': () =>
    'Cero por infinito no tiene respuesta. El resultado es `NaN`, y queda encendido el aviso de operación inválida.',
  'infinito-por-algo': () =>
    'Infinito por un número que no es cero es infinito. El signo sale de los dos signos.',
  'cero-por-algo': () => 'Cero por un número es cero. El signo sale de los dos signos, así que puede ser −0.',
  'cero-entre-cero': () =>
    'Cero entre cero no tiene respuesta, porque cualquier número por cero da cero. El resultado es `NaN`, y queda encendido el aviso de operación inválida.',
  'infinito-entre-infinito': () =>
    'Infinito entre infinito no tiene respuesta. El resultado es `NaN`, y queda encendido el aviso de operación inválida.',
  'algo-entre-cero': ({ b }) =>
    `\`${b}\` es cero. Al dividir un número entre valores cada vez más pequeños, el cociente crece sin límite, y por eso el resultado es infinito. Se enciende el aviso de división entre cero, pero el programa sigue.`,
  'infinito-entre-algo': () => 'Infinito entre un número es infinito. El signo sale de los dos signos.',
  'algo-entre-infinito': () => 'Un número entre infinito es cero. El signo sale de los dos signos.',
  'cero-entre-algo': () => 'Cero entre un número es cero. El signo sale de los dos signos.',
  'suma-de-ceros': ({ operacion, modo }, _, { signos: [a, b] }) => {
    const suma = `${ceroEscrito(a)} y ${ceroEscrito(b)}`;
    const cuales = operacion === 'restar' ? `Restar es sumar el contrario: quedan ${suma}` : `Son ${suma}`;
    if (a === b) return `${cuales}, con el mismo signo, y se conserva.`;
    return `${cuales}, con signos contrarios, y sale ${modo === 'hacia-abajo' ? '−0, porque se redondea hacia −∞' : '+0'}.`;
  },
  'suma-con-un-cero': ({ operacion }, de, etapa) =>
    `Uno de los dos es cero, así que queda el otro, \`${de}\`, ${operacion === 'restar' && etapa.de === 'b' ? 'con el signo cambiado y ' : ''}sin redondear.`,
};

const posiciones = (cuantas: number): string => `${cuantas} ${cuantas === 1 ? 'posición' : 'posiciones'}`;
const bits = (cuantos: number): string => `${cuantos} ${cuantos === 1 ? 'bit' : 'bits'}`;

function contarAlinear({ a, b, formato }: Contexto, etapa: Etapa & { etapa: 'alinear' }): string {
  const { grande, distancia, movido, pierde, exponente } = etapa;
  const pequeno = grande === 'a' ? b : a;
  if (distancia === 0)
    return `Los dos tienen exponente ${exponenteEnTexto(exponente)}, así que sus columnas ya coinciden y no hay que mover nada.`;
  const f = FORMATOS[formato];
  const mueve = `Para que coincidan las columnas, el significando de \`${pequeno}\` se corre ${posiciones(distancia)} a la derecha`;
  if (movido === 1n && !pierde)
    return `${mueve}. Solo tenía un bit a 1, y ha quedado en el último de los tres bits de más. No se ha perdido nada.`;
  if (movido === 1n)
    return `${mueve}. Son tantas que no queda ninguno de sus bits. Solo el último de los tres bits de más, el pegajoso, recuerda que ahí había algo.`;
  const caen = (movido & 7n) !== 0n;
  return `${mueve}. Queda \`${conBitsDeMas(f, movido)}\`. ${
    caen
      ? 'Detrás de la barra están los tres bits de más, donde se guarda lo que se sale por la derecha.'
      : 'No se ha salido ninguno por la derecha.'
  }`;
}

function contarOperar({ operacion, formato }: Contexto, etapa: Etapa & { etapa: 'operar' }): string {
  const { como, registro, exponente, bitsDeMas } = etapa;
  const f = FORMATOS[formato];
  const queda = `\`${enBinario(registro, f.bitsFraccion + bitsDeMas)}\``;
  switch (como) {
    case 'sumar':
      return `${operacion === 'restar' ? 'Restar un número de signo contrario es sumar: se' : 'Se'} suman los significandos y sale ${queda}.`;
    case 'restar':
      if (registro === 0n) return 'Se restan los significandos. Son iguales y se anulan del todo.';
      return `${operacion === 'sumar' ? 'Los signos son contrarios, así que se restan los significandos' : 'Se restan los significandos'}, el menor del mayor, y sale ${queda}.`;
    case 'multiplicar': {
      const enBits = registro.toString(2);
      const cabe = enBits.replace(/0+$/u, '').length <= f.precision;
      const sobran = enBits.length > f.precision ? '. Los que sobran son ceros' : '';
      return `Se multiplican los significandos y se suman los exponentes, que dan ${exponenteEnTexto(exponente)}. El producto exacto ocupa ${bits(enBits.length)}, y en ${NOMBRES_DE_TIPO[formato]} ${cabe ? `caben ${f.precision}${sobran}` : `solo caben ${f.precision}`}: ${queda}.`;
    }
    case 'dividir':
      return `Se dividen los significandos y se restan los exponentes, que dan ${exponenteEnTexto(exponente)}. Sale ${queda}. ${
        (registro & 1n) === 1n
          ? 'La división no es exacta, y el último bit se queda a 1 para recordarlo.'
          : 'La división es exacta.'
      }`;
  }
}

function contarNormalizar({ formato }: Contexto, etapa: Etapa & { etapa: 'normalizar' }): string {
  const { movido, exponente, registro, enElFondo } = etapa;
  const f = FORMATOS[formato];
  const queda = `Queda \`${conBitsDeMas(f, registro)}\` con exponente ${exponenteEnTexto(exponente)}`;
  if (enElFondo) {
    return `El exponente no puede bajar de ${exponenteEnTexto(f.eMin)}, y con él el número no llega a tener un 1 delante de la coma. ${queda}: de momento es subnormal, y le quedan menos bits de precisión.`;
  }
  if (movido === 0) return `Ya hay un 1 delante de la coma, así que no hay que moverlo. ${queda}.`;
  return movido > 0
    ? `Hay cifras de más delante de la coma. Se corre ${posiciones(movido)} a la derecha y el exponente sube lo mismo. ${queda}.`
    : `Delante de la coma no ha quedado ningún 1. Se corre ${posiciones(-movido)} a la izquierda, por la derecha entran ceros y el exponente baja lo mismo. ${queda}.`;
}

const RESTOS = {
  poco: 'menos de medio hueco',
  mitad: 'medio hueco justo',
  mucho: 'más de medio hueco',
} as const;

function contarRedondear({ modo, formato }: Contexto, etapa: Etapa & { etapa: 'redondear' }): string {
  const { resto, sube, seLlena, exponente, signo, significando } = etapa;
  if (resto === 'nada')
    return 'Los tres bits de más son 0. El resultado cabe entero y no hay nada que redondear.';
  const sobra = `Los tres bits de más dicen que el resultado exacto pasa de esta marca en ${RESTOS[resto]}.`;
  const seQueda = sube ? 'se va a la siguiente' : 'se queda en ella';
  const porque = ((): string => {
    switch (modo) {
      case 'al-par':
        return resto === 'mitad'
          ? `Es un empate, y ${seQueda} porque ${sube ? 'el último bit de esta es 1' : 'su último bit es 0'}`
          : `Al redondear a la más cercana, ${seQueda}`;
      case 'hacia-cero':
        return `Al redondear hacia el cero, ${seQueda}`;
      case 'hacia-arriba':
      case 'hacia-abajo':
        return `Al redondear ${NOMBRES_DE_MODO[modo]}${signo === 1 ? ' un número negativo' : ''}, ${seQueda}`;
    }
  })();
  const llena = seLlena
    ? ` Todos los bits eran 1, así que al subir se pasa a la ventana siguiente, con exponente ${exponenteEnTexto(exponente)}.`
    : '';
  return `${sobra} ${porque}.${llena} Queda \`${enBinario(significando, FORMATOS[formato].bitsFraccion)}\`.`;
}

function contarJuntar({ formato, modo }: Contexto, { cierre, patron }: Etapa & { etapa: 'juntar' }): string {
  const f = FORMATOS[formato];
  const guarda = `Se guarda \`${enHexadecimal(f, patron)}\``;
  switch (cierre) {
    case 'normal':
      return `Se juntan el signo, el exponente y la fracción, sin el 1 de delante. ${guarda}.`;
    case 'sube-a-normal':
      return `Al redondear ha llegado al menor número normal, así que ya tiene un 1 delante. ${guarda}.`;
    case 'subnormal':
      return `Se juntan los campos. Como no hay un 1 delante, el exponente se escribe con todos los bits a 0. ${guarda}.`;
    case 'a-cero':
      return `No ha quedado ningún bit: el resultado es más pequeño que la primera marca de la regla y se guarda ${legible(f, patron)}.`;
    case 'volcado':
      return `El resultado es más pequeño que el menor número normal. Como los subnormales están apagados, se guarda ${legible(f, patron)} y se pierde entero.`;
    case 'cancelado':
      return `Queda cero. El signo lo pone el modo de redondeo: ${modo === 'hacia-abajo' ? 'hacia −∞ es −0' : 'es +0'}.`;
    case 'desbordado':
      return `El exponente pasa de ${f.eMax}, que es el mayor. ${
        patron === (patron & f.bitSigno) + f.infinito
          ? `Se guarda ${legible(f, patron)}`
          : `Este modo no deja llegar a infinito, y se guarda el mayor número que hay, ${legible(f, patron)}`
      }.`;
  }
}

export const enHexadecimal = (f: FormatoFlotante, patron: bigint): string =>
  `0x${patron
    .toString(16)
    .padStart(f.anchura / 4, '0')
    .replace(/(?<=.)(?=(?:.{4})+$)/gu, f.anchura < 32 ? '' : ' ')}`;

export function contarEtapa(contexto: Contexto, etapa: Etapa): string {
  switch (etapa.etapa) {
    case 'separar':
      return contarSeparar(contexto, etapa);
    case 'regla':
      return REGLAS[etapa.regla](contexto, etapa.de === null ? '' : contexto[etapa.de], etapa);
    case 'alinear':
      return contarAlinear(contexto, etapa);
    case 'operar':
      return contarOperar(contexto, etapa);
    case 'normalizar':
      return contarNormalizar(contexto, etapa);
    case 'redondear':
      return contarRedondear(contexto, etapa);
    case 'juntar':
      return contarJuntar(contexto, etapa);
  }
}

/* Los sucesos ------------------------------------------------------------------------------------- */

function contarComparada({
  formato,
  linea,
  a,
  b,
  orden,
  volcado,
}: SucesoDeFlotante & { tipo: 'comparada' }): string {
  const f = FORMATOS[formato];
  const [x, y] = [legible(f, a), legible(f, b)];
  const texto = `\`${escribirLinea(linea)}\``;
  const ceros = volcado ? ' Los subnormales están apagados, así que al comparar cuentan como 0.' : '';
  if (orden === 'desordenado')
    return `${texto} es falso y vale 0. \`NaN\` no es igual a ningún número, tampoco a sí mismo. Es la manera de reconocerlo.`;
  if (orden !== 'igual') return `${texto} es falso y vale 0: a un lado hay ${x} y al otro, ${y}.${ceros}`;
  const dosCeros = a !== b && decodificar(f, a).clase === 'cero' && decodificar(f, b).clase === 'cero';
  if (dosCeros) return `${texto} es cierto y vale 1. 0 y −0 tienen bits distintos, pero son el mismo número.`;
  return volcado
    ? `${texto} es cierto y vale 1: los subnormales están apagados, así que al comparar los dos cuentan como 0.`
    : `${texto} es cierto y vale 1: en los dos lados hay ${x}.`;
}

export function narrar(suceso: SucesoDeFlotante): Narracion {
  return { texto: contar(suceso), piezas: suceso.piezas ?? [] };
}

function contar(suceso: SucesoDeFlotante): string {
  switch (suceso.tipo) {
    case 'etapa':
      return contarEtapa(suceso.contexto, suceso.etapa);
    case 'guardada': {
      const { formato, linea, nombre, patron, exacto } = suceso;
      const f = FORMATOS[formato];
      return `Tras \`${escribirLinea(linea)}\`, ${compararConExacto(f, nombre, patron, exacto)}`;
    }
    case 'comparada':
      return contarComparada(suceso);
    case 'siguiente': {
      const f = FORMATOS[suceso.formato];
      return `\`${enHexadecimal(f, suceso.patron)}\` es ${legible(f, suceso.patron)}.`;
    }
    case 'dato-cambiado': {
      const { formato, nombre, posicion, patron, exacto } = suceso;
      const f = FORMATOS[formato];
      const cambio = posicion === null ? '' : `Cambia el bit ${posicion}. `;
      return `${cambio}Ahora \`${nombre}\` guarda ${legible(f, patron)}.${compararConEscrito(f, patron, exacto)} El programa vuelve al principio.`;
    }
    case 'operacion-elegida':
      return `La línea pasa a ser \`${escribirLinea(suceso.linea)}\`. El programa vuelve al principio.`;
    case 'modo-elegido':
      return `A partir de ahora se redondea ${NOMBRES_DE_MODO[suceso.modo]}. El programa vuelve al principio.`;
    case 'subnormales-elegidos':
      return `Los subnormales quedan ${suceso.subnormales ? 'encendidos' : 'apagados: entran y salen como 0'}. El programa vuelve al principio.`;
    case 'desde-el-principio':
      return 'El programa vuelve al principio, con los mismos números.';
    case 'no-procede':
      return suceso.motivo;
  }
}

function compararConEscrito(f: FormatoFlotante, patron: bigint, exacto: Racional | null): string {
  const valor = valorDe(f, patron);
  if (valor === null || exacto === null) return '';
  const error = restarRacionales(valor, exacto);
  if (error.num === 0n) return '';
  return ` El número escrito no está en la regla, y el más cercano se separa ${enPocasCifras(valorAbsoluto(error), 3)}.`;
}

/* Las acciones ------------------------------------------------------------------------------------ */

const ETAPAS: Readonly<Record<Etapa['etapa'], string>> = {
  separar: 'Separar los campos',
  regla: 'Aplicar la regla de los casos especiales',
  alinear: 'Alinear los significandos',
  operar: 'Operar con los significandos',
  normalizar: 'Dejar un solo 1 delante de la coma',
  redondear: 'Redondear',
  juntar: 'Juntar los campos y guardar',
};

function describirPaso(estado: EstadoDeFlotante): string {
  const linea = estado.lineas[estado.linea];
  if (linea === undefined) return 'El programa ha terminado';
  const texto = `\`${escribirLinea(linea)}\``;
  if (linea.clase === 'compara') return `Comparar con ${texto}`;
  if (linea.clase === 'siguiente') return `Pasar al patrón siguiente de \`${linea.en}\``;
  if (linea.clase === 'copia' || !estado.porDentro) return `Ejecutar ${texto}`;
  const mirada = mirarCuenta(estado);
  const enEsta = estado.cuenta?.linea === estado.linea;
  const etapa = enEsta && mirada !== null ? mirada.etapas[mirada.hechas] : undefined;
  return `${ETAPAS[etapa?.etapa ?? 'separar']} en ${texto}`;
}

export function describir(accion: AccionDeFlotante, estado: EstadoDeFlotante): string {
  switch (accion.tipo) {
    case 'paso':
      return describirPaso(estado);
    case 'terminar-linea': {
      const linea = estado.lineas[estado.linea];
      return linea === undefined
        ? 'El programa ha terminado'
        : `Acabar \`${escribirLinea(linea)}\` de una vez`;
    }
    case 'reiniciar':
      return 'Volver al principio del programa';
    case 'escribir':
      return `Escribir otro número en \`${accion.nombre.replaceAll('`', '')}\``;
    case 'alternar-bit':
      return `Cambiar el bit ${accion.posicion} de \`${accion.nombre.replaceAll('`', '')}\``;
    case 'cambiar-operacion':
      return `Cambiar la operación de la línea ${accion.linea + 1}: ${accion.operacion}`;
    case 'cambiar-modo':
      return `Redondear ${NOMBRES_DE_MODO[accion.modo]}`;
    case 'cambiar-subnormales':
      return accion.subnormales ? 'Encender los subnormales' : 'Apagar los subnormales';
  }
}
