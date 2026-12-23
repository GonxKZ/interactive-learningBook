/** Las piezas de la mesa `enteros`: qué es cada cosa que se ve, cuánto vale y con qué se relaciona. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  binarioAgrupado,
  bitDe,
  cabe,
  decimal,
  hexadecimal,
  leerConSigno,
  maximo,
  minimo,
  patronDe,
  potenciaDeDos,
} from '../comun/bits.ts';
import { copiaDesplazada, giroDe, type Cuenta } from './cuenta.ts';
import { BANDERAS, explicarBandera } from './banderas.ts';
import type { EstadoDeEnteros, Operando } from './estado.ts';
import { tipoC } from './lenguaje.ts';
import {
  acarreoSinDefinir,
  menorConSigno,
  menorSinSigno,
  type Bandera,
  type NombreDeBandera,
} from './maquina.ts';
import {
  banderasEnFila,
  dosLecturas,
  esUnaria,
  instruccionDe,
  NOMBRES,
  recorteDeLaCuenta,
} from './textos.ts';

type Resto = Partial<
  Pick<PiezaViva, 'partes' | 'relaciones' | 'cifras' | 'termino' | 'ingles' | 'categoria'>
>;

function pieza(
  id: IdPieza,
  padre: IdPieza | null,
  nombre: string,
  valor: string,
  explicacion: string,
  resto: Resto = {},
): PiezaViva {
  return { id, padre, nombre, valor, explicacion, partes: [], relaciones: [], ...resto };
}

const relacion = (tipo: RelacionViva['tipo'], hacia: IdPieza, explicacion: string): RelacionViva => ({
  tipo,
  hacia,
  explicacion,
});

export function raices({ operacion }: EstadoDeEnteros): readonly IdPieza[] {
  return [
    'operando-a',
    ...(esUnaria(operacion) ? [] : ['operando-b']),
    'cuenta',
    'resultado',
    ...(tieneOtraMitad(operacion) ? ['otra-mitad'] : []),
    'rueda',
    'banderas',
    'lenguaje',
  ];
}

const tieneOtraMitad = (operacion: EstadoDeEnteros['operacion']): boolean =>
  operacion === 'mul' || operacion === 'imul' || operacion === 'div' || operacion === 'idiv';

/* Los registros y sus bits ----------------------------------------------------------------------- */

/** Un patrón del que solo se conocen algunos bits. Los demás salen como «·». */
interface Fila {
  readonly id: IdPieza;
  /** De qué registro es, con su preposición: «de A», «del resultado». */
  readonly de: string;
  readonly patron: bigint;
  readonly anchura: number;
  readonly seConoce: (posicion: number) => boolean;
}

const siempre = (): boolean => true;
const nunca = (): boolean => false;

function escribirFila({ patron, anchura, seConoce }: Fila): string {
  const posiciones = Array.from({ length: anchura }, (_, indice) => anchura - 1 - indice);
  if (posiciones.every(seConoce))
    return `${hexadecimal(patron, anchura)} = ${binarioAgrupado(patron, anchura)}`;
  return posiciones
    .map((posicion) => {
      const signo = seConoce(posicion) ? String(bitDe(patron, posicion)) : '·';
      return posicion % 4 === 0 && posicion > 0 ? `${signo} ` : signo;
    })
    .join('');
}

const partesDe = ({ id, anchura }: Fila): readonly IdPieza[] =>
  Array.from({ length: anchura }, (_, posicion) => `${id}/bit-${posicion}`);

function examinarBit(fila: Fila, id: IdPieza): PiezaViva | null {
  const posicion = Number(/^\/bit-(0|[1-9]\d?)$/u.exec(id.slice(fila.id.length))?.[1] ?? 'x');
  if (!(posicion < fila.anchura)) return null;
  const peso = decimal(1n << BigInt(posicion));
  const pesa =
    posicion === fila.anchura - 1
      ? `Es el más alto. Sin signo pesa ${peso}; con signo, −${peso}.`
      : `Pesa ${peso}, con signo o sin él.`;
  const conocido = fila.seConoce(posicion);
  return pieza(
    id,
    fila.id,
    `Bit ${posicion} ${fila.de}`,
    conocido ? String(bitDe(fila.patron, posicion)) : 'sin calcular',
    conocido ? pesa : `${pesa} La cuenta no ha llegado todavía hasta aquí.`,
  );
}

