/**
 * Motor de la mesa `bytes`: ejecuta un programa corto que guarda y lee números en una tira de 16 bytes, y
 * enseña a qué dirección va cada byte en una máquina little-endian y en una big-endian.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { anotarPiezas } from '../comun/piezas.ts';
import {
  LARGO,
  type AccionDeBytes,
  type ConfiguracionDeBytes,
  type EstadoDeBytes,
  type Linea,
  type SucesoDeBytes,
} from './estado.ts';
import { literalEnC } from './literal.ts';
import { examinar, raices } from './piezas.ts';
import {
  avanzar,
  byteDe,
  cabeEnLaTira,
  empezar,
  estaCompleta,
  pesoDelLugar,
  variableDe,
} from './programa.ts';
import { describir, narrar } from './textos.ts';
import { bitsDe, bytesDe, esEnteroSinSigno, patronEscrito, type Tipo } from './tipos.ts';

type Paso = Transicion<EstadoDeBytes, SucesoDeBytes>;

const noProcede = (estado: EstadoDeBytes, motivo: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function darUnPaso(estado: EstadoDeBytes): Paso {
  const paso = avanzar(estado);
  return paso === null
    ? noProcede(
        estado,
        'El programa ha terminado. Cambia un valor, un tipo o la máquina para volver a ejecutarlo.',
      )
    : { estado: paso.estado, sucesos: paso.hechos };
}

/** Acaba la línea que toca y cuenta solo cómo ha quedado, sin repetir cada byte. */
function terminarLinea(estado: EstadoDeBytes): Paso {
  let paso = darUnPaso(estado);
  while (paso.estado.linea === estado.linea && paso.estado !== estado) paso = darUnPaso(paso.estado);
  const { estado: final, sucesos } = paso;
  return { estado: final, sucesos: sucesos.length > 1 ? sucesos.slice(1) : sucesos };
}

/** Si una línea se puede escribir en C tal como está, con las variables que hay. `null` si se puede. */
function porQueNo(configuracion: ConfiguracionDeBytes, linea: Linea): string | null {
  const estado = empezar(configuracion);
  if (!cabeEnLaTira(estado, linea)) return `Se saldría de la tira, que tiene ${LARGO} bytes.`;
  if (
    linea.clase === 'lee' &&
    linea.como !== 'memcpy' &&
    linea.como !== 'puntero' &&
    !esEnteroSinSigno(linea.tipo)
  )
    return `Armar un \`${linea.tipo}\` byte a byte pide un paso más. Aquí solo se hace con \`uint16_t\`, \`uint32_t\` y \`uint64_t\`.`;
  if (linea.clase === 'declara' && literalEnC(linea.tipo, linea.texto) === null) {
    if (patronEscrito(linea.tipo, linea.texto) !== null)
      return 'En C no hay cómo escribir ese `NaN` en concreto. Prueba con `NaN`, a secas.';
    const limpio = linea.texto.trim().replaceAll('`', '').slice(0, 40);
    return limpio === ''
      ? 'No hay ningún valor escrito.'
      : `\`${limpio}\` no es un número que quepa en un \`${linea.tipo}\`.`;
  }
  if (linea.clase === 'a-red') {
    const suya = variableDe(estado, linea.nombre);
    if (suya !== undefined && !esEnteroSinSigno(suya.tipo))
      return `Las funciones que pasan al orden de la red son para enteros sin signo, y \`${linea.nombre}\` es un \`${suya.tipo}\`.`;
  }
  return null;
}

function cambiarLinea(estado: EstadoDeBytes, numero: number, nueva: Linea | null): Paso {
  if (nueva === null) return noProcede(estado, 'Esa línea no tiene eso que quieres cambiar.');
  const configuracion = { ...estado, lineas: estado.lineas.with(numero, nueva) };
  // Cambiar una línea puede estropear otra: un tipo más ancho puede no caber donde se guarda.
  for (const linea of configuracion.lineas) {
    const motivo = porQueNo(configuracion, linea);
    if (motivo !== null) return noProcede(estado, motivo);
  }
  return { estado: empezar(configuracion), sucesos: [{ tipo: 'linea-cambiada', linea: nueva }] };
}

function conTipo(linea: Linea | undefined, tipo: Tipo): Linea | null {
  return linea?.clase === 'declara' || linea?.clase === 'lee' ? { ...linea, tipo } : null;
}

