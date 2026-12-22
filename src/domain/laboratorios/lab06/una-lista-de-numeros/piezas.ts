/** Las piezas de la mesa: cada lista, su objeto, su arreglo por líneas de caché y sus números sueltos. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { enteroDeOctetos, escribirDireccion, escribirNumero, escribirOctetos } from '../comun/bytes.ts';
import { contar } from '../comun/frases.ts';
import { numeroEn, quedanNumeros } from './estado.ts';
import type { Estado, Franja } from './estado.ts';
import {
  explicarArreglo,
  explicarCabecera,
  explicarElemento,
  explicarLista,
  explicarRegion,
  explicarSuelto,
} from './explicar.ts';
import { contarLineas } from './leer.ts';
import { bytesPedidos, direccionDeElemento, octetosDeElemento, octetosDeSuelto } from './memoria.ts';
import { elemento, escribirDato, tipoDeLista } from './nombres.ts';
import type { Igualdad } from './sucesos.ts';
import type { Pareja } from './tipos.ts';
import { estaEntreLasHechas, idDeLinea, idDeSuelto, leerClave, lineasDe, ZONAS } from './zonas.ts';
import type { Zona } from './zonas.ts';

const bytes = (cuantos: number): string => contar(cuantos, 'byte', 'bytes');
const deMemoria = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'implementacion' });
const deLaMesa = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
const enSitio = (direccion: number): Cifra => ({
  ...deLaMesa('Dirección', escribirDireccion(direccion)),
  matiz: 'cambia en cada ejecución',
});

export const piezas = ({ franjas }: Estado): readonly IdPieza[] => franjas.map(({ id }) => id);

function examinarFranja(estado: Estado, franja: Franja): PiezaViva {
  const { id, nombre, lista, memoria, suma } = franja;
  const total = estado.configuracion.numeros.length;
  const { lineas, saltos } = contarLineas(memoria, estado.leidos);
  return {
    id,
    padre: null,
    nombre,
    valor: `\`${tipoDeLista(lista)}\``,
    explicacion: explicarLista(lista),
    cifras: [
      deLaMesa('Números sumados', `${escribirNumero(estado.leidos)} de ${escribirNumero(total)}`),
      deLaMesa('Suma', escribirNumero(suma)),
      deMemoria('Memoria pedida', bytes(bytesPedidos(memoria))),
      deMemoria('Líneas de 64 bytes traídas', escribirNumero(lineas)),
      deMemoria('Cambios de línea', escribirNumero(saltos)),
    ],
    partes: [
      ...(memoria.cabecera === null ? [] : [`${id}/lista`]),
      ...ZONAS.filter((zona) => lineasDe(franja, estado.configuracion.numeros, zona).size > 0).map(
        (zona) => `${id}/${zona}`,
      ),
      `${id}/cuentas`,
    ],
    relaciones: [],
  };
}

function examinarCabecera({ id, lista, memoria }: Franja): PiezaViva | null {
  const { cabecera } = memoria;
  if (cabecera === null) return null;
  return {
    id: `${id}/lista`,
    padre: id,
    nombre: 'El objeto de la lista',
    valor: bytes(cabecera.bytes),
    explicacion: explicarCabecera(lista),
    cifras: [deMemoria('Dónde está', cabecera.donde === 'pila' ? 'En la pila' : 'En el montón')],
    partes: [],
    relaciones: [{ tipo: 'apunta', hacia: `${id}/arreglo`, explicacion: 'Guarda la dirección del arreglo.' }],
  };
}

/**
 * Con más números que estos, una línea dice cuáles lleva y no los enumera entre sus partes: mil números
 * serían siete mil piezas. Cada uno se puede examinar igual, por su puesto.
 */
const MAXIMO_CON_PARTES = 64;

const NOMBRES_DE_ZONA: Readonly<Record<Zona, string>> = {
  arreglo: 'El arreglo',
  sueltos: 'Los números sueltos',
  hechas: 'Las cajas que ya estaban hechas',
};