const filaDelOperando = ({ a, b, anchura }: EstadoDeEnteros, cual: Operando): Fila => ({
  id: `operando-${cual}`,
  de: `de ${cual.toUpperCase()}`,
  patron: cual === 'a' ? a : b,
  anchura,
  seConoce: siempre,
});

/** El patrón que lleva hecho la cuenta y qué bits suyos son ya definitivos. */
function filaDelResultado({ cuenta, final, anchura, anchuraResultado }: EstadoDeEnteros): Fila {
  const fila = (patron: bigint, seConoce: Fila['seConoce'], ancho: number = anchura): Fila => ({
    id: 'resultado',
    de: 'del resultado',
    patron,
    anchura: ancho,
    seConoce,
  });
  if (final !== null)
    return fila(final.resultado ?? 0n, final.resultado === null ? nunca : siempre, anchuraResultado);
  switch (cuenta.clase) {
    case 'sumar':
      return fila(cuenta.suma, cuenta.guarda ? (posicion) => posicion < cuenta.columna : nunca);
    case 'multiplicar':
      return fila(patronDe(cuenta.producto, anchura), (posicion) => posicion < cuenta.columna);
    case 'dividir': {
      const pendientes = anchura - cuenta.columna;
      const firme = !cuenta.cocienteNegativo && cuenta.sinSignos;
      return fila(
        cuenta.cociente << BigInt(pendientes),
        firme ? (posicion) => posicion >= pendientes : nunca,
      );
    }
    case 'desplazar':
    case 'directa':
      return fila(0n, nunca, anchuraResultado);
  }
}

function filaDeLaOtraMitad({ final, anchura, operacion }: EstadoDeEnteros): Fila {
  return {
    id: 'otra-mitad',
    de: operacion === 'mul' || operacion === 'imul' ? 'de la mitad alta' : 'del resto',
    patron: final?.otraMitad ?? 0n,
    anchura,
    seConoce: final === null || final.otraMitad === null ? nunca : siempre,
  };
}

function examinarOperando(estado: EstadoDeEnteros, cual: Operando): PiezaViva {
  const fila = filaDelOperando(estado, cual);
  const { anchura, signoA, signoB } = estado;
  const tipo = tipoC(anchura, cual === 'a' ? signoA : signoB).nombre;
  return pieza(
    fila.id,
    null,
    `Operando ${cual.toUpperCase()}`,
    escribirFila(fila),
    `Un registro de ${anchura} bits. Vale ${dosLecturas(fila.patron, anchura)}. En C es un \`${tipo}\`.`,
    {
      partes: partesDe(fila),
      cifras: lecturas(fila.patron, anchura),
      relaciones: [
        relacion('alimenta', 'cuenta', 'La cuenta solo recibe los bits, sin saber si llevan signo.'),
        relacion(
          'describe',
          'lenguaje',
          'El tipo que tiene en C decide qué conversiones se hacen antes de operar.',
        ),
      ],
    },
  );
}

const lecturas = (patron: bigint, anchura: number): NonNullable<PiezaViva['cifras']> => [
  { nombre: 'Sin signo', valor: decimal(patron), categoria: 'norma' },
  { nombre: 'En complemento a dos', valor: decimal(leerConSigno(patron, anchura)), categoria: 'norma' },
];

function examinarResultado(estado: EstadoDeEnteros): PiezaViva {
  const fila = filaDelResultado(estado);
  const { final, operacion } = estado;
  const resto = {
    partes: partesDe(fila),
    relaciones: [
      relacion('apunta', 'rueda/aguja', 'Estos bits dicen en qué marca de la rueda está la aguja.'),
    ],
  } as const;
  if (final === null) {
    const explicacion =
      operacion === 'cmp'
        ? 'CMP no va a guardar aquí nada: solo quiere las banderas.'
        : 'Aquí van apareciendo los bits del resultado. Un punto es un bit que todavía no se sabe.';
    return pieza(fila.id, null, 'Resultado', escribirFila(fila), explicacion, resto);
  }
  if (final.excepcion) {
    return pieza(
      fila.id,
      null,
      'Resultado',
      'ninguno',
      'La división ha fallado y el registro no se ha escrito.',
      resto,
    );
  }
  if (final.resultado === null) {
    return pieza(fila.id, null, 'Resultado', 'ninguno', 'CMP ha restado y ha tirado la diferencia.', resto);
  }
  const que =
    operacion === 'mul' || operacion === 'imul'
      ? 'La mitad baja del producto. '
      : operacion === 'div' || operacion === 'idiv'
        ? 'El cociente. '
        : '';
  return pieza(
    fila.id,
    null,
    'Resultado',
    escribirFila(fila),
    `${que}Estos bits valen ${dosLecturas(final.resultado, fila.anchura)}.`,
    { ...resto, cifras: lecturas(final.resultado, fila.anchura) },
  );
}

