/** Todo lo que se puede señalar en el mapa: el acceso, las siete regiones, lo que hay dentro y cada bit. */
import {
  aliasDelBit,
  bitDelAlias,
  enHexadecimal,
  MAPA,
  ocupanteDe,
  regionDe,
  STM32F429,
} from '#dominio/cortex-m/mapa.ts';
import type { Ocupante, RegionDelMapa } from '#dominio/cortex-m/mapa.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado, Palabra, Resultado } from './estado.ts';
import { BITS, cuantosBits, leer, TODOS } from './palabras.ts';
import { conArticulo, describirPedido, idDeBit, idDePalabra } from './textos.ts';

export const PRIMER_NIVEL: readonly IdPieza[] = ['acceso', ...MAPA.map(({ id }) => id)];

const QUE_ES: Readonly<Record<string, string>> = {
  codigo:
    'Aquí va el programa. El procesador tiene un camino solo para esta región, y así puede leer una instrucción mientras lee o escribe un dato en otra.',
  sram: 'Aquí van las variables y la pila. También se puede ejecutar código desde aquí, pero entonces las instrucciones y los datos se estorban.',
  perifericos:
    'Aquí se manejan los circuitos del chip. El procesador respeta el orden de los accesos y no deja ejecutar instrucciones.',
  'ram-externa': 'Para una memoria que se conecte por fuera del chip. Este modelo no tiene ninguna.',
  'dispositivos-externos': 'Para circuitos que se conecten por fuera del chip. Este modelo no tiene ninguno.',
  'bus-privado':
    'Los circuitos que el procesador lleva dentro. Están en las mismas direcciones en todos los Cortex-M4.',
  fabricante: 'El trozo que Arm deja a quien fabrica el chip.',
};

const TIPOS: Readonly<Record<RegionDelMapa['tipo'], string>> = {
  normal: 'normal',
  dispositivo: 'de dispositivo',
  'muy-ordenada': 'muy ordenada',
};

const UNIDADES = [
  { bytes: 2 ** 30, nombre: 'GiB' },
  { bytes: 2 ** 20, nombre: 'MiB' },
  { bytes: 2 ** 10, nombre: 'KiB' },
] as const;

/** «512 MiB», «64 bytes». Todos los tamaños de este mapa son un número entero de alguna de estas unidades. */
function medida(bytes: number): string {
  const unidad = UNIDADES.find((candidata) => bytes >= candidata.bytes && bytes % candidata.bytes === 0);
  return unidad === undefined ? `${bytes} bytes` : `${bytes / unidad.bytes} ${unidad.nombre}`;
}

const caeEn = ({ desde, hasta }: Ocupante | RegionDelMapa, direccion: number): boolean =>
  desde <= direccion && direccion <= hasta;

const ultimo = (hechos: readonly Resultado[]): Resultado | undefined => hechos.at(-1);

