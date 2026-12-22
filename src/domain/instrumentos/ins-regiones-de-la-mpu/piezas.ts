/** Lo que se puede señalar: las 256 partículas, las 64 filas de la pantalla, la pila, la MPU y el programa. */
import { enHexadecimal } from '#dominio/cortex-m/mapa.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './estado.ts';
import { cerosDe, cuantasLlenas, estropeadas, leer, palabraEn, particulaDe, TODAS } from './memoria.ts';
import {
  BYTES_DE_CAJA,
  BYTES_DE_PARTICULA,
  BYTES_DE_PUNTOS,
  casillaInicial,
  COLUMNAS,
  FILAS,
  FIN_DE_SRAM,
  principioDeLosPuntos,
  principioDeLosRegistros,
  sentidoInicial,
  sePisan,
  SRAM,
  tramosDe,
} from './programa.ts';

export const PRIMER_NIVEL: readonly IdPieza[] = ['programa', 'sram', 'mpu'];

const NUMEROS_DE_FILA: readonly number[] = Array.from({ length: FILAS }, (_, fila) => fila);
const NUMEROS_DE_COLUMNA: readonly number[] = Array.from({ length: COLUMNAS }, (_, columna) => columna);
/** La caja se señala de ocho en ocho partículas, que son 64 bytes seguidos. */
const POR_GRUPO = 8;
const GRUPOS: readonly number[] = TODAS.filter((numero) => numero % POR_GRUPO === 0);
const idDeGrupo = (primera: number): IdPieza => `particulas-${primera}`;
const idDeFila = (numero: number): IdPieza => `fila-${numero}`;

const cifra = (nombre: string, valor: string) =>
  ({ nombre, valor, categoria: 'observacion', matiz: 'en este programa' }) as const;

/** «1, 33 y 65». */
const enumerar = (numeros: readonly number[]): string =>
  numeros.length < 2 ? numeros.join('') : `${numeros.slice(0, -1).join(', ')} y ${numeros.at(-1) ?? ''}`;

/** Cuántos bytes de la pantalla se han puesto ya a cero, contando desde el principio. */
function bytesBorrados({ configuracion, fase }: Estado): number {
  switch (fase.tipo) {
    case 'llenar':
    case 'guardar':
      return 0;
    case 'borrar':
      return fase.desde - principioDeLosPuntos(configuracion.pila);
    case 'dibujar':
    case 'contar':
    case 'fin':
      return BYTES_DE_PUNTOS;
  }
}

const EN_MARCHA: Readonly<Record<Estado['fase']['tipo'], string>> = {
  llenar: 'a punto de llenar la caja',
  guardar: 'a punto de llamar a `dibujar`',
  borrar: 'poniendo la pantalla a cero',
  dibujar: 'pintando las partículas',
  contar: 'a punto de contar las quietas',
  fin: 'acabado',
};

function programa({ fase, fallo, cuenta }: Estado): PiezaViva {
  return {
    id: 'programa',
    padre: null,
    nombre: 'El programa',
    valor: fallo === null ? EN_MARCHA[fase.tipo] : `parado al tocar ${enHexadecimal(fallo.direccion)}`,
    explicacion:
      cuenta === null
        ? '`main` llena la caja, llama a `dibujar` y después cuenta las partículas con sentido 0.'
        : `Ha contado ${cuenta} con sentido 0. Al llenar la caja no había ninguna.`,
    partes: [],
    relaciones: [
      {
        tipo: 'necesita',
        hacia: 'pila',
        categoria: 'implementacion',
        explicacion: '`dibujar` guarda allí dos registros y los 6144 puntos.',
      },
    ],
  };
}

const sram = (): PiezaViva => ({
  id: 'sram',
  padre: null,
  nombre: 'SRAM',
  valor: '8192 bytes',
  explicacion: 'Toda la memoria para variables de este chip. La pila sale del mismo sitio.',
  cifras: [cifra('Empieza en', enHexadecimal(SRAM)), cifra('Acaba en', enHexadecimal(FIN_DE_SRAM - 1))],
  partes: ['caja', 'quietas', 'pila'],
  relaciones: [],
});

