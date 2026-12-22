/** Lo que se lee en el instrumento: números, acciones y sucesos. */
import type { Narracion } from '../../laboratorios/nucleo/motor.ts';
import type { Accion, Atendida, Estado, Motivo, Suceso } from './tipos.ts';

const NS_POR_MS = 1_000_000;

/** Cuatro cifras van juntas; a partir de cinco, de tres en tres con un espacio estrecho. */
export const miles = (numero: number): string => {
  const cifras = String(numero);
  return cifras.length <= 4 ? cifras : cifras.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202f');
};

export const comoSeLee = (ns: number): string => {
  if (ns < 10_000) return `${ns} ns`;
  return `${String(Math.round(ns / (NS_POR_MS / 10)) / 10).replace('.', ',')} ms`;
};

export function describir(accion: Accion, { pendientes, configuracion }: Estado): string {
  switch (accion.tipo) {
    case 'cerrar':
      return `Cierra la fila ${accion.fila}`;
    case 'abrir':
      return `Abre la fila ${accion.fila}`;
    case 'leer':
      return pendientes[0] === undefined
        ? 'Lee una columna'
        : `Lee la columna que quiere la petición ${pendientes[0].numero}`;
    case 'repasar':
      return 'Repasa todas las filas';
    case 'golpear':
      return configuracion.golpeo === null
        ? 'Abre por turnos dos filas'
        : `Abre por turnos las filas ${configuracion.golpeo.filas.join(' y ')}`;
    case 'adelantar':
      return `Pone la primera a la petición ${accion.peticion}`;
    case 'pedir':
      return `Pide una línea de la fila ${accion.fila}`;
  }
}

function contarLectura(atendida: Atendida): string {
  const { espero } = atendida;
  const antes = espero === 0 ? '' : ` Antes había esperado ${comoSeLee(espero)} a que le tocara.`;
  return `${contarCaso(atendida)}${antes}`;
}

function contarCaso({ numero, fila, caso, tardo }: Atendida): string {
  const cuanto = comoSeLee(tardo);
  switch (caso) {
    case 'acierto':
      return `La fila ${fila} ya estaba abierta. La petición ${numero} tiene su dato en ${cuanto}.`;
    case 'vacio':
      return `No había ninguna fila que cerrar. Entre abrir la ${fila} y leerla, la petición ${numero} ha tardado ${cuanto}.`;
    case 'conflicto':
      return `La petición ${numero} ha encontrado abierta la fila de otra. Con el cierre y la apertura, su dato ha tardado ${cuanto}.`;
  }
}

function contarMotivo(motivo: Motivo, fila: number | null): string {
  const laFila = fila === null ? 'esa fila' : `la fila ${fila}`;
  switch (motivo) {
    case 'no-esta-abierta':
      return `No se puede cerrar ${laFila}, porque no está abierta.`;
    case 'no-hay-tal-fila':
      return 'En este banco las filas van de la 0 a la 32\u202f767.';
    case 'ya-esta-abierta':
      return `Ya está abierta ${laFila}. Se puede leer sin hacer nada más.`;
    case 'bufer-ocupado':
      return `El búfer está ocupado por ${laFila}. Hay que cerrarla antes de abrir otra.`;
    case 'cola-vacia':
      return 'No hay ninguna petición en la cola.';
    case 'fila-sin-abrir':
      return `No se puede leer una columna de ${laFila} hasta que esté abierta.`;
    case 'nadie-repasa':
      return 'En esta escena no hay repasos. Dura tan poco que las celdas no llegan a vaciarse.';
    case 'nadie-golpea':
      return 'En esta escena no hay ningún programa que golpee dos filas.';
    case 'toca-repasar':
      return 'No cabe ni una apertura más antes del repaso.';
    case 'no-esta-en-la-cola':
      return 'Esa petición no está en la cola.';
    case 'ya-es-la-primera':
      return 'Esa petición ya es la primera de la cola.';
    case 'cola-llena':
      return 'En la cola no caben más de 24 peticiones. Deja que el banco atienda alguna.';
  }
}

const pieza = (fila: number): string => `fila-${fila}`;

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'cerrada':
      return {
        texto:
          suceso.espera === 0
            ? `Se cierra la fila ${suceso.fila}, y las líneas de bit vuelven a media tensión.`
            : `Las celdas de la fila ${suceso.fila} todavía se estaban rellenando. Se cierra ${suceso.espera} ns después de lo que se quería.`,
        piezas: [pieza(suceso.fila)],
      };
    case 'abierta':
      return {
        texto: `Se abre la fila ${suceso.fila}. Sus celdas reparten su carga con las líneas de bit, y los amplificadores deciden qué había en cada una.`,
        piezas: ['banco', pieza(suceso.fila)],
      };
    case 'leida':
      return {
        texto: contarLectura(suceso.atendida),
        piezas: [`peticion-${suceso.atendida.numero}`],
      };
    case 'repasadas':
      return {
        texto:
          suceso.rellenadas.length === 0
            ? 'Se repasan todas las filas, y mientras tanto el banco no atiende a nadie.'
            : 'Se repasan todas las filas. Las que habían recibido golpes vuelven a tener la carga entera.',
        piezas: [...suceso.cerradas, ...suceso.rellenadas].map(pieza),
      };
    case 'golpeadas':
      return {
        texto: `Las filas ${suceso.filas.join(' y ')} se abren ${miles(suceso.veces)} veces cada una. Con cada apertura, las de al lado pierden un poco de carga.`,
        piezas: ['banco', ...suceso.vecinas.map(pieza)],
      };
    case 'estropeada':
      return {
        texto: `La fila ${suceso.fila} lleva ${miles(suceso.golpes)} golpes sin que nadie la rellene. Alguna de sus celdas ha perdido el bit.`,
        categoria: 'ilustracion',
        piezas: [pieza(suceso.fila)],
      };
    case 'adelantada':
      return {
        texto: `La petición ${suceso.peticion.numero}, de la fila ${suceso.peticion.fila}, pasa a ser la primera.`,
        piezas: ['controlador'],
      };
    case 'pedida':
      return {
        texto: `Llega la petición ${suceso.peticion.numero}, que quiere una línea de la fila ${suceso.peticion.fila}.`,
        piezas: [`peticion-${suceso.peticion.numero}`],
      };
    case 'no-procede':
      return { texto: contarMotivo(suceso.motivo, suceso.fila) };
  }
}