function examinarOtraMitad(estado: EstadoDeEnteros): PiezaViva | null {
  const { operacion, final, anchura } = estado;
  if (!tieneOtraMitad(operacion)) return null;
  const fila = filaDeLaOtraMitad(estado);
  const patron = final?.otraMitad ?? null;
  const producto = operacion === 'mul' || operacion === 'imul';
  const que = producto
    ? 'Un producto puede necesitar el doble de bits que sus factores. Los que no caben en el resultado van a este otro registro.'
    : 'Lo que sobra de la división. El procesador lo calcula a la vez que el cociente y lo deja en otro registro.';
  return pieza(
    fila.id,
    null,
    producto ? 'Mitad alta del producto' : 'Resto',
    patron === null ? (final === null ? 'sin calcular' : 'ninguno') : escribirFila(fila),
    patron === null ? que : `${que} Vale ${dosLecturas(patron, anchura)}.`,
    { partes: partesDe(fila) },
  );
}

/* La cuenta por dentro --------------------------------------------------------------------------- */

const PARTES_DE_LA_CUENTA: Readonly<Record<Cuenta['clase'], readonly IdPieza[]>> = {
  sumar: ['cuenta/acarreo', 'cuenta/segundo-sumando'],
  multiplicar: ['cuenta/copia', 'cuenta/producto'],
  dividir: ['cuenta/resto', 'cuenta/divisor', 'cuenta/cociente'],
  desplazar: ['cuenta/patron', 'cuenta/bit-que-sale'],
  directa: [],
};

function porDondeVa({ cuenta, final, anchura }: EstadoDeEnteros): string {
  if (final !== null) return final.excepcion ? 'interrumpida' : 'terminada';
  switch (cuenta.clase) {
    case 'sumar':
      return cuenta.resta && !cuenta.invertido ? 'sin empezar' : `columna ${cuenta.columna} de ${anchura}`;
    case 'multiplicar':
      return `columna ${cuenta.columna} de ${anchura}`;
    case 'dividir':
      if (!cuenta.sinSignos) return 'con los signos puestos';
      return cuenta.columna === anchura
        ? 'a falta de los signos'
        : `bit ${anchura - 1 - cuenta.columna} de A`;
    case 'desplazar':
      return `${cuenta.hechas} de ${cuenta.total} posiciones`;
    case 'directa':
      return 'sin empezar';
  }
}

const COMO_SE_HACE: Readonly<Record<Cuenta['clase'], string>> = {
  sumar:
    'Se suma como en un papel, columna a columna y de derecha a izquierda. Lo que pasa de 1 se lleva a la siguiente.',
  multiplicar:
    'Por cada bit de B que vale 1 se suma una copia de A, desplazada tantas posiciones como ese bit. El procesador suma todas las copias a la vez.',
  dividir:
    'Es la división larga del colegio en base dos. Se baja un bit del dividendo, se mira si cabe el divisor y se apunta un 1 o un 0 en el cociente.',
  desplazar: 'Todos los bits se mueven a la vez y uno se sale por el extremo.',
  directa: 'Cada bit del resultado se decide sin mirar los de al lado, así que salen todos a la vez.',
};

