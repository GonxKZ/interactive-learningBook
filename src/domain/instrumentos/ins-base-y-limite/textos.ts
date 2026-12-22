/** Todo lo que dice el instrumento: qué va a pasar, qué ha pasado y cómo se nombra cada cosa. */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Accion, Estado, Motivo, Orden, Suceso } from './estado.ts';
import { KIB, LINEAS, PAGINA, TRAMO, TRAMOS, esDireccion } from './reparto.ts';
import type { NombreDeTramo, Operacion, Zona } from './reparto.ts';

export const kib = (bytes: number): string => `${numeroEscrito(bytes / KIB)} KiB`;

const segun = (cantidad: number, uno: string, varios: string): string => (cantidad === 1 ? uno : varios);

export const libres = (bytes: number): string => `${kib(bytes)} ${segun(bytes / KIB, 'libre', 'libres')}`;

export const tramo = (nombre: Zona['tramo']): string => {
  switch (nombre) {
    case 'espacio':
      return 'el espacio entero';
    case 'codigo':
      return 'el código';
    case 'monton':
      return 'el montón';
    case 'pila':
      return 'la pila';
  }
};

export const deTramo = (nombre: Zona['tramo']): string =>
  tramo(nombre).replace(/^el /u, 'del ').replace(/^la /u, 'de la ');

export const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

export const permisos = (nombre: NombreDeTramo): string =>
  nombre === 'codigo' ? 'leer y ejecutar' : 'leer y escribir';

/** «16», «16 y 17», «16, 17 y 18». */
export function enumerar(cosas: readonly (number | string)[]): string {
  const textos = cosas.map(String);
  const ultima = textos.at(-1) ?? '';
  return textos.length < 2 ? ultima : `${textos.slice(0, -1).join(', ')} y ${ultima}`;
}

export const cuantos = (cantidad: number, uno: string, varios: string): string =>
  `${numeroEscrito(cantidad)} ${segun(cantidad, uno, varios)}`;

const quiere = (operacion: Operacion, direccion: number): string => {
  switch (operacion) {
    case 'leer':
      return `leer la dirección ${numeroEscrito(direccion)}`;
    case 'escribir':
      return `escribir en la dirección ${numeroEscrito(direccion)}`;
    case 'ejecutar':
      return `ejecutar la instrucción de la dirección ${numeroEscrito(direccion)}`;
  }
};

function describirOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'cargar':
      return `El sistema operativo carga el ${orden.programa}`;
    case 'descargar':
      return `El ${orden.programa} termina`;
    case 'acceder':
      return esDireccion(orden.direccion)
        ? `El ${orden.programa} pide ${quiere(orden.operacion, orden.direccion)}`
        : `El ${orden.programa} pide una dirección que no existe`;
    case 'mudar':
      return `El sistema operativo muda el ${orden.programa} a otro hueco`;
    case 'compactar':
      return 'El sistema operativo junta los huecos';
  }
}

function describirSeguir({ esquema, tarea, acceso }: Estado): string {
  if (tarea === null) return 'No hay nada a medias';
  if (tarea.tipo === 'cargar') {
    return `El sistema operativo busca un hueco para ${tarea.puestos === 0 ? 'el' : 'otro trozo del'} ${tarea.programa}`;
  }
  if (tarea.tipo === 'compactar') return 'El sistema operativo baja el trozo siguiente';
  switch (acceso?.fase) {
    case 'elegir':
      return 'El procesador mira a qué trozo va la dirección';
    case 'comprobar':
      return 'El procesador comprueba si puede';
    case 'sumar':
    case 'hecho':
    case 'excepcion':
    case undefined:
      return esquema === 'paginas' ? 'El procesador pone el marco delante' : 'El procesador hace la suma';
  }
}

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'seguir') return describirSeguir(estado);
  if (accion.tipo !== 'guion') return describirOrden(accion);
  const [orden] = estado.guion;
  return orden === undefined ? 'No queda nada en el guion' : describirOrden(orden);
}

function contarEmpieza({ programa, esquema, pide }: Extract<Suceso, { tipo: 'empieza' }>): string {
  const busca = `El sistema operativo busca sitio para el ${programa}`;
  const total = pide.reduce((suma, parte) => suma + parte, 0);
  switch (esquema) {
    case 'entero':
      return `${busca}, que pide ${kib(total)} seguidos.`;
    case 'segmentos':
      return `${busca}, que trae tres segmentos de ${enumerar(pide.map((parte) => numeroEscrito(parte / KIB)))} KiB.`;
    case 'paginas':
      return `${busca}, que necesita ${numeroEscrito(total)} marcos.`;
  }
}