function examinarZona({ configuracion }: Estado, franja: Franja, zona: Zona): PiezaViva | null {
  const { id, lista, memoria } = franja;
  const { numeros } = configuracion;
  const lineas = lineasDe(franja, numeros, zona);
  if (lineas.size === 0) return null;
  const { bytesPorElemento, reservado, direccion } = memoria.arreglo;
  const delArreglo = zona === 'arreglo';
  const cuantos = [...lineas.values()].reduce((suma, dentro) => suma + dentro.length, 0);
  return {
    id: `${id}/${zona}`,
    padre: id,
    nombre: NOMBRES_DE_ZONA[zona],
    valor: delArreglo
      ? `${contar(cuantos, 'elemento', 'elementos')} de ${bytes(bytesPorElemento)}`
      : contar(cuantos, 'número', 'números'),
    explicacion: delArreglo ? explicarArreglo(lista) : explicarRegion(lista, zona === 'hechas'),
    cifras: delArreglo
      ? [enSitio(direccion), deMemoria('Memoria pedida', bytes(reservado))]
      : [
          deMemoria('Memoria pedida', bytes(zona === 'hechas' ? 0 : memoria.aparte)),
          deMemoria('Bytes que ocupa cada uno', escribirNumero(memoria.suelto?.bytes ?? 0)),
        ],
    partes: [...lineas.keys()].map((linea) => idDeLinea(id, zona, linea)),
    relaciones: [],
  };
}

function examinarLinea(estado: Estado, franja: Franja, zona: Zona, cual: string): PiezaViva | null {
  const { leidos, configuracion } = estado;
  const { numeros } = configuracion;
  const linea = Number.parseInt(cual, 16);
  const id = `${franja.id}/${zona}/${cual}`;
  const dentro = lineasDe(franja, numeros, zona).get(linea);
  if (dentro === undefined || idDeLinea(franja.id, zona, linea) !== id) return null;
  const tocados = dentro.filter(({ puesto }) => puesto < leidos).length;
  return {
    id,
    padre: `${franja.id}/${zona}`,
    nombre: `Línea \`${escribirDireccion(linea)}\``,
    valor: tocados === 0 ? 'Sin traer' : 'Traída',
    explicacion:
      'Una línea de caché. El procesador trae la memoria de 64 en 64 bytes. Cuando pide un número llegan también sus vecinos de línea, y leerlos después sale casi gratis.',
    cifras: [
      deLaMesa('Leídos', `${tocados} de ${dentro.length}`),
      deLaMesa('Números', dentro.map(({ puesto }) => escribirDato(numeroEn(estado, puesto))).join('; ')),
    ],
    partes: numeros.length > MAXIMO_CON_PARTES ? [] : dentro.map((parte) => parte.id),
    relaciones: [],
  };
}

function examinarElemento(estado: Estado, franja: Franja, puesto: number): PiezaViva | null {
  if (!(puesto in estado.configuracion.numeros)) return null;
  const { lista, memoria, id } = franja;
  const numero = numeroEn(estado, puesto);
  const sitio = memoria.sitios[puesto] ?? null;
  const octetos = octetosDeElemento(lista, numero, sitio);
  const direccion = direccionDeElemento(memoria, puesto);
  return {
    id: `${id}/elemento/${puesto}`,
    padre: idDeLinea(id, 'arreglo', direccion),
    nombre: elemento(puesto),
    valor: sitio === null ? escribirDato(numero) : `\`${escribirDireccion(sitio)}\``,
    explicacion: explicarElemento(lista, numero, enteroDeOctetos(octetos.slice(0, 4).map((uno) => uno ?? 0))),
    cifras: [enSitio(direccion), deMemoria('Sus bytes', escribirOctetos(octetos))],
    partes: [],
    relaciones:
      sitio === null
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: idDeSuelto(id, lista, puesto, numero),
              explicacion: 'Guarda la dirección de su número.',
            },
          ],
  };
}

