/** Las piezas que se pueden señalar en el instrumento y cómo están en cada instante. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { BITS, bitsDe, claveDeExterno, loQueHay, ordenesDe } from './estado.ts';
import type { Acceso, Estado, Externo } from './estado.ts';
import { elByte, loQuePasaFuera, nombreDeLuz } from './palabras.ts';
import { escribirSentencia, loQueVale, REGISTROS } from './programa.ts';
import type { Registro, Sentencia } from './programa.ts';

const REGISTRO_DE: Readonly<Record<Registro, IdPieza>> = {
  LUCES: 'luces',
  PONER: 'poner',
  AVISOS: 'avisos',
  ESTADO: 'estado',
  DATO: 'dato',
};

export const PRIMER_NIVEL: readonly IdPieza[] = ['programa', 'procesador', 'bus', 'periferico', 'fuera'];

const cosas = (cuantas: number, una: string, varias: string): string =>
  cuantas === 0 ? 'nada' : `${cuantas} ${cuantas === 1 ? una : varias}`;

/** Cómo va una línea del programa. Es también lo que dice su pieza. */
export type ComoVa = 'pendiente' | 'le toca' | 'a medias' | 'hecha' | 'sin accesos' | 'no termina nunca';

export const comoVaLaSentencia = (estado: Estado, lugar: number): ComoVa => {
  const suyas = ordenesDe(estado).flatMap(({ sentencia }, orden) => (sentencia === lugar ? [orden] : []));
  const hechas = suyas.filter((orden) => orden < estado.orden).length;
  if (suyas.length === 0) return 'sin accesos';
  if (hechas === suyas.length) return 'hecha';
  if (!suyas.includes(estado.orden)) return 'pendiente';
  if (estado.atascado) return 'no termina nunca';
  return hechas > 0 ? 'a medias' : 'le toca';
};

/** Qué ha sido de una sentencia que no sale por el bus tal como está escrita. */
function loQueHizoElCompilador(estado: Estado, lugar: number, escrita: Sentencia): string {
  const { registro, tipo } = escrita;
  const ordenes = ordenesDe(estado);
  const tapa = ordenes.find((orden) => orden.hace === 'escribir' && orden.tapa.includes(lugar));
  if (tapa !== undefined) {
    const linea = `línea ${tapa.sentencia + 1}`;
    return estado.programa[tapa.sentencia]?.tipo === 'escribir'
      ? ` Su escritura no llega a salir, porque la ${linea} escribe después en ${registro} y la tapa.`
      : ` Su cambio sale junto con el de la ${linea}, en una sola escritura.`;
  }
  if (ordenes.some(({ sentencia }) => sentencia === lugar)) return '';
  switch (tipo) {
    case 'leer':
      return ` El compilador no lee ${registro}. Cree saber lo que vale, por lo que el programa ha hecho antes, y le da ese valor a \`x\`.`;
    case 'tirar':
      return ' El compilador ha quitado la lectura, porque nadie usa lo que se lee.';
    case 'esperar':
      return ' El compilador ha quitado el bucle, porque cree saber que uno de esos bits ya está a 1.';
    case 'escribir':
    case 'poner-bits':
    case 'quitar-bits':
      return ` El compilador ha quitado la escritura, porque cree que ${registro} ya vale eso.`;
  }
}

function sentencia(estado: Estado, lugar: number): PiezaViva | null {
  const escrita = estado.programa[lugar];
  if (escrita === undefined) return null;
  const valor = comoVaLaSentencia(estado, lugar);
  return {
    id: `programa/sentencia-${lugar + 1}`,
    padre: 'programa',
    nombre: `Línea ${lugar + 1}`,
    valor,
    explicacion: `Dice \`${escribirSentencia(escrita)}\`.${loQueHizoElCompilador(estado, lugar, escrita)}`,
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: REGISTRO_DE[escrita.registro], explicacion: 'Es el registro que nombra.' },
    ],
  };
}

function copia(estado: Estado, registro: Registro): PiezaViva | null {
  const valor = estado.copias[registro];
  if (valor === undefined) return null;
  const coincide = valor === loQueHay(estado, registro);
  return {
    id: `procesador/${REGISTRO_DE[registro]}`,
    padre: 'procesador',
    nombre: `Copia de ${registro}`,
    valor: loQueVale(registro, valor),
    explicacion: coincide
      ? `Es lo que se leyó de ${registro}. Ahora mismo coinciden.`
      : `Es lo que se leyó de ${registro}, que ha cambiado después. Lo que se calcule con esta copia saldrá de un número viejo.`,
    partes: [],
    relaciones: [
      { tipo: 'copia', hacia: REGISTRO_DE[registro], explicacion: 'Se hizo al leer y no se renueva sola.' },
    ],
  };
}

const conBit = (valor: number, bit: number): boolean => (valor & (1 << bit)) !== 0;