function examinarCuenta(estado: EstadoDeEnteros): PiezaViva {
  const { cuenta, operacion, anchura } = estado;
  const recorte =
    cuenta.clase === 'desplazar' ? recorteDeLaCuenta(cuenta.pedidas, cuenta.total, anchura) : null;
  return pieza(
    'cuenta',
    null,
    NOMBRES[operacion].verbo,
    `${instruccionDe(operacion)}: ${porDondeVa(estado)}`,
    recorte === null ? COMO_SE_HACE[cuenta.clase] : `${COMO_SE_HACE[cuenta.clase]} ${recorte}`,
    {
      partes: PARTES_DE_LA_CUENTA[cuenta.clase],
      relaciones: [
        relacion('alimenta', 'resultado', 'Escribe los bits que van saliendo.'),
        relacion('controla', 'banderas', 'Al acabar, algunas instrucciones cambian las banderas.'),
      ],
    },
  );
}

const enCuenta = (nombre: string): IdPieza => `cuenta/${nombre}`;

function examinarParteDeLaCuenta(estado: EstadoDeEnteros, id: IdPieza): PiezaViva | null {
  const { cuenta, anchura, operacion } = estado;
  if (!PARTES_DE_LA_CUENTA[cuenta.clase].includes(id)) return null;
  const parte = (nombre: string, valor: string, explicacion: string, resto: Resto = {}): PiezaViva =>
    pieza(id, 'cuenta', nombre, valor, explicacion, resto);
  switch (cuenta.clase) {
    case 'sumar': {
      if (id === enCuenta('acarreo')) {
        const donde =
          cuenta.columna === anchura
            ? 'Es el que ha salido por la izquierda de la última columna.'
            : cuenta.columna > 0
              ? `Es lo que se lleva a la columna ${cuenta.columna}.`
              : cuenta.invertido
                ? 'Entra en la columna 0 para completar la resta.'
                : 'Al empezar no hay ninguno.';
        return parte('Acarreo', String(cuenta.acarreo), donde, {
          termino: 'acarreo',
          relaciones: [
            relacion(
              'controla',
              'banderas/cf',
              cuenta.resta
                ? 'Al restar, CF es el contrario del último acarreo: avisa de que ha habido que pedir prestado.'
                : 'CF es el acarreo que sale de la última columna.',
            ),
          ],
        });
      }
      const letra = operacion === 'neg' ? 'A' : 'B';
      return parte(
        'Segundo sumando',
        binarioAgrupado(cuenta.y, anchura),
        cuenta.resta && cuenta.invertido
          ? `Son los bits de ${letra} invertidos. Sumarlos, más el 1 del acarreo inicial, es lo mismo que restar ${letra}.`
          : `Son los bits de ${letra}, tal cual.`,
      );
    }
    case 'multiplicar': {
      const { columna, conSigno, a, b, producto } = cuenta;
      if (id === enCuenta('producto')) {
        return parte(
          'Producto',
          hexadecimal(producto, 2 * anchura),
          `La suma de las copias que ya han entrado, con ${2 * anchura} bits para que quepa entera.`,
        );
      }
      const quedan = columna < anchura && bitDe(b, columna) === 1;
      return parte(
        'Copia que entra ahora',
        quedan ? hexadecimal(copiaDesplazada(a, columna, conSigno, anchura), 2 * anchura) : 'ninguna',
        quedan
          ? `Es A desplazada ${columna} hacia la izquierda, o sea, A por ${decimal(1n << BigInt(columna))}.`
          : columna === anchura
            ? 'Ya han entrado todas.'
            : `El bit ${columna} de B es 0 y su copia no cuenta.`,
      );
    }
    case 'dividir': {
      if (id === enCuenta('resto')) {
        return parte(
          'Lo que sobra',
          decimal(cuenta.resto),
          'Siempre es menor que el divisor. Si no lo fuera, el divisor cabría otra vez.',
        );
      }
      if (id === enCuenta('divisor')) {
        return parte(
          'Divisor',
          decimal(cuenta.divisor),
          cuenta.sinSignos
            ? 'Se prueba en cada paso, sin su signo.'
            : 'Todavía tiene los bits de B, con su signo.',
        );
      }
      return parte(
        'Cociente',
        decimal(cuenta.cociente),
        'Gana un bit en cada paso, empezando por el más alto.',
      );
    }
    case 'desplazar': {
      if (id === enCuenta('patron')) {
        return parte(
          'Bits en movimiento',
          binarioAgrupado(cuenta.patron, anchura),
          'Los bits de A según van moviéndose.',
        );
      }
      const salido = cuenta.salido === null ? 'ninguno' : String(cuenta.salido);
      return acarreoSinDefinir(operacion, anchura, cuenta.pedidas)
        ? parte(
            'Último bit que ha salido',
            salido,
            'Al sacar tantos bits como tiene el registro, o más, el manual de Intel no dice qué queda en la bandera de acarreo.',
          )
        : parte(
            'Último bit que ha salido',
            salido,
            'El bit que se sale por el extremo va a parar a la bandera de acarreo.',
            { relaciones: [relacion('alimenta', 'banderas/cf', 'CF se queda con el último que sale.')] },
          );
    }
    case 'directa':
      return null;
  }
}