function examinarSuelto(estado: Estado, franja: Franja, puesto: number): PiezaViva | null {
  const { id, lista, memoria } = franja;
  const numero = numeroEn(estado, puesto);
  const sitio = memoria.sitios[puesto] ?? null;
  if (numero === null || sitio === null) return null;
  const hecha = estaEntreLasHechas(lista, numero);
  const octetos = octetosDeSuelto(lista, numero);
  // Solo se comparten las cajas que ya estaban hechas.
  const llevan = hecha ? memoria.sitios.flatMap((otro, cual) => (otro === sitio ? [cual] : [])) : [puesto];
  return {
    id: idDeSuelto(id, lista, puesto, numero),
    padre: idDeLinea(id, hecha ? 'hechas' : 'sueltos', sitio),
    nombre:
      lista.lenguaje === 'java'
        ? `La caja del ${escribirNumero(numero)}`
        : `El número de ${elemento(puesto)}`,
    valor: escribirNumero(numero),
    explicacion: explicarSuelto(lista, hecha),
    cifras: [
      enSitio(sitio),
      deMemoria('Sus bytes', escribirOctetos(octetos)),
      deLaMesa('Lleva a él', llevan.map(elemento).join(', ')),
    ],
    partes: [],
    relaciones: [],
  };
}

/** Qué contesta `==` entre dos puestos, y qué ha comparado. */
export function compararCon(
  estado: Estado,
  { lista, memoria }: Franja,
  [uno, otro]: Pareja,
): Pick<Igualdad, 'iguales' | 'compara'> {
  // Rust sigue las referencias antes de comparar. C y Java comparan lo que hay en la lista.
  const porDireccion = memoria.suelto !== null && lista.lenguaje !== 'rust';
  return porDireccion
    ? { compara: 'direcciones', iguales: memoria.sitios[uno] === memoria.sitios[otro] }
    : { compara: 'numeros', iguales: numeroEn(estado, uno) === numeroEn(estado, otro) };
}

function examinarCuentas(estado: Estado, franja: Franja): PiezaViva {
  const { id, memoria } = franja;
  const total = estado.configuracion.numeros.length;
  const pedidos = bytesPedidos(memoria);
  const { delArreglo, deLosSueltos, lineas, saltos } = contarLineas(memoria, estado.leidos);
  return {
    id: `${id}/cuentas`,
    padre: id,
    nombre: 'Las cuentas',
    valor: bytes(pedidos),
    explicacion:
      'La memoria pedida lleva también lo que añaden `malloc` y las cabeceras de Java. Las líneas son las que ha habido que traer para los números leídos hasta ahora.',
    cifras: [
      deMemoria('Memoria por número', bytes(Math.round((10 * pedidos) / total) / 10)),
      deMemoria('Líneas del arreglo', escribirNumero(delArreglo)),
      ...(memoria.suelto === null
        ? []
        : [deMemoria('Líneas de los números sueltos', escribirNumero(deLosSueltos))]),
      deMemoria('Líneas distintas', escribirNumero(lineas)),
      deMemoria('Cambios de línea', escribirNumero(saltos)),
      ...(quedanNumeros(estado) ? [] : [deLaMesa('Suma', escribirNumero(franja.suma))]),
      ...estado.comparadas.map((pareja) =>
        deLaMesa(
          `¿\`lista[${pareja[0]}] == lista[${pareja[1]}]\`?`,
          compararCon(estado, franja, pareja).iguales ? 'Sí' : 'No',
        ),
      ),
    ],
    partes: [],
    relaciones: [],
  };
}

const esZona = (texto: string): texto is Zona => ZONAS.some((zona) => zona === texto);

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [cual = '', grupo, detalle, sobra] = id.split('/');
  const franja = estado.franjas.find((una) => una.id === cual);
  if (franja === undefined || sobra !== undefined) return null;
  if (grupo === undefined) return examinarFranja(estado, franja);
  if (esZona(grupo)) {
    return detalle === undefined
      ? examinarZona(estado, franja, grupo)
      : examinarLinea(estado, franja, grupo, detalle);
  }
  if (detalle === undefined) {
    if (grupo === 'lista') return examinarCabecera(franja);
    return grupo === 'cuentas' ? examinarCuentas(estado, franja) : null;
  }
  const valor = leerClave(detalle);
  if (valor === null) return null;
  const { numeros } = estado.configuracion;
  const { lista } = franja;
  switch (grupo) {
    case 'elemento':
      return examinarElemento(estado, franja, valor);
    case 'suelto':
      return estaEntreLasHechas(lista, numeroEn(estado, valor))
        ? null
        : examinarSuelto(estado, franja, valor);
    case 'hecha':
      return estaEntreLasHechas(lista, valor) ? examinarSuelto(estado, franja, numeros.indexOf(valor)) : null;
    default:
      return null;
  }
}