function caja(estado: Estado): PiezaViva {
  const tramos = tramosDe(estado.configuracion);
  const malas = estropeadas(estado).length;
  const llenas = cuantasLlenas(estado);
  return {
    id: 'caja',
    padre: 'sram',
    nombre: 'La caja',
    valor:
      llenas < TODAS.length
        ? llenas === 0
          ? 'ruido'
          : `${llenas} de 256 partículas`
        : malas === 0
          ? '256 partículas'
          : `256 partículas, ${malas === 1 ? '1 cambiada' : `${malas} cambiadas`} sin querer`,
    explicacion: 'El array de partículas. Cada una son 8 bytes: 4 para la casilla y 4 para el sentido.',
    cifras: [cifra('Empieza en', enHexadecimal(tramos.caja.desde)), cifra('Mide', `${BYTES_DE_CAJA} bytes`)],
    partes: GRUPOS.map(idDeGrupo),
    relaciones: sePisan(tramos.caja, tramos.puntos)
      ? [
          {
            tipo: 'compite',
            hacia: 'puntos',
            categoria: 'observacion',
            explicacion: `Tienen ${bytesEnComun(estado)} bytes en común. Quien escriba el último, gana.`,
          },
        ]
      : [],
  };
}

function bytesEnComun({ configuracion }: Estado): number {
  const { caja: una, puntos: otra } = tramosDe(configuracion);
  return Math.min(una.desde + una.cuantos, otra.desde + otra.cuantos) - Math.max(una.desde, otra.desde);
}

function grupo(estado: Estado, primera: number): PiezaViva {
  const { configuracion, sram } = estado;
  const suyas = TODAS.slice(primera, primera + POR_GRUPO);
  const llenas = cuantasLlenas(estado, suyas);
  const malas = estropeadas(estado, suyas);
  const [mala] = malas;
  return {
    id: idDeGrupo(primera),
    padre: 'caja',
    nombre: `Partículas ${primera} a ${primera + POR_GRUPO - 1}`,
    valor:
      mala !== undefined
        ? malas.length === 1
          ? `la ${mala} ha cambiado`
          : `han cambiado las partículas ${enumerar(malas)}`
        : llenas === POR_GRUPO
          ? 'como las puso main'
          : llenas === 0
            ? 'ruido'
            : `${llenas} de ${POR_GRUPO} llenas`,
    explicacion:
      mala === undefined
        ? 'Ocho partículas seguidas, 64 bytes.'
        : `\`main\` puso la ${mala} en la casilla ${casillaInicial(mala)} y con sentido ${sentidoInicial(mala)}. Lo que hay ahora lo ha escrito \`dibujar\` pensando que eran puntos.`,
    cifras: [
      cifra('Empieza en', enHexadecimal(configuracion.caja + primera * BYTES_DE_PARTICULA)),
      ...suyas.map((numero) => {
        const suya = particulaDe(sram, configuracion, numero);
        return cifra(
          `Partícula ${numero}`,
          suya === null ? 'ruido' : `casilla ${suya.casilla}, sentido ${suya.sentido}`,
        );
      }),
    ],
    partes: [],
    relaciones: [],
  };
}

function quietas(estado: Estado): PiezaViva {
  const valor = palabraEn(estado.sram, estado.configuracion.quietas);
  return {
    id: 'quietas',
    padre: 'sram',
    nombre: 'La variable quietas',
    valor: valor === null ? 'ruido' : String(valor),
    explicacion: 'Aquí deja `main` cuántas partículas tienen el sentido a cero. Son 4 bytes.',
    cifras: [cifra('Empieza en', enHexadecimal(estado.configuracion.quietas))],
    partes: [],
    relaciones: [],
  };
}

const haGuardadoLosRegistros = ({ fase }: Estado): boolean =>
  fase.tipo !== 'llenar' && fase.tipo !== 'guardar';