function contarColoca({
  programa,
  tramo: nombre,
  bases,
  tamano,
  paginas,
}: Extract<Suceso, { tipo: 'coloca' }>): string {
  const [base = 0] = bases;
  if (nombre === 'espacio') {
    return `El ${programa} queda entre los ${numeroEscrito(base / KIB)} y los ${kib(base + tamano)}, así que su base es ${numeroEscrito(base)}.`;
  }
  const marcos = bases.map((otra) => otra / PAGINA);
  if (paginas.length === 0) {
    return `${enMayuscula(tramo(nombre))} del ${programa} va de los ${numeroEscrito(base / KIB)} a los ${kib(base + tamano)}.`;
  }
  if (paginas.length === 1) {
    return `La página ${enumerar(paginas)}, que es ${deTramo(nombre)} del ${programa}, va al marco ${enumerar(marcos)}.`;
  }
  return `Las páginas ${enumerar(paginas)}, que son ${deTramo(nombre)} del ${programa}, van a los marcos ${enumerar(marcos)}.`;
}

function contarNoCabe({
  programa,
  tramo: nombre,
  pide,
  libre,
  mayorHueco,
  quita,
}: Extract<Suceso, { tipo: 'no-cabe' }>): string {
  const quien =
    nombre === 'espacio' ? `El ${programa} pide` : `El ${programa} no entra, porque ${tramo(nombre)} pide`;
  const quedara = (libre + quita) / KIB;
  const marchaAtras =
    quita === 0
      ? ''
      : ` Se quita lo que ya se había puesto, y ${segun(quedara, 'vuelve', 'vuelven')} a quedar ${libres(libre + quita)}.`;
  if (libre === 0) return `${quien} ${kib(pide)} y no queda ni un byte libre.${marchaAtras}`;
  if (libre >= pide) {
    return `${quien} ${kib(pide)} seguidos y el hueco más grande mide ${kib(mayorHueco)}, aunque entre todos los huecos hay ${libres(libre)}.${marchaAtras}`;
  }
  return `${quien} ${kib(pide)} y solo ${segun(libre / KIB, 'queda', 'quedan')} ${libres(libre)}.${marchaAtras}`;
}

function contarFaltanMarcos({ programa, pide, hay }: Extract<Suceso, { tipo: 'faltan-marcos' }>): string {
  const quedan =
    hay === 0 ? 'no queda ninguno' : `solo ${segun(hay, 'queda', 'quedan')} ${numeroEscrito(hay)}`;
  return `El ${programa} necesita ${numeroEscrito(pide)} marcos y ${quedan}.`;
}

const binario = (indice: number): string => indice.toString(2).padStart(2, '0');

function contarElige({ direccion, trozo, desplazamiento }: Extract<Suceso, { tipo: 'elige' }>): string {
  if (typeof trozo === 'number') {
    return `Al dividir ${numeroEscrito(direccion)} entre ${numeroEscrito(PAGINA)} ${segun(trozo, 'sale', 'salen')} ${numeroEscrito(trozo)} y ${segun(desplazamiento, 'sobra', 'sobran')} ${numeroEscrito(desplazamiento)}, así que es el byte ${numeroEscrito(desplazamiento)} de la página ${numeroEscrito(trozo)}.`;
  }
  const bits = binario(trozo === null ? Math.floor(direccion / TRAMO) : TRAMOS.indexOf(trozo));
  const altos = `Los dos bits altos de ${numeroEscrito(direccion)} son \`${bits}\``;
  if (trozo === null) return `${altos}, y ningún segmento tiene ese número.`;
  if (trozo === 'pila') {
    return `${altos}, que es la pila, y la dirección queda ${cuantos(desplazamiento, 'byte', 'bytes')} por debajo de su final.`;
  }
  return `${altos}, que es ${tramo(trozo)}, y el resto dice que hay que entrar ${cuantos(desplazamiento, 'byte', 'bytes')}.`;
}

const puede = (operacion: Operacion): string => `deja ${operacion}`;

function contarPasa({
  direccion,
  operacion,
  trozo,
  desplazamiento,
  limite,
}: Extract<Suceso, { tipo: 'pasa' }>): string {
  if (typeof trozo === 'number')
    return `La línea ${numeroEscrito(trozo)} de la tabla tiene un marco y ${puede(operacion)}.`;
  if (trozo === 'espacio')
    return `${numeroEscrito(direccion)} es menor que el límite, ${numeroEscrito(limite)}, así que puede seguir.`;
  // En la pila se admite el igual, porque se cuenta desde el final y el primer byte ya está a uno.
  const compara = trozo === 'pila' ? 'no pasa del' : 'es menor que el';
  return `${numeroEscrito(desplazamiento)} ${compara} límite, ${numeroEscrito(limite)}, y el segmento ${puede(operacion)}.`;
}

function contarExcepcion({
  programa,
  direccion,
  operacion,
  trozo,
  desplazamiento,
  limite,
  fallo,
}: Extract<Suceso, { tipo: 'excepcion' }>): string {
  const salta = 'El procesador lanza una excepción y avisa al sistema operativo';
  switch (fallo) {
    case 'limite':
      return trozo === 'espacio'
        ? `${numeroEscrito(direccion)} no es menor que el límite, ${numeroEscrito(limite ?? 0)}. ${salta}.`
        : `${numeroEscrito(desplazamiento)} ${trozo === 'pila' ? 'se pasa del' : 'no es menor que el'} límite del segmento, ${numeroEscrito(limite ?? 0)}. ${salta}.`;
    case 'sin-trozo':
      return `Ningún segmento cubre la dirección ${numeroEscrito(direccion)}. ${salta}.`;
    case 'sin-pagina':
      return typeof trozo === 'number' && trozo >= LINEAS
        ? `La tabla del ${programa} acaba en la línea ${LINEAS - 1}, y la página ${trozo} se sale de ella. ${salta}.`
        : `La línea ${String(trozo)} de la tabla del ${programa} está vacía. ${salta}.`;
    case 'permiso':
      return `Ese trozo no ${puede(operacion)}. ${salta}.`;
    case 'fuera-de-la-ram':
      return `La suma se sale de la RAM, y ahí no contesta nadie.`;
    case 'sin-cargar':
      return `El ${programa} no está en la memoria. ${salta}.`;
  }
}

