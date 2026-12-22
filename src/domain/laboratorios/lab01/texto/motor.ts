/**
 * Motor de la mesa `texto`: ejecuta un programa corto que pasa un texto a bytes y unos bytes a texto, letra a
 * letra y byte a byte, en UTF-8, UTF-16 o Latin-1.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { anotarPiezas } from '../comun/piezas.ts';
import { codificar, existe, leerTodo } from './codigos.ts';
import {
  LARGO_MAXIMO,
  type AccionDeTexto,
  type ConfiguracionDeTexto,
  type EstadoDeTexto,
  type Linea,
  type SucesoDeTexto,
} from './estado.ts';
import { examinar, raices } from './piezas.ts';
import { avanzar, conOtrosBytes, empezar, puntosDe, REEMPLAZO } from './programa.ts';
import { describir, narrar } from './textos.ts';

type Paso = Transicion<EstadoDeTexto, SucesoDeTexto>;

const noProcede = (estado: EstadoDeTexto, motivo: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function darUnPaso(estado: EstadoDeTexto): Paso {
  const paso = avanzar(estado);
  if (paso !== null) return { estado: paso.estado, sucesos: paso.hechos };
  return noProcede(
    estado,
    estado.parada === null
      ? 'El programa ha terminado. Escribe otro texto o cambia un bit para verlo otra vez.'
      : 'El programa se ha parado. Cambia un bit, la codificación o lo que hace con los fallos.',
  );
}

/** Acaba la línea que toca y cuenta solo cómo ha quedado, sin repetir cada byte. */
function terminarLinea(estado: EstadoDeTexto): Paso {
  let paso = darUnPaso(estado);
  while (paso.estado !== estado && paso.estado.linea === estado.linea && paso.estado.parada === null)
    paso = darUnPaso(paso.estado);
  const { estado: final, sucesos } = paso;
  return { estado: final, sucesos: sucesos.length > 1 ? sucesos.slice(1) : sucesos };
}

const desdeElPrincipio = (configuracion: ConfiguracionDeTexto, suceso: SucesoDeTexto): Paso => ({
  estado: empezar(configuracion),
  sucesos: [suceso],
});

const LEER_EN_UTF_8: Linea = { clase: 'lee', codificacion: 'utf-8', alFallar: 'sustituir' };
const EN_HEXADECIMAL = /^(?:[0-9a-f]{2}\s*)*$/iu;

function ponerBytes(estado: EstadoDeTexto, texto: string): Paso {
  const limpio = texto.trim();
  if (!EN_HEXADECIMAL.test(limpio))
    return noProcede(estado, 'Los bytes se escriben en hexadecimal, con dos cifras cada uno: `C3 B1`.');
  const bytes = (limpio.match(/[0-9a-f]{2}/giu) ?? []).map((byte) => Number.parseInt(byte, 16));
  if (bytes.length > 4 * LARGO_MAXIMO)
    return noProcede(estado, `Caben ${4 * LARGO_MAXIMO} bytes como mucho, y has puesto ${bytes.length}.`);
  const entrada = { clase: 'bytes', bytes } as const;
  // Con bytes de entrada no hay ningún texto que escribir: el programa empieza por la primera línea que lee.
  const primera = estado.lineas.findIndex(({ clase }) => clase === 'lee');
  const lineas = primera < 0 ? [LEER_EN_UTF_8] : estado.lineas.slice(primera);
  return desdeElPrincipio({ entrada, lineas }, { tipo: 'entrada-cambiada', entrada });
}

function escribir(estado: EstadoDeTexto, texto: string): Paso {
  const cuantos = puntosDe(texto).length;
  if (cuantos > LARGO_MAXIMO)
    return noProcede(estado, `Caben ${LARGO_MAXIMO} puntos como mucho, y ese texto tiene ${cuantos}.`);
  const entrada = { clase: 'texto', texto } as const;
  const lineas: readonly Linea[] =
    estado.lineas[0]?.clase === 'lee'
      ? [{ clase: 'escribe', codificacion: estado.lineas[0].codificacion }, ...estado.lineas]
      : estado.lineas;
  return desdeElPrincipio({ entrada, lineas }, { tipo: 'entrada-cambiada', entrada });
}

function cambiarLinea(estado: EstadoDeTexto, numero: number, nueva: Linea | null): Paso {
  if (nueva === null) return noProcede(estado, 'Esa línea no tiene eso que quieres cambiar.');
  const { entrada, lineas } = estado;
  return desdeElPrincipio(
    { entrada, lineas: lineas.with(numero, nueva) },
    { tipo: 'linea-cambiada', linea: nueva },
  );
}

function alternarBit(estado: EstadoDeTexto, byte: number, bit: number): Paso {
  const antes = Number.isInteger(byte) && byte >= 0 ? estado.bytes[byte] : undefined;
  if (antes === undefined)
    return noProcede(
      estado,
      estado.bytes.length === 0
        ? 'Todavía no hay ningún byte que cambiar.'
        : `Los bytes van de \`b[0]\` a \`b[${estado.bytes.length - 1}]\`: no hay un \`b[${byte}]\`.`,
    );
  if (!Number.isInteger(bit) || bit < 0 || bit > 7)
    return noProcede(estado, `Un byte tiene ocho bits, del 0 al 7: no hay un bit ${bit}.`);
  const valor = antes ^ (1 << bit);
  return {
    estado: conOtrosBytes(estado, estado.bytes.with(byte, valor)),
    sucesos: [{ tipo: 'bit-cambiado', byte, bit, valor }],
  };
}