/* La rueda --------------------------------------------------------------------------------------- */

interface Rueda {
  readonly anchura: number;
  /** La marca en la que está la aguja, entre 0 y 2ⁿ − 1. */
  readonly marca: bigint;
  /** Cuántas veces se ha cruzado cada costura; `null` si esta operación no se cuenta girando. */
  readonly vueltas: bigint | null;
  readonly cruzadaConSigno: boolean | null;
}

/** Dónde está la aguja. Es lo que gira al sumar, y a lo que se mira para saber si algo ha dado la vuelta. */
export function ruedaDe({ cuenta, final, anchura, anchuraResultado, a }: EstadoDeEnteros): Rueda {
  const quieta = (marca: bigint, ancho: number = anchura): Rueda => ({
    anchura: ancho,
    marca,
    vueltas: null,
    cruzadaConSigno: null,
  });
  switch (cuenta.clase) {
    case 'sumar': {
      const giro = giroDe(cuenta, anchura);
      if (giro === null) return quieta(a);
      return {
        anchura,
        marca: patronDe(giro.sinSigno, anchura),
        vueltas: giro.sinSigno >> BigInt(anchura),
        cruzadaConSigno: !cabe(giro.conSigno, anchura, 'con-signo'),
      };
    }
    case 'multiplicar': {
      const { producto, conSigno } = cuenta;
      const exacto = conSigno ? leerConSigno(producto, 2 * anchura) : producto;
      return {
        anchura,
        marca: patronDe(producto, anchura),
        vueltas: exacto >> BigInt(anchura),
        cruzadaConSigno: conSigno ? !cabe(exacto, anchura, 'con-signo') : null,
      };
    }
    case 'dividir':
      return quieta(final?.resultado ?? patronDe(cuenta.cociente, anchura));
    case 'desplazar':
      return quieta(cuenta.patron);
    case 'directa':
      return final === null ? quieta(a) : quieta(final.resultado ?? a, anchuraResultado);
  }
}

const vecesCruzada = (vueltas: bigint): string =>
  vueltas === 0n
    ? 'sin cruzar'
    : vueltas === 1n || vueltas === -1n
      ? 'cruzada'
      : `cruzada ${decimal(vueltas < 0n ? -vueltas : vueltas)} veces`;

/** Cuánto ha girado la aguja al multiplicar, y qué tiene que ver con la mitad alta. */
function vueltasDelProducto(exacto: bigint, anchura: number): string {
  const vueltas = (cuantas: bigint): string =>
    cuantas === 1n ? 'una vuelta completa' : `${decimal(cuantas)} vueltas completas`;
  if (exacto >= 0n) {
    return ` Lleva ${vueltas(exacto >> BigInt(anchura))}, y ese número es la mitad alta del producto.`;
  }
  const completas = -exacto >> BigInt(anchura);
  const marcas = patronDe(-exacto, anchura);
  const lasMarcas = marcas === 1n ? '1 marca' : `${decimal(marcas)} marcas`;
  const cuanto =
    marcas === 0n
      ? vueltas(completas)
      : completas === 0n
        ? lasMarcas
        : `${vueltas(completas)} y ${lasMarcas}`;
  const alta = `la mitad alta del producto es ${decimal(exacto >> BigInt(anchura))}`;
  return marcas === 0n
    ? ` Ha retrocedido ${cuanto} desde el 0, y ${alta}.`
    : ` Ha retrocedido ${cuanto} desde el 0, y ${alta}: la vuelta que está a medias cuenta como entera.`;
}

