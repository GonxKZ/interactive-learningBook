/** Cómo se llama en español cada cosa de la compra: lo comparten las narraciones y las piezas. */
import type { ClaseDeMensaje, Mensaje, Servicio } from './tipos.ts';
import { SERVICIOS } from './tipos.ts';

interface Palabras {
  /** «El almacén». */
  readonly nombre: string;
  /** «al almacén». */
  readonly al: string;
  /** «del almacén». */
  readonly del: string;
  /** Sin artículo ni «servicio», para los rótulos: «petición a pagos», «respuesta del almacén». */
  readonly corto: string;
  readonly aCorto: string;
  readonly deCorto: string;
  /** Lo que hace, contado y pedido: «abre el pedido», «que abra el pedido». */
  readonly hace: (precio: string) => string;
  readonly queHaga: string;
  readonly compensa: (precio: string) => string;
  readonly queCompense: string;
  /** Lo que hace cuando la clave le dice que no lo repita. */
  readonly noRepite: string;
  readonly porQueNo: string;
  /** Lo que queda escrito en sus datos. */
  readonly apunteHecho: (precio: string) => string;
  readonly apunteCompensado: (precio: string) => string;
  /** De qué se ocupa. */
  readonly tarea: string;
}

export const PALABRAS: Readonly<Record<Servicio, Palabras>> = {
  pedidos: {
    nombre: 'El servicio de pedidos',
    al: 'al servicio de pedidos',
    del: 'del servicio de pedidos',
    corto: 'pedidos',
    aCorto: 'a pedidos',
    deCorto: 'de pedidos',
    hace: () => 'abre el pedido',
    queHaga: 'que abra el pedido',
    compensa: () => 'anula el pedido',
    queCompense: 'que anule el pedido',
    noRepite: 'no abre otro pedido',
    porQueNo: 'no puede abrir el pedido',
    apunteHecho: () => 'Pedido abierto',
    apunteCompensado: () => 'Pedido anulado',
    tarea: 'Guarda los pedidos de la tienda.',
  },
  almacen: {
    nombre: 'El almacén',
    al: 'al almacén',
    del: 'del almacén',
    corto: 'almacén',
    aCorto: 'al almacén',
    deCorto: 'del almacén',
    hace: () => 'aparta el artículo',
    queHaga: 'que aparte el artículo',
    compensa: () => 'devuelve el artículo a la estantería',
    queCompense: 'que devuelva el artículo a la estantería',
    noRepite: 'no aparta otro artículo',
    porQueNo: 'no tiene el artículo',
    apunteHecho: () => 'Artículo apartado',
    apunteCompensado: () => 'Artículo devuelto a la estantería',
    tarea: 'Sabe cuántos artículos quedan y aparta los que se venden.',
  },
  pagos: {
    nombre: 'El servicio de pagos',
    al: 'al servicio de pagos',
    del: 'del servicio de pagos',
    corto: 'pagos',
    aCorto: 'a pagos',
    deCorto: 'de pagos',
    hace: (precio) => `cobra ${precio}`,
    queHaga: 'que cobre la compra',
    compensa: (precio) => `devuelve ${precio}`,
    queCompense: 'que devuelva el dinero',
    noRepite: 'no cobra otra vez',
    porQueNo: 'no puede cobrar, porque la tarjeta no tiene saldo',
    apunteHecho: (precio) => `Cobro de ${precio}`,
    apunteCompensado: (precio) => `Devolución de ${precio}`,
    tarea: 'Cobra en la tarjeta del cliente y devuelve el dinero si hace falta.',
  },
  envios: {
    nombre: 'El servicio de envíos',
    al: 'al servicio de envíos',
    del: 'del servicio de envíos',
    corto: 'envíos',
    aCorto: 'a envíos',
    deCorto: 'de envíos',
    hace: () => 'prepara el paquete',
    queHaga: 'que prepare el paquete',
    compensa: () => 'deshace el paquete',
    queCompense: 'que deshaga el paquete',
    noRepite: 'no prepara otro paquete',
    porQueNo: 'no reparte en esa dirección',
    apunteHecho: () => 'Paquete preparado',
    apunteCompensado: () => 'Paquete deshecho',
    tarea: 'Prepara el paquete y se lo da a quien lo reparte.',
  },
};

export const euros = (cantidad: number): string => (cantidad < 0 ? `−${-cantidad} €` : `${cantidad} €`);

const CLASES: Readonly<Record<ClaseDeMensaje, (servicio: Palabras) => string>> = {
  haz: ({ aCorto }) => `petición ${aCorto}`,
  deshaz: ({ aCorto }) => `anulación ${aCorto}`,
  hecho: ({ deCorto }) => `respuesta ${deCorto}: «hecho»`,
  'no-puedo': ({ deCorto }) => `respuesta ${deCorto}: «no puedo»`,
  deshecho: ({ deCorto }) => `respuesta ${deCorto}: «anulado»`,
};

const enOrden = (numero: string, nombre: string): string =>
  numero === '1' ? nombre : `${numero}.ª ${nombre}`;

/** «petición a pagos», desde la segunda, «2.ª petición a pagos», y si la hizo la red, «copia de la petición…». */
export function nombreDeMensaje({ id, clase, servicio }: Mensaje): string {
  const { numero = '1', copia } = /-(?<numero>\d+)(?:-copia-(?<copia>\d+))?$/u.exec(id)?.groups ?? {};
  const nombre = enOrden(numero, CLASES[clase](PALABRAS[servicio]));
  return copia === undefined ? nombre : enOrden(copia, `copia de la ${nombre}`);
}

/** El mensaje que tendría ese identificador, esté o no en camino; `null` si no puede haber ninguno así. */
export function leerMensaje(id: string): Mensaje | null {
  const partes = /^(haz|deshaz|hecho|no-puedo|deshecho)-([a-z]+)-[1-9]\d*(?:-copia-[1-9]\d*)?$/u.exec(id);
  const clase = CLASES_DE_MENSAJE.find((una) => una === partes?.[1]);
  const servicio = SERVICIOS.find((uno) => uno === partes?.[2]);
  return clase === undefined || servicio === undefined ? null : { id, clase, servicio };
}

const CLASES_DE_MENSAJE = ['haz', 'deshaz', 'hecho', 'no-puedo', 'deshecho'] as const;

export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