function bitDe(estado: Estado, padre: string, bit: number): PiezaViva | null {
  if (padre === 'luces') {
    const encendida = conBit(estado.luces, bit);
    return {
      id: `luces/bit-${bit}`,
      padre,
      nombre: `Bit ${bit}: ${nombreDeLuz(bit)}`,
      valor: encendida ? 'encendida' : 'apagada',
      explicacion: `El bit ${bit} de LUCES vale ${encendida ? '1, y por esa pata sale corriente' : '0, y la pata no da corriente'}.`,
      partes: [],
      relaciones: [],
    };
  }
  if (padre === 'avisos') {
    const pendiente = conBit(estado.avisos, bit);
    return {
      id: `avisos/bit-${bit}`,
      padre,
      nombre: `Bit ${bit}: pata ${bit}`,
      valor: pendiente ? 'pendiente' : 'sin aviso',
      explicacion: pendiente
        ? `La pata ${bit} ha cambiado y nadie lo ha atendido. Se borra escribiendo un 1 en este bit.`
        : `La pata ${bit} no ha cambiado desde la última vez que se borró.`,
      partes: [],
      relaciones: [],
    };
  }
  if (padre !== 'estado' || bit !== 0) return null;
  return {
    id: 'estado/bit-0',
    padre,
    nombre: 'Bit 0: hay letra',
    valor: estado.hayLetra ? '1' : '0',
    explicacion: estado.hayLetra
      ? 'Ha llegado una letra y espera en DATO a que la lean.'
      : 'No hay ninguna letra esperando.',
    partes: [],
    relaciones: [{ tipo: 'describe', hacia: 'dato', explicacion: 'Dice si lo que hay en él está sin leer.' }],
  };
}

const EXPLICACIONES: Readonly<Record<Registro, string>> = {
  LUCES: 'Guarda el nivel de las ocho luces, una por bit. Se lee y se escribe entero.',
  PONER: 'Cada 1 que se escribe aquí enciende una luz, y los ceros no tocan nada. Leerlo da 0.',
  AVISOS: 'Apunta qué patas han cambiado. Un bit se borra escribiendo un 1 en él.',
  ESTADO: 'Dice si ha llegado una letra. Solo se lee.',
  DATO: 'Leerlo da la letra que está esperando y la da por recogida. Escribir en él manda una por el cable.',
};

const PARTES: Readonly<Record<Registro, readonly IdPieza[]>> = {
  LUCES: BITS.map((bit) => `luces/bit-${bit}`),
  PONER: [],
  AVISOS: BITS.map((bit) => `avisos/bit-${bit}`),
  ESTADO: ['estado/bit-0'],
  DATO: [],
};

const RELACIONES: Readonly<Record<Registro, readonly RelacionViva[]>> = {
  LUCES: [],
  PONER: [{ tipo: 'controla', hacia: 'luces', explicacion: 'Enciende las que llevan un 1.' }],
  AVISOS: [],
  ESTADO: [],
  DATO: [{ tipo: 'controla', hacia: 'estado/bit-0', explicacion: 'Al leer la letra, el bit baja solo.' }],
};

const registro = (estado: Estado, nombre: Registro): PiezaViva => ({
  id: REGISTRO_DE[nombre],
  padre: 'periferico',
  nombre,
  termino: 'registro-de-periferico',
  valor: loQueVale(nombre, loQueHay(estado, nombre)),
  explicacion: EXPLICACIONES[nombre],
  partes: PARTES[nombre],
  relaciones: RELACIONES[nombre],
});

const bitsPisados = ({ registro: donde, pisa }: Acceso): readonly RelacionViva[] =>
  bitsDe(pisa).map((bit) => ({
    tipo: 'invalida',
    hacia: `${REGISTRO_DE[donde]}/bit-${bit}`,
    explicacion: 'Lo ha cambiado sin que el programa lo pidiera.',
  }));

function acceso({ bus }: Estado, lugar: number): PiezaViva | null {
  const hecho = bus[lugar];
  if (hecho === undefined) return null;
  const lee = hecho.hace === 'leer';
  const veces = hecho.veces > 1 ? `, ${hecho.veces} veces` : '';
  return {
    id: `bus/acceso-${lugar + 1}`,
    padre: 'bus',
    nombre: `Acceso ${lugar + 1}`,
    valor: `${lee ? 'lee' : 'escribe en'} ${hecho.registro}: ${loQueVale(hecho.registro, hecho.valor)}${veces}`,
    explicacion:
      hecho.pisa === 0
        ? 'Ha salido del procesador y ha llegado al periférico.'
        : 'Ha llegado al periférico y ha cambiado algo que el programa no quería tocar.',
    partes: [],
    relaciones: [
      lee
        ? {
            tipo: 'copia',
            hacia: REGISTRO_DE[hecho.registro],
            explicacion: 'Se llevó lo que había en ese momento.',
          }
        : { tipo: 'alimenta', hacia: REGISTRO_DE[hecho.registro], explicacion: 'Le dio el número escrito.' },
      ...bitsPisados(hecho),
    ],
  };
}

const EXPLICACION_DE_FUERA: Readonly<Record<Externo['tipo'], string>> = {
  enciende: 'Entra entre dos accesos de nuestro programa, hace su lectura y su escritura seguidas y se va.',
  avisa: 'Ocurre cuando quiere, y el periférico lo apunta en AVISOS.',
  letra:
    'Llega por el cable cuando quien la manda la manda. Si nadie ha recogido la anterior, la que se pierde es esta.',
};