function pila(estado: Estado): PiezaViva {
  const { pila: principio } = estado.configuracion;
  const guardada = haGuardadoLosRegistros(estado);
  return {
    id: 'pila',
    padre: 'sram',
    nombre: 'La pila',
    termino: 'pila',
    valor: guardada ? `llega hasta ${enHexadecimal(principioDeLosPuntos(principio))}` : 'vacía',
    explicacion:
      'Empieza en una dirección alta y crece hacia abajo. Nadie comprueba hasta dónde llega, salvo que se lo pidas a la MPU.',
    cifras: [cifra('Empieza en', enHexadecimal(principio))],
    partes: ['registros', 'puntos'],
    relaciones: [],
  };
}

function registros(estado: Estado): PiezaViva {
  const { registros: tramo } = tramosDe(estado.configuracion);
  const guardados = haGuardadoLosRegistros(estado);
  const pisados = /[^·]/u.test(leer(estado.sram, tramo.desde, tramo.cuantos));
  return {
    id: 'registros',
    padre: 'pila',
    nombre: 'R7 y LR',
    termino: 'direccion-de-vuelta',
    valor: pisados ? 'estropeados' : guardados ? 'guardados' : 'sin guardar',
    explicacion:
      'Los dos registros que `dibujar` guarda al entrar. LR es la dirección a la que tiene que volver, dentro de `main`.',
    cifras: [cifra('Empieza en', enHexadecimal(principioDeLosRegistros(estado.configuracion.pila)))],
    partes: [],
    relaciones: [],
  };
}

function puntos(estado: Estado): PiezaViva {
  const { puntos: tramo } = tramosDe(estado.configuracion);
  const borrados = bytesBorrados(estado);
  return {
    id: 'puntos',
    padre: 'pila',
    nombre: 'La pantalla',
    valor:
      borrados === BYTES_DE_PUNTOS
        ? 'a cero antes de pintar'
        : `${borrados} de ${BYTES_DE_PUNTOS} bytes a cero`,
    explicacion:
      'El array `puntos` de `dibujar`, que es local, de 64 filas y 96 columnas y está en la pila. Se borra y se pinta de la dirección más baja a la más alta.',
    cifras: [cifra('Empieza en', enHexadecimal(tramo.desde)), cifra('Mide', `${BYTES_DE_PUNTOS} bytes`)],
    partes: NUMEROS_DE_FILA.map(idDeFila),
    relaciones: [],
  };
}

/** Las columnas de una fila que no valen cero. */
function columnasEncendidas({ sram }: Estado, desde: number): readonly number[] {
  const bytes = leer(sram, desde, COLUMNAS);
  if (bytes === cerosDe(COLUMNAS)) return [];
  return NUMEROS_DE_COLUMNA.filter((columna) => {
    const byte = bytes.slice(2 * columna, 2 * columna + 2);
    return byte !== '00' && byte !== '··';
  });
}

function valorDeFila(estado: Estado, numero: number): string {
  const desde = principioDeLosPuntos(estado.configuracion.pila) + numero * COLUMNAS;
  const limpios = Math.min(Math.max(bytesBorrados(estado) - numero * COLUMNAS, 0), COLUMNAS);
  if (limpios === 0) return 'sin borrar';
  // Todo lo que puede cortar el borrado empieza en un múltiplo de 4, así que nunca es un byte solo.
  if (limpios < COLUMNAS) return `a cero los ${limpios} primeros bytes`;
  const encendidas = columnasEncendidas(estado, desde);
  if (encendidas.length === 0) return 'a cero';
  return encendidas.length === 1
    ? `un punto en la columna ${enumerar(encendidas)}`
    : `puntos en las columnas ${enumerar(encendidas)}`;
}

function fila(estado: Estado, numero: number): PiezaViva {
  const desde = principioDeLosPuntos(estado.configuracion.pila) + numero * COLUMNAS;
  return {
    id: idDeFila(numero),
    padre: 'puntos',
    nombre: `Fila ${numero}`,
    valor: valorDeFila(estado, numero),
    explicacion:
      desde < SRAM
        ? 'Una fila de la pantalla, 96 bytes. Empieza por debajo de la SRAM, donde no hay memoria.'
        : 'Una fila de la pantalla, 96 bytes seguidos.',
    cifras: [cifra('Empieza en', enHexadecimal(desde))],
    partes: [],
    relaciones: [],
  };
}

