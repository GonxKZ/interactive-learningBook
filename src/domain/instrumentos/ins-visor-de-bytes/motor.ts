/** El visor de bytes: una tira de memoria que se lee a la vez como números y como texto. */
import type { PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type {
  AccionDelVisor,
  AccionSuelta,
  ConfiguracionDelVisor,
  EstadoDelVisor,
  SucesoDelVisor,
} from './estado.ts';
import { LARGO } from './estado.ts';
import type { Leido } from './lecturas.ts';
import { bytesDelTexto, enBytes, esTexto, leer, nombreDe, valorDe } from './lecturas.ts';
import { bytesDeNumero, enHexadecimal, loPedido, TAMANOS } from './numeros.ts';
import type { TipoDeNumero } from './numeros.ts';
import { examinar, PIEZAS_PRINCIPALES } from './piezas.ts';
import { codificar, deLatin1, descodificar, enLatin1, visible } from './texto.ts';

type Paso = Transicion<EstadoDelVisor, SucesoDelVisor>;

const enHilera = (bytes: readonly number[]): string => `\`${bytes.map(enHexadecimal).join(' ')}\``;
const esLugar = (lugar: number): boolean => Number.isInteger(lugar) && lugar >= 0 && lugar < LARGO;

const rechazar = (estado: EstadoDelVisor, texto: string): Paso => ({
  estado,
  sucesos: [{ tipo: 'rechazo', texto }],
});
const FUERA = `La tira tiene los bytes del 0 al ${LARGO - 1}.`;

/** «son 80», «son «caf», y el byte 3 no se puede leer». */
function loQueSale(leido: Leido, verbo: string): string {
  if (leido.clase === 'no-cabe') {
    return `Hacen falta ${leido.faltan} bytes y desde ahí solo quedan ${leido.quedan}.`;
  }
  if (leido.clase === 'texto' && leido.error !== null) {
    return `${verbo} «${visible(leido.texto)}», y el byte ${leido.error.lugar} no se puede leer.`;
  }
  return `${verbo} ${valorDe(leido)}.`;
}

/** Pone unos bytes a partir del cursor. Detrás de un texto van ceros hasta el final, para que se vea acabar. */
function poner(
  estado: EstadoDelVisor,
  nuevos: readonly number[],
  tipo: SucesoDelVisor['tipo'],
  texto: string,
  cambios: Partial<EstadoDelVisor> = {},
): Paso {
  const { bytes, cursor } = estado;
  const quedan = LARGO - cursor;
  if (nuevos.length > quedan) {
    return rechazar(estado, `Son ${enBytes(nuevos.length)}, y desde el cursor solo quedan ${quedan}.`);
  }
  return {
    estado: {
      ...estado,
      ...cambios,
      bytes: [...bytes.slice(0, cursor), ...nuevos, ...bytes.slice(cursor + nuevos.length)],
    },
    sucesos: [{ tipo, texto }],
  };
}

function ponerTexto(
  estado: EstadoDelVisor,
  nuevos: readonly number[],
  tipo: SucesoDelVisor['tipo'],
  texto: string,
): Paso {
  const ceros = Math.max(LARGO - estado.cursor - nuevos.length, 0);
  const paso = poner(estado, nuevos, tipo, texto);
  if (paso.estado === estado) return paso;
  return poner(estado, [...nuevos, ...Array.from({ length: ceros }, () => 0)], tipo, texto);
}

function ordenar(estado: EstadoDelVisor, orden: EstadoDelVisor['orden']): Paso {
  const nuevo = { ...estado, orden };
  const { como } = estado;
  const texto =
    esTexto(como) || TAMANOS[como] === 1
      ? 'Con esta lectura el orden no importa, porque los bytes se leen de uno en uno.'
      : `Los bytes no cambian. ${loQueSale(leer(nuevo, como), `En ${orden}-endian son`)}`;
  return { estado: nuevo, sucesos: [{ tipo: 'ordenar', texto }] };
}

function irA(estado: EstadoDelVisor, lugar: number): Paso {
  if (!esLugar(lugar)) return rechazar(estado, FUERA);
  const nuevo = { ...estado, cursor: lugar };
  const { como } = estado;
  const sale = loQueSale(leer(nuevo, como), `Leído como ${nombreDe(como)} es`);
  return {
    estado: nuevo,
    sucesos: [{ tipo: 'ir-a', texto: `Ahora se lee desde el byte ${lugar}. ${sale}` }],
  };
}

function escribirByte(estado: EstadoDelVisor, lugar: number, valor: number): Paso {
  const antes = estado.bytes[lugar];
  if (antes === undefined) return rechazar(estado, FUERA);
  if (!Number.isInteger(valor) || valor < 0 || valor > 255) {
    return rechazar(estado, 'En un byte caben los números de 0 a 255.');
  }
  return {
    estado: { ...estado, bytes: estado.bytes.with(lugar, valor) },
    sucesos: [
      {
        tipo: 'escribir-byte',
        texto: `El byte ${lugar} pasa de ${enHexadecimal(antes)} a ${enHexadecimal(valor)}.`,
      },
    ],
  };
}

function romper(estado: EstadoDelVisor): Paso {
  const suyos = bytesDelTexto(estado);
  const leido = deLatin1(suyos);
  const nuevos = codificar(leido);
  return ponerTexto(
    estado,
    nuevos,
    'romper',
    `El programa lee «${visible(leido)}» y guarda eso en UTF-8. De ${enBytes(suyos.length)} pasa a ${nuevos.length}.`,
  );
}

function arreglar(estado: EstadoDelVisor): Paso {
  const { caracteres, error } = descodificar(bytesDelTexto(estado));
  if (error !== null) {
    return rechazar(estado, 'Estos bytes no son UTF-8, así que no hay nada que deshacer.');
  }
  const texto = caracteres.map((caracter) => caracter.texto).join('');
  const nuevos = enLatin1(texto);
  if (nuevos === null) {
    return rechazar(
      estado,
      'Hay letras que Latin-1 no sabe escribir, así que este texto no se rompió de esta manera.',
    );
  }
  return ponerTexto(
    estado,
    nuevos,
    'arreglar',
    `Escrito en Latin-1, «${visible(texto)}» vuelve a ser ${enHilera(nuevos)}.`,
  );
}

/** Un número con decimales cabe de sobra. Lo que pasa es que no es un entero, y se dice cómo se ha leído. */
function porQueNo(numero: number | bigint, como: TipoDeNumero): string {
  if (typeof numero === 'bigint' || Number.isInteger(numero)) {
    return `Ese número no cabe en un ${nombreDe(como)}.`;
  }
  return Number.isFinite(numero)
    ? `Aquí va un entero, y ${loPedido(numero)} no lo es.`
    : 'Aquí va un entero.';
}

function hacer(estado: EstadoDelVisor, accion: AccionSuelta): Paso {
  switch (accion.tipo) {
    case 'leer-como': {
      const sale = loQueSale(leer(estado, accion.como), `Leídos como ${nombreDe(accion.como)} son`);
      return {
        estado: { ...estado, como: accion.como },
        sucesos: [{ tipo: 'leer-como', texto: `Los bytes no cambian. ${sale}` }],
      };
    }
    case 'ordenar':
      return ordenar(estado, accion.orden);
    case 'ir-a':
      return irA(estado, accion.lugar);
    case 'escribir-byte':
      return escribirByte(estado, accion.lugar, accion.valor);
    case 'escribir-texto': {
      const nuevos = codificar(accion.texto);
      return ponerTexto(
        estado,
        nuevos,
        'escribir-texto',
        `Escrito en UTF-8, «${visible(accion.texto)}» ocupa ${enBytes(nuevos.length)}.`,
      );
    }
    case 'escribir-numero': {
      const { como, numero } = accion;
      const nuevos = bytesDeNumero(numero, como, estado.orden);
      return nuevos === null
        ? rechazar(estado, porQueNo(numero, como))
        : poner(estado, nuevos, 'escribir-numero', `Se han escrito los bytes ${enHilera(nuevos)}.`, { como });
    }
    case 'romper':
      return romper(estado);
    case 'arreglar':
      return arreglar(estado);
  }
}

function reducir(estado: EstadoDelVisor, accion: AccionDelVisor): Paso {
  if (accion.tipo !== 'seguir') return hacer(estado, accion);
  const toca = estado.guion[estado.dados];
  if (toca === undefined) return rechazar(estado, 'La escena ha terminado. Los bytes son tuyos.');
  const { estado: nuevo, sucesos } = hacer(estado, toca);
  return { estado: { ...nuevo, dados: estado.dados + 1 }, sucesos };
}

/** Si con esa acción quedan otros bytes. Un botón que no va a cambiar nada no se puede pulsar. */
export const cambiaLosBytes = (estado: EstadoDelVisor, accion: AccionDelVisor): boolean =>
  reducir(estado, accion).estado.bytes.some((byte, lugar) => byte !== estado.bytes[lugar]);

function describir(accion: AccionDelVisor, estado: EstadoDelVisor): string {
  switch (accion.tipo) {
    case 'leer-como':
      return `Lee como ${nombreDe(accion.como)}`;
    case 'ordenar':
      return `Lee en ${accion.orden}-endian`;
    case 'ir-a':
      return `Lee desde el byte ${accion.lugar}`;
    case 'escribir-byte': {
      const { lugar, valor } = accion;
      const escrito = valor >= 0 && valor < 256 ? enHexadecimal(valor) : String(valor);
      return `Escribe ${escrito} en el byte ${lugar}`;
    }
    case 'escribir-texto':
      return `Escribe «${visible(accion.texto)}»`;
    case 'escribir-numero':
      return `Escribe ${loPedido(accion.numero)} como ${nombreDe(accion.como)}`;
    case 'romper':
      return 'Lee el texto como Latin-1 y guárdalo en UTF-8';
    case 'arreglar':
      return 'Deshaz una vuelta de Latin-1 a UTF-8';
    case 'seguir': {
      const toca = estado.guion[estado.dados];
      return toca === undefined ? 'Sigue, aunque la escena ha terminado' : describir(toca, estado);
    }
  }
}

export const motor = {
  id: 'ins-visor-de-bytes' as const,
  iniciar: ({ bytes, cursor, orden, como, guion }: ConfiguracionDelVisor): EstadoDelVisor => ({
    bytes: Array.from({ length: LARGO }, (_, lugar) => bytes[lugar] ?? 0),
    cursor,
    orden,
    como,
    guion,
    dados: 0,
  }),
  reducir,
  siguiente: ({ guion, dados }: EstadoDelVisor): AccionDelVisor | null =>
    dados < guion.length ? { tipo: 'seguir' } : null,
  describir,
  narrar: ({ texto }: SucesoDelVisor): { readonly texto: string } => ({ texto }),
  piezas: (_estado: EstadoDelVisor): readonly string[] => PIEZAS_PRINCIPALES,
  examinar: (estado: EstadoDelVisor, id: string): PiezaViva | null => examinar(estado, id),
  invariantes: [
    {
      nombre: 'hay dieciséis bytes, cada uno de 0 a 255',
      seCumple: ({ bytes }: EstadoDelVisor): boolean =>
        bytes.length === LARGO && bytes.every((byte) => Number.isInteger(byte) && byte >= 0 && byte < 256),
    },
    {
      nombre: 'el cursor está en la tira',
      seCumple: ({ cursor }: EstadoDelVisor): boolean => esLugar(cursor),
    },
  ],
};