const LLEGA_A: Readonly<Record<Externo['tipo'], IdPieza>> = {
  enciende: 'luces',
  avisa: 'avisos',
  letra: 'dato',
};

function previsto({ porLlegar }: Estado, id: IdPieza): PiezaViva | null {
  const iguales = porLlegar.filter(({ suceso }) => `fuera/${claveDeExterno(suceso)}` === id);
  const [primero] = iguales;
  if (primero === undefined) return null;
  const { suceso } = primero;
  return {
    id,
    padre: 'fuera',
    nombre: loQuePasaFuera(suceso),
    valor: iguales.length === 1 ? 'por llegar' : `${iguales.length} por llegar`,
    explicacion: EXPLICACION_DE_FUERA[suceso.tipo],
    partes: [],
    relaciones: [{ tipo: 'alimenta', hacia: LLEGA_A[suceso.tipo], explicacion: 'Es donde se notará.' }],
  };
}

const sinRepetir = (ids: readonly IdPieza[]): readonly IdPieza[] => [...new Set(ids)];

function primerNivel(estado: Estado, id: IdPieza): PiezaViva | null {
  const comun = { id, padre: null, relaciones: [] };
  switch (id) {
    case 'programa':
      return {
        ...comun,
        nombre: 'Programa',
        valor: estado.conVolatile ? 'con volatile' : 'sin volatile',
        explicacion: estado.conVolatile
          ? 'Los registros están declarados con `volatile`, así que cada acceso escrito se hace.'
          : 'Los registros están declarados sin `volatile`, y el compilador los trata como memoria corriente.',
        partes: estado.programa.map((_, lugar) => `programa/sentencia-${lugar + 1}`),
      };
    case 'procesador': {
      const copias = REGISTROS.filter((nombre) => estado.copias[nombre] !== undefined);
      return {
        ...comun,
        nombre: 'Procesador',
        valor: cosas(copias.length, 'copia', 'copias'),
        explicacion: 'Aquí se queda lo que el programa ha leído de cada registro.',
        partes: copias.map((nombre) => `procesador/${REGISTRO_DE[nombre]}`),
      };
    }
    case 'bus':
      return {
        ...comun,
        nombre: 'Bus',
        valor: cosas(
          estado.bus.reduce((suma, { veces }) => suma + veces, 0),
          'acceso',
          'accesos',
        ),
        explicacion: 'Todo lo que el procesador le ha pedido al periférico, en orden.',
        partes: estado.bus.map((_, lugar) => `bus/acceso-${lugar + 1}`),
      };
    case 'periferico':
      return {
        ...comun,
        nombre: 'Periférico',
        termino: 'periferico',
        valor: estado.hayLetra ? `con ${elByte(estado.letra)} sin recoger` : 'sin letras por recoger',
        explicacion: 'Ocho luces, ocho patas que avisan y un puerto serie, con cinco registros de 8 bits.',
        ...(estado.letrasPerdidas > 0 && {
          cifras: [
            { nombre: 'Letras perdidas', valor: String(estado.letrasPerdidas), categoria: 'observacion' },
          ],
        }),
        partes: REGISTROS.map((nombre) => REGISTRO_DE[nombre]),
      };
    case 'fuera':
      return {
        ...comun,
        nombre: 'Fuera del programa',
        valor: cosas(estado.porLlegar.length, 'cosa por llegar', 'cosas por llegar'),
        explicacion: 'Lo que va a ocurrir sin que nuestro programa lo haga. Puede ser en cualquier momento.',
        partes: sinRepetir(estado.porLlegar.map(({ suceso }) => `fuera/${claveDeExterno(suceso)}`)),
      };
    default:
      return null;
  }
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const nombre = REGISTROS.find((registro_) => REGISTRO_DE[registro_] === id);
  if (nombre !== undefined) return registro(estado, nombre);
  const [caja = '', dentro] = id.split('/');
  if (dentro === undefined) return primerNivel(estado, id);
  if (caja === 'fuera') return previsto(estado, id);
  if (caja === 'procesador') {
    const leido = REGISTROS.find((registro_) => REGISTRO_DE[registro_] === dentro);
    return leido === undefined ? null : copia(estado, leido);
  }
  const [, clase, cifras] = /^(sentencia|acceso|bit)-(0|[1-9]\d?)$/u.exec(dentro) ?? [];
  const numero = Number(cifras);
  if (caja === 'programa' && clase === 'sentencia') return sentencia(estado, numero - 1);
  if (caja === 'bus' && clase === 'acceso') return acceso(estado, numero - 1);
  return clase === 'bit' && numero < BITS.length ? bitDe(estado, caja, numero) : null;
}

/** Todas las piezas que hay, cada una con las suyas dentro. */
export function todasLasPiezas(estado: Estado): readonly IdPieza[] {
  const conPartes = (id: IdPieza): readonly IdPieza[] => [
    id,
    ...(examinar(estado, id)?.partes ?? []).flatMap(conPartes),
  ];
  return PRIMER_NIVEL.flatMap(conPartes);
}