function alternarBit(estado: EstadoDeBytes, byte: number, bit: number): Paso {
  const celda = Number.isInteger(byte) ? estado.memoria[byte] : undefined;
  if (celda === undefined || byte < 0)
    return noProcede(estado, `Los bytes de la tira van del 0 al ${LARGO - 1}: no hay un byte ${byte}.`);
  if (!Number.isInteger(bit) || bit < 0 || bit > 7)
    return noProcede(estado, `Un byte tiene ocho bits, del 0 al 7: no hay un bit ${bit}.`);
  const valor = celda.valor ^ (1 << bit);
  return {
    estado: { ...estado, memoria: estado.memoria.with(byte, { ...celda, valor }) },
    sucesos: [{ tipo: 'bit-cambiado', direccion: estado.direccion + byte, bit, valor }],
  };
}

function actuar(estado: EstadoDeBytes, accion: AccionDeBytes): Paso {
  switch (accion.tipo) {
    case 'paso':
      return darUnPaso(estado);
    case 'terminar-linea':
      return terminarLinea(estado);
    case 'reiniciar':
      return { estado: empezar(estado), sucesos: [{ tipo: 'desde-el-principio' }] };
    case 'cambiar-orden': {
      const { orden } = accion;
      return { estado: empezar({ ...estado, orden }), sucesos: [{ tipo: 'orden-elegido', orden }] };
    }
    case 'escribir': {
      const linea = estado.lineas[accion.linea];
      return cambiarLinea(
        estado,
        accion.linea,
        linea?.clase === 'declara' ? { ...linea, texto: accion.texto } : null,
      );
    }
    case 'cambiar-tipo':
      return cambiarLinea(estado, accion.linea, conTipo(estado.lineas[accion.linea], accion.nuevo));
    case 'mover': {
      const linea = estado.lineas[accion.linea];
      const seMueve = linea !== undefined && 'en' in linea;
      return cambiarLinea(estado, accion.linea, seMueve ? { ...linea, en: accion.en } : null);
    }
    case 'cambiar-acceso': {
      const linea = estado.lineas[accion.linea];
      const { como } = accion;
      if (linea?.clase === 'lee') return cambiarLinea(estado, accion.linea, { ...linea, como });
      const guarda = linea?.clase === 'guarda' && (como === 'memcpy' || como === 'puntero');
      return cambiarLinea(estado, accion.linea, guarda ? { ...linea, como } : null);
    }
    case 'alternar-bit':
      return alternarBit(estado, accion.byte, accion.bit);
    case 'mirar': {
      const { en } = accion;
      if (!Number.isInteger(en) || en < 0 || en >= LARGO)
        return noProcede(estado, `Los bytes de la tira van del 0 al ${LARGO - 1}: no hay un byte ${en}.`);
      return {
        estado: { ...estado, mirando: en },
        sucesos: [{ tipo: 'mirando', direccion: estado.direccion + en }],
      };
    }
  }
}

/** Si los bytes que ha guardado una línea son los de su variable, sin contar lo que cambie el lector después. */
function guardaLosBytesDeSuVariable(estado: EstadoDeBytes): boolean {
  const linea = estado.lineas[estado.linea];
  if (linea?.clase !== 'guarda') return true;
  const variable = variableDe(estado, linea.nombre);
  if (variable === undefined) return true;
  const cuantos = bytesDe(variable.tipo);
  return Array.from({ length: estado.hechos }, (_, lugar) => lugar).every((lugar) => {
    const suyo = byteDe(variable.patron, pesoDelLugar(estado.orden, cuantos, lugar));
    return estado.memoria[linea.en + lugar]?.escrito === suyo;
  });
}

export const motorDeBytes: Motor<ConfiguracionDeBytes, EstadoDeBytes, AccionDeBytes, SucesoDeBytes> = {
  id: 'lab01/bytes',
  iniciar: empezar,
  reducir: (antes, accion) => anotarPiezas(antes, actuar(antes, accion), raices, examinar),
  siguiente: ({ linea, lineas }) => (linea < lineas.length ? { tipo: 'paso' } : null),
  describir,
  narrar,
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'la tira tiene siempre 16 bytes, cada uno de 0 a 255',
      seCumple: ({ memoria }) =>
        memoria.length === LARGO &&
        memoria.every(({ valor }) => Number.isInteger(valor) && valor >= 0 && valor <= 255),
    },
    {
      nombre: 'una variable no guarda más bits de los que caben en su tipo',
      seCumple: ({ variables }) =>
        variables.every(({ tipo, patron }) => patron >= 0n && patron < 1n << BigInt(bitsDe(tipo))),
    },
    {
      nombre: 'un byte que no ha llegado a su variable vale cero en ella',
      seCumple: ({ variables }) =>
        variables.every(
          (variable) =>
            estaCompleta(variable) ||
            variable.llegados.every((llegado, peso) => llegado || byteDe(variable.patron, peso) === 0),
        ),
    },
    {
      nombre: 'a mitad de guardar, los bytes de la tira son los de la variable en el orden de la máquina',
      seCumple: guardaLosBytesDeSuVariable,
    },
  ],
};