/** Qué banderas decide cada costura. Al sumar y al restar, una cada una. Al multiplicar, una sola las dos. */
function loQueDecide({ operacion, cuenta }: EstadoDeEnteros, costura: 'cf' | 'of'): readonly RelacionViva[] {
  if (cuenta.clase === 'sumar') {
    return costura === 'cf'
      ? [relacion('controla', 'banderas/cf', 'Lo que pasa en esta costura decide la bandera de acarreo.')]
      : [
          relacion(
            'controla',
            'banderas/of',
            'Si la cuenta acaba al otro lado, se enciende la de desbordamiento.',
          ),
        ];
  }
  if (operacion !== (costura === 'cf' ? 'mul' : 'imul')) return [];
  const porque =
    'Si al acabar la cuenta esta costura está cruzada, el producto no cabe en la mitad baja y se encienden las dos.';
  return [relacion('controla', 'banderas/cf', porque), relacion('controla', 'banderas/of', porque)];
}

function examinarRueda(estado: EstadoDeEnteros, id: IdPieza): PiezaViva | null {
  const { anchura, marca, vueltas, cruzadaConSigno } = ruedaDe(estado);
  const marcas = potenciaDeDos(anchura);
  const { cuenta } = estado;
  switch (id) {
    case 'rueda':
      return pieza(
        id,
        null,
        'La rueda de los números',
        `${marcas} marcas`,
        `Con ${anchura} bits hay ${marcas} patrones. Puestos en círculo, sumar es girar hacia un lado. Restar es girar hacia el otro, o seguir hacia el mismo hasta dar casi la vuelta. Cada marca tiene dos números, uno sin signo y otro con signo.`,
        {
          partes: ['rueda/aguja', 'rueda/costura-sin-signo', 'rueda/costura-con-signo'],
          termino: 'complemento-a-dos',
        },
      );
    case 'rueda/aguja': {
      const gira =
        cuenta.clase === 'sumar'
          ? ' Cada bit encendido del segundo sumando la mueve una potencia de dos.'
          : cuenta.clase === 'multiplicar'
            ? vueltasDelProducto(((vueltas ?? 0n) << BigInt(anchura)) + marca, anchura)
            : '';
      return pieza(
        id,
        'rueda',
        'Aguja',
        hexadecimal(marca, anchura),
        `Señala la marca ${dosLecturas(marca, anchura)}.${gira}`,
        { cifras: lecturas(marca, anchura) },
      );
    }
    case 'rueda/costura-sin-signo': {
      const alRestar =
        cuenta.clase === 'sumar' && cuenta.resta
          ? ' Al restar así, girando hacia delante, cruzarla quiere decir que no ha hecho falta pedir prestado.'
          : '';
      return pieza(
        id,
        'rueda',
        'Costura sin signo',
        vueltas === null ? 'no cuenta aquí' : vecesCruzada(vueltas),
        `Sin signo, después de ${decimal(maximo(anchura, 'sin-signo'))} viene 0. Aquí se rompe el orden de los números sin signo.${alRestar}`,
        { relaciones: loQueDecide(estado, 'cf') },
      );
    }
    case 'rueda/costura-con-signo':
      return pieza(
        id,
        'rueda',
        'Costura con signo',
        cruzadaConSigno === null ? 'no cuenta aquí' : cruzadaConSigno ? 'cruzada' : 'sin cruzar',
        `En complemento a dos, después de ${decimal(maximo(anchura, 'con-signo'))} viene ${decimal(minimo(anchura, 'con-signo'))}. Está en el lado contrario de la rueda que la otra.`,
        { relaciones: loQueDecide(estado, 'of') },
      );
    default:
      return null;
  }
}

/* Las banderas y el lenguaje --------------------------------------------------------------------- */

const escribirBandera = (bandera: Bandera): string =>
  bandera === 'indefinida' ? 'sin definir' : String(bandera);

const NOMBRES_DE_BANDERA: readonly NombreDeBandera[] = ['cf', 'of', 'sf', 'zf'];