function region(estado: Estado, suya: RegionDelMapa): PiezaViva {
  const dentro = STM32F429.filter((ocupante) => caeEn(suya, ocupante.desde));
  const cuenta = estado.hechos.filter((hecho) => hecho.region === suya.id).length;
  return {
    id: suya.id,
    padre: null,
    nombre: suya.nombre,
    ingles: suya.ingles,
    categoria: 'implementacion',
    termino: 'mapa-de-direcciones-fisicas',
    valor: cuenta === 0 ? 'sin accesos' : cuenta === 1 ? '1 acceso' : `${cuenta} accesos`,
    explicacion: QUE_ES[suya.id] ?? '',
    cifras: [
      { nombre: 'Empieza en', valor: enHexadecimal(suya.desde), categoria: 'implementacion' },
      { nombre: 'Acaba en', valor: enHexadecimal(suya.hasta), categoria: 'implementacion' },
      { nombre: 'Mide', valor: medida(suya.hasta - suya.desde + 1), categoria: 'implementacion' },
      { nombre: 'Clase de memoria', valor: TIPOS[suya.tipo], categoria: 'implementacion' },
      { nombre: 'Se ejecuta desde ella', valor: suya.ejecutable ? 'sí' : 'no', categoria: 'implementacion' },
    ],
    cita: { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2.3, tabla 2-11, p. 2-14' },
    partes: dentro.map(({ id }) => id),
    relaciones: [],
  };
}

const CLASES: Readonly<Record<Ocupante['clase'], string>> = {
  flash: 'Guarda el programa y los valores iniciales de las variables, y no los pierde al apagar.',
  sram: 'Guarda las variables y la pila mientras hay corriente. Al encender trae ruido.',
  periferico:
    'Maneja 16 patas del chip. Cada palabra de esta zona es un registro del circuito, y escribir en ella cambia lo que hace.',
  'del-procesador':
    'Registros del propio procesador, entre ellos el que dice dónde está la tabla de vectores, en 0xE000ED08.',
};

function ocupante(estado: Estado, suyo: Ocupante): PiezaViva {
  const dentro = estado.palabras.filter(({ direccion }) => caeEn(suyo, direccion));
  const delProcesador = suyo.clase === 'del-procesador';
  return {
    id: suyo.id,
    padre: regionDe(suyo.desde).id,
    nombre: suyo.nombre,
    categoria: 'implementacion',
    valor:
      dentro.length === 0
        ? 'nada escrito'
        : dentro.length === 1
          ? 'se sabe algo de 1 palabra'
          : `se sabe algo de ${dentro.length} palabras`,
    explicacion: CLASES[suyo.clase],
    cifras: [
      { nombre: 'Empieza en', valor: enHexadecimal(suyo.desde), categoria: 'implementacion' },
      { nombre: 'Acaba en', valor: enHexadecimal(suyo.hasta), categoria: 'implementacion' },
      { nombre: 'Mide', valor: medida(suyo.hasta - suyo.desde + 1), categoria: 'implementacion' },
    ],
    cita: delProcesador
      ? { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§4.3, p. 4-11' }
      : { recurso: 'cpq-2026-bare-metal-guide', lugar: 'Memory and registers' },
    partes: dentro.map(({ direccion }) => idDePalabra(direccion)),
    relaciones: [],
  };
}

function valorDePalabra(palabra: Palabra): string {
  const conocidos = cuantosBits(palabra.conocidos);
  if (palabra.conocidos === TODOS) return enHexadecimal(palabra.valor);
  return conocidos === 1 ? 'se conoce 1 bit de 32' : `se conocen ${conocidos} bits de 32`;
}

function palabraViva(palabra: Palabra, padre: IdPieza): PiezaViva {
  return {
    id: idDePalabra(palabra.direccion),
    padre,
    nombre: `Palabra ${enHexadecimal(palabra.direccion)}`,
    valor: valorDePalabra(palabra),
    explicacion:
      'Cuatro bytes seguidos, 32 bits. El modelo solo enseña las palabras en las que ya se ha escrito algo.',
    partes: BITS.map((bit) => idDeBit(palabra.direccion, bit)),
    relaciones: [],
  };
}

function bitVivo(palabra: Palabra, bit: number): PiezaViva {
  const alias = aliasDelBit(palabra.direccion, bit);
  const valor = leer(palabra, bit);
  return {
    id: idDeBit(palabra.direccion, bit),
    padre: idDePalabra(palabra.direccion),
    nombre: `Bit ${bit}`,
    valor: valor === null ? 'no se sabe' : String(valor),
    explicacion:
      alias === null
        ? 'Está fuera de las dos zonas con alias, así que solo se puede cambiar escribiendo la palabra entera.'
        : `Tiene una palabra para él solo en ${enHexadecimal(alias)}. Escribir allí un 1 lo enciende y escribir un 0 lo apaga.`,
    cifras:
      alias === null ? [] : [{ nombre: 'Alias', valor: enHexadecimal(alias), categoria: 'implementacion' }],
    termino: 'bit-banding',
    partes: [],
    relaciones: [],
  };
}

/** Adónde va el acceso: al bit o a la palabra si el modelo los enseña; si no, a quien contesta; y si no, a la región. */
function blanco(estado: Estado, regionSuya: IdPieza, palabra: number, bit: number | null): IdPieza {
  if (estado.palabras.some(({ direccion }) => direccion === palabra)) {
    return bit === null ? idDePalabra(palabra) : idDeBit(palabra, bit);
  }
  return ocupanteDe(STM32F429, palabra)?.id ?? regionSuya;
}

function acceso(estado: Estado): PiezaViva {
  const { enCurso, hechos } = estado;
  const hecho = ultimo(hechos);
  const pedido = enCurso?.pedido ?? hecho?.pedido;
  const base = {
    id: 'acceso',
    padre: null,
    nombre: 'El acceso',
    explicacion:
      'Lo que pide una instrucción: leer, escribir o ejecutar lo que haya en una dirección. El procesador mira primero en qué región cae.',
    partes: [],
  } as const;
  if (pedido === undefined) return { ...base, valor: 'ninguno todavía', relaciones: [] };

  const apunta = (hacia: IdPieza): readonly RelacionViva[] => [
    { tipo: 'apunta', hacia, categoria: 'implementacion', explicacion: `Quiere ${describirPedido(pedido)}.` },
  ];
  if (enCurso !== null) {
    return {
      ...base,
      valor: `${describirPedido(pedido)}, sin acabar`,
      relaciones: apunta(
        enCurso.bit === null
          ? enCurso.region
          : blanco(estado, enCurso.region, palabraDelAlias(pedido.direccion), enCurso.bit),
      ),
    };
  }
  if (hecho === undefined) return { ...base, valor: 'ninguno todavía', relaciones: [] };
  return {
    ...base,
    valor: `${describirPedido(pedido)}: ${
      hecho.contesta === null ? 'fallo' : `contesta ${conArticulo(hecho.contesta)}`
    }`,
    relaciones: apunta(
      hecho.contesta === null ? hecho.region : blanco(estado, hecho.region, hecho.palabra, hecho.bit),
    ),
  };
}

function palabraDelAlias(direccion: number): number {
  const byte = bitDelAlias(direccion)?.direccion ?? direccion;
  return byte - (byte % 4);
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'acceso') return acceso(estado);
  const suya = MAPA.find((candidata) => candidata.id === id);
  if (suya !== undefined) return region(estado, suya);
  const suyo = STM32F429.find((candidato) => candidato.id === id);
  if (suyo !== undefined) return ocupante(estado, suyo);
  for (const palabra of estado.palabras) {
    const padre = ocupanteDe(STM32F429, palabra.direccion)?.id;
    if (padre !== undefined && id === idDePalabra(palabra.direccion)) return palabraViva(palabra, padre);
    const bit = BITS.find((candidato) => idDeBit(palabra.direccion, candidato) === id);
    if (bit !== undefined) return bitVivo(palabra, bit);
  }
  return null;
}