function mpu({ configuracion: { guardia } }: Estado): PiezaViva {
  return {
    id: 'mpu',
    padre: null,
    nombre: 'La MPU',
    ingles: 'memory protection unit',
    termino: 'mpu',
    valor: guardia === null ? 'apagada' : 'encendida, con una región',
    explicacion:
      guardia === null
        ? 'Sin ella, el procesador deja escribir en toda la SRAM.'
        : 'Mira cada acceso antes de que salga. Donde no hay región se aplica el mapa de fondo, que lo permite todo en la SRAM.',
    partes: guardia === null ? [] : ['region-0'],
    relaciones: [
      {
        tipo: 'controla',
        hacia: 'programa',
        categoria: 'implementacion',
        explicacion: 'Si un acceso no está permitido, lo para y provoca un fallo.',
      },
    ],
  };
}

function region({ configuracion: { guardia } }: Estado): PiezaViva | null {
  if (guardia === null) return null;
  const { base, tamano } = guardia;
  return {
    id: 'region-0',
    padre: 'mpu',
    nombre: 'Región 0',
    valor: `de ${enHexadecimal(base)} a ${enHexadecimal(base + tamano - 1)}, ${
      guardia.permiso === 'nada' ? 'sin permisos' : 'con permisos'
    }`,
    explicacion: 'Un hueco que nadie puede tocar. No guarda nada y solo sirve para que salte el fallo.',
    cifras: [cifra('Mide', `${tamano} bytes`)],
    partes: [],
    relaciones: [],
  };
}

function numerada(estado: Estado, id: IdPieza): PiezaViva | null {
  const primera = GRUPOS.find((cual) => idDeGrupo(cual) === id);
  if (primera !== undefined) return grupo(estado, primera);
  const numero = NUMEROS_DE_FILA.find((cual) => idDeFila(cual) === id);
  return numero === undefined ? null : fila(estado, numero);
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'programa':
      return programa(estado);
    case 'sram':
      return sram();
    case 'caja':
      return caja(estado);
    case 'quietas':
      return quietas(estado);
    case 'pila':
      return pila(estado);
    case 'registros':
      return registros(estado);
    case 'puntos':
      return puntos(estado);
    case 'mpu':
      return mpu(estado);
    case 'region-0':
      return region(estado);
    default:
      return numerada(estado, id);
  }
}

const SUELTAS: readonly IdPieza[] = [
  ...PRIMER_NIVEL,
  'region-0',
  'caja',
  'quietas',
  'pila',
  'registros',
  'puntos',
];

/**
 * Las piezas que no están igual en los dos estados. Las partículas y las filas son casi todas las piezas, y en cada
 * paso casi ninguna cambia, así que primero se comparan los bytes de los que salen.
 */
export function cambiadas(antes: Estado, despues: Estado): readonly IdPieza[] {
  if (antes === despues) return [];
  const cambia = (id: IdPieza): boolean => haCambiado(examinar(antes, id), examinar(despues, id));
  const conLosMismosBytes = (una: number, otra: number, cuantos: number): boolean =>
    una === otra && leer(antes.sram, una, cuantos) === leer(despues.sram, otra, cuantos);

  const { configuracion: vieja } = antes;
  const { configuracion: nueva } = despues;
  const grupos = GRUPOS.filter((primera) => {
    const sitio = primera * BYTES_DE_PARTICULA;
    return !conLosMismosBytes(vieja.caja + sitio, nueva.caja + sitio, POR_GRUPO * BYTES_DE_PARTICULA);
  });
  const borrados = [bytesBorrados(antes), bytesBorrados(despues)];
  const filas = NUMEROS_DE_FILA.filter((numero) => {
    const sitio = numero * COLUMNAS;
    const [unos, otros] = borrados.map((bytes) => Math.min(Math.max(bytes - sitio, 0), COLUMNAS));
    const una = principioDeLosPuntos(vieja.pila) + sitio;
    return unos !== otros || !conLosMismosBytes(una, principioDeLosPuntos(nueva.pila) + sitio, COLUMNAS);
  });
  return [...SUELTAS, ...grupos.map(idDeGrupo), ...filas.map(idDeFila)].filter(cambia);
}