function actuar(estado: EstadoDeTexto, accion: AccionDeTexto): Paso {
  const linea = 'linea' in accion ? estado.lineas[accion.linea] : undefined;
  switch (accion.tipo) {
    case 'paso':
      return darUnPaso(estado);
    case 'terminar-linea':
      return terminarLinea(estado);
    case 'reiniciar':
      return desdeElPrincipio(estado, { tipo: 'desde-el-principio' });
    case 'escribir':
      return escribir(estado, accion.texto);
    case 'poner-bytes':
      return ponerBytes(estado, accion.texto);
    case 'cambiar-codificacion': {
      const { codificacion } = accion;
      if (linea?.clase === 'lee' && linea.alFallar === 'sin-mirar' && codificacion !== 'utf-8')
        return noProcede(estado, 'El que lee sin mirar solo sabe leer UTF-8.');
      const cambia = linea?.clase === 'escribe' || linea?.clase === 'lee';
      return cambiarLinea(estado, accion.linea, cambia ? { ...linea, codificacion } : null);
    }
    case 'cambiar-fallo': {
      const { alFallar } = accion;
      if (linea?.clase === 'lee' && alFallar === 'sin-mirar' && linea.codificacion !== 'utf-8')
        return noProcede(estado, 'El que lee sin mirar solo sabe leer UTF-8.');
      return cambiarLinea(estado, accion.linea, linea?.clase === 'lee' ? { ...linea, alFallar } : null);
    }
    case 'cortar': {
      const { desde } = accion;
      if (!Number.isInteger(desde) || desde < 0)
        return noProcede(estado, 'Se quita un número entero de bytes, y no menos de cero.');
      return cambiarLinea(estado, accion.linea, linea?.clase === 'corta' ? { ...linea, desde } : null);
    }
    case 'alternar-bit':
      return alternarBit(estado, accion.byte, accion.bit);
  }
}

/** Lo leído va seguido, sin huecos ni bytes repetidos, desde el principio hasta donde se ha llegado. */
function vaSeguido({ leidos, lector, hechos, leyendo, linea, lineas, bytes }: EstadoDeTexto): boolean {
  if (leyendo === null) return true;
  const seguidos = leidos.every(({ desde }, cual) => desde === (leidos[cual - 1]?.hasta ?? 0));
  const ultimo = leidos.at(-1)?.hasta ?? 0;
  const acabada = lineas[linea] !== leyendo;
  const alcanza = lector.faltan > 0 ? lector.desde : acabada ? bytes.length : hechos;
  return seguidos && ultimo === alcanza;
}

/** Los bytes de cada letra que se ha escrito, leídos solos, dan esa letra, y van seguidos hasta el final. */
function loEscritoSeLee({ bytes, cortes, escritoEn, texto }: EstadoDeTexto): boolean {
  if (escritoEn === null || cortes.length === 0) return true;
  let final: number | null = null;
  for (const [cual, corte] of cortes.entries()) {
    if (corte === null) continue;
    if (final !== null && corte !== final) return false;
    const punto = texto[cual] ?? REEMPLAZO;
    final = corte + (codificar(punto, escritoEn)?.length ?? 0);
    const leidos = leerTodo(bytes.slice(corte, final), escritoEn);
    if (leidos.length !== 1 || leidos[0]?.punto !== punto) return false;
  }
  return final === null || final === bytes.length;
}

export const motorDeTexto: Motor<ConfiguracionDeTexto, EstadoDeTexto, AccionDeTexto, SucesoDeTexto> = {
  id: 'lab01/texto',
  iniciar: empezar,
  reducir: (antes, accion) => anotarPiezas(antes, actuar(antes, accion), raices, examinar),
  siguiente: ({ linea, lineas, parada }) =>
    linea < lineas.length && parada === null ? { tipo: 'paso' } : null,
  describir,
  narrar,
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'los bytes que se han escrito, leídos con la misma codificación, dan otra vez el texto',
      seCumple: loEscritoSeLee,
    },
    { nombre: 'lo leído va seguido, sin saltarse ningún byte ni leerlo dos veces', seCumple: vaSeguido },
    {
      nombre: 'cada letra leída ocupa justo los bytes que se usan para escribirla',
      // Quien no comprueba acepta letras escritas con bytes de más, y eso es lo que se quiere enseñar.
      exigible: ({ leyendo }) => leyendo?.alFallar !== 'sin-mirar',
      seCumple: ({ leidos, leyendo }) =>
        leidos.every(
          ({ punto, desde, hasta }) =>
            punto === null ||
            (existe(punto) && codificar(punto, leyendo?.codificacion ?? 'utf-8')?.length === hasta - desde),
        ),
    },
  ],
};