function contarLlega({
  programa,
  trozo,
  base,
  limite,
  desplazamiento,
  fisica,
  cae,
}: Extract<Suceso, { tipo: 'llega' }>): string {
  let cuenta = `${numeroEscrito(base)} más ${numeroEscrito(desplazamiento)} son ${numeroEscrito(fisica)}`;
  if (trozo === 'pila') {
    cuenta = `El segmento acaba en ${numeroEscrito(base + limite)}, y ${numeroEscrito(desplazamiento)} menos son ${numeroEscrito(fisica)}`;
  }
  if (typeof trozo === 'number') {
    cuenta = `El marco ${numeroEscrito(base / PAGINA)} empieza en ${numeroEscrito(base)}. El byte ${numeroEscrito(desplazamiento)} de ese marco es el ${numeroEscrito(fisica)}`;
  }
  if (cae === programa) return `${cuenta}.`;
  if (cae === null) return `${cuenta}, donde no hay nada de nadie.`;
  const dueno = cae === 'sistema' ? 'el sistema operativo' : `el ${cae}`;
  return `${cuenta}, y ahí está ${dueno}. El ${programa} acaba de tocar memoria ajena.`;
}

function contarNoProcede(motivo: Motivo, programa: string | null): string {
  const el = `El ${programa ?? 'programa'}`;
  switch (motivo) {
    case 'no-existe':
      return `No hay ningún programa que se llame «${programa ?? ''}».`;
    case 'ya-cargado':
      return `${el} ya está en la memoria.`;
    case 'sin-cargar':
      return `${el} no está en la memoria. Cárgalo antes.`;
    case 'direccion':
      return 'Las direcciones de esta máquina tienen 16 bits, de 0 a 65\u202F535.';
    case 'ocupado':
      return 'Hay algo a medias. Deja que acabe.';
    case 'sin-sitio':
      return `${el} no se puede mudar, porque no hay otro hueco en el que quepa entero.`;
    case 'no-hace-falta':
      return programa === null
        ? 'No hay nada que juntar.'
        : 'Solo se muda entero lo que tiene una sola base. Aquí cada trozo ya puede estar en un sitio distinto.';
    case 'huecos-sueltos':
      return 'Con páginas da igual que los huecos estén sueltos, así que no hay nada que juntar.';
    case 'nada-pendiente':
      return 'No queda nada pendiente. Prueba con una orden tuya.';
  }
}

export function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'empieza':
      return contarEmpieza(suceso);
    case 'coloca':
      return contarColoca(suceso);
    case 'cargado': {
      const { programa, usados, tiene } = suceso;
      return usados === tiene
        ? `El ${programa} ya está cargado, con los ${kib(usados)} que usa y nada más.`
        : `El ${programa} ya está cargado. Tiene ${kib(tiene)} y usa ${numeroEscrito(usados / KIB)}.`;
    }
    case 'no-cabe':
      return contarNoCabe(suceso);
    case 'faltan-marcos':
      return contarFaltanMarcos(suceso);
    case 'descarga':
      return `El ${suceso.programa} termina y deja libres sus ${kib(suceso.libera)}.`;
    case 'pide':
      return `El ${suceso.programa} quiere ${quiere(suceso.operacion, suceso.direccion)}.`;
    case 'elige':
      return contarElige(suceso);
    case 'pasa':
      return contarPasa(suceso);
    case 'excepcion':
      return contarExcepcion(suceso);
    case 'llega':
      return contarLlega(suceso);
    case 'muda':
      return `El ${suceso.programa} se copia entero, ${kib(suceso.copia)}, de los ${numeroEscrito(suceso.de / KIB)} a los ${kib(suceso.a)}. Cambia su base, y ninguna de sus direcciones.`;
    case 'baja':
      return `${enMayuscula(tramo(suceso.tramo))} del ${suceso.programa} baja de los ${numeroEscrito(suceso.de / KIB)} a los ${kib(suceso.a)}, y hay que copiar ${kib(suceso.copia)}.`;
    case 'compactado':
      return `Los huecos se han juntado y ${segun(suceso.libre / KIB, 'queda', 'quedan')} ${kib(suceso.libre)} ${segun(suceso.libre / KIB, 'seguido', 'seguidos')}. Ha costado copiar ${kib(suceso.copiados)}.`;
    case 'no-procede':
      return contarNoProcede(suceso.motivo, suceso.programa);
  }
}