function examinarBanderas(estado: EstadoDeEnteros, id: IdPieza): PiezaViva | null {
  if (id === 'banderas') {
    const { banderas, operacion, final } = estado;
    const comparacion =
      operacion === 'cmp' && final !== null
        ? ` Con ellas, un salto sabe si A es menor que B: con signo, ${escribirRespuesta(menorConSigno(banderas))}; sin signo, ${escribirRespuesta(menorSinSigno(banderas))}.`
        : '';
    return pieza(
      id,
      null,
      'Banderas',
      banderasEnFila(banderas),
      `Cuatro bits del registro RFLAGS con los que el procesador cuenta cómo ha ido la última cuenta.${comparacion}`,
      { ingles: 'flags', partes: NOMBRES_DE_BANDERA.map((cual) => `banderas/${cual}`) },
    );
  }
  const cual = NOMBRES_DE_BANDERA.find((nombre) => id === `banderas/${nombre}`);
  if (cual === undefined) return null;
  return pieza(
    id,
    'banderas',
    BANDERAS[cual].nombre,
    escribirBandera(estado.banderas[cual]),
    explicarBandera(estado, cual),
    {
      ingles: BANDERAS[cual].ingles,
      ...(cual === 'cf'
        ? { termino: 'acarreo' }
        : cual === 'of'
          ? { termino: 'desbordamiento-aritmetico' }
          : {}),
    },
  );
}

const escribirRespuesta = (bandera: Bandera): string =>
  bandera === 'indefinida' ? 'no se sabe' : bandera === 1 ? 'sí' : 'no';

function examinarLenguaje({ veredicto, final }: EstadoDeEnteros): PiezaViva {
  const { expresion, tipo, valor, explicacion } = veredicto;
  if (final === null) {
    return pieza(
      'lenguaje',
      null,
      'Lo que dice C',
      'por ver',
      `La cuenta es \`${expresion}\`. Al terminar, aquí dirá si un programa de C puede contar con el resultado.`,
      { categoria: 'norma' },
    );
  }
  const vale = valor === null ? '' : `: vale ${decimal(valor)}`;
  const deTipo = tipo === null ? '' : ` y es un ${tipo}`;
  const textos: Readonly<Record<typeof veredicto.veredicto, string>> = {
    definida: `Definida${vale}${deTipo}`,
    implementacion: `La decide el compilador${vale} en GCC${deTipo}`,
    indefinida: 'Comportamiento indefinido',
    'sin-operador': 'C no tiene este operador',
  };
  return pieza(
    'lenguaje',
    null,
    'Lo que dice C',
    textos[veredicto.veredicto],
    `\`${expresion}\`. ${explicacion}`,
    {
      categoria: veredicto.veredicto === 'implementacion' ? 'implementacion' : 'norma',
      relaciones: [
        relacion(
          'describe',
          'resultado',
          'El procesador siempre deja unos bits. El lenguaje dice si un programa puede contar con ellos.',
        ),
      ],
    },
  );
}

/* ------------------------------------------------------------------------------------------------ */

export function examinar(estado: EstadoDeEnteros, id: IdPieza): PiezaViva | null {
  const raiz = id.replace(/\/.*$/u, '');
  const parte = raiz === id ? undefined : id;
  const unaria = esUnaria(estado.operacion);
  switch (raiz) {
    case 'operando-a':
      return parte === undefined
        ? examinarOperando(estado, 'a')
        : examinarBit(filaDelOperando(estado, 'a'), id);
    case 'operando-b':
      if (unaria) return null;
      return parte === undefined
        ? examinarOperando(estado, 'b')
        : examinarBit(filaDelOperando(estado, 'b'), id);
    case 'cuenta':
      return parte === undefined ? examinarCuenta(estado) : examinarParteDeLaCuenta(estado, id);
    case 'resultado':
      return parte === undefined ? examinarResultado(estado) : examinarBit(filaDelResultado(estado), id);
    case 'otra-mitad':
      if (parte === undefined) return examinarOtraMitad(estado);
      return tieneOtraMitad(estado.operacion) ? examinarBit(filaDeLaOtraMitad(estado), id) : null;
    case 'rueda':
      return examinarRueda(estado, id);
    case 'banderas':
      return examinarBanderas(estado, id);
    case 'lenguaje':
      return parte === undefined ? examinarLenguaje(estado) : null;
    default:
      return null;
  }
}
