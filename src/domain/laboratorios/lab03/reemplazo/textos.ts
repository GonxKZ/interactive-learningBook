/**
 * Lo que la mesa cuenta con palabras: qué va a hacer cada acción y qué ha pasado en cada suceso.
 */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { duracion, unaOVarias } from '../comun/numeros.ts';
import { esReloj } from './atender.ts';
import { quienPide } from './planificador.ts';
import type {
  AccionDeReemplazo,
  EstadoDeReemplazo,
  MotivoDeNoProcede,
  MotivoDeVictima,
  Pagina,
  PaginaNombrada,
  PeticionEnCurso,
  Politica,
  SucesoDeReemplazo,
} from './tipos.ts';
import { PAGINA_MAXIMA, VENTANA_MAXIMA } from './tipos.ts';

export const idDeProceso = (nombre: string): string => `proceso-${nombre.toLowerCase()}`;
export const idDeMarco = (indice: number): string => `memoria/marco-${indice}`;
export const idDeUso = (indice: number): string => `${idDeMarco(indice)}/bit-de-uso`;
export const idDeModificada = (indice: number): string => `${idDeMarco(indice)}/bit-de-modificada`;
export const idDeCopia = ({ proceso, pagina }: Pagina): string => `disco/${proceso.toLowerCase()}-${pagina}`;
export const idDeConjunto = (nombre: string): string => `${idDeProceso(nombre)}/conjunto-de-trabajo`;
export const idDePeticion = (proceso: string, orden: number): string =>
  `${idDeProceso(proceso)}/peticion-${orden}`;

/** La petición del programa a la que se refiere un suceso; ninguna si la página la ha pedido el lector. */
const suPeticion = ({ proceso }: Pagina, orden: number | null): readonly string[] =>
  orden === null ? [] : [idDePeticion(proceso, orden)];

/** «la página 3» o, si hay varios procesos, «la página 3 de A». */
export const laPagina = ({ proceso, pagina, conProceso }: PaginaNombrada): string =>
  conProceso ? `la página ${pagina} de ${proceso}` : `la página ${pagina}`;

/** «sus últimas 3 peticiones» o, si solo se mira una, «su última petición». */
export const susUltimas = (cuantas: number): string =>
  cuantas === 1 ? 'su última petición' : `sus últimas ${cuantas} peticiones`;

export const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const NOMBRES_DE_POLITICA: Readonly<Record<Politica, string>> = {
  fifo: 'FIFO',
  lru: 'LRU',
  optima: 'La óptima',
  azar: 'Al azar',
  reloj: 'El reloj',
  'reloj-y-escritura': 'El reloj con bit de modificada',
  'conjunto-de-trabajo': 'El conjunto de trabajo',
};

export const nombreDePolitica = (politica: Politica): string => NOMBRES_DE_POLITICA[politica];

function quienPideLa(estado: EstadoDeReemplazo, peticion: PeticionEnCurso): string {
  const pagina = laPagina({ ...peticion, conProceso: false });
  const para = peticion.escritura ? ' para escribir en ella' : '';
  return estado.procesos.length > 1
    ? `El proceso ${peticion.proceso} pide ${pagina}${para}`
    : `Pide ${pagina}${para}`;
}

function describirSiguiente(estado: EstadoDeReemplazo): string {
  const pedida = estado.enCurso === null ? quienPide(estado) : null;
  return pedida === null ? 'Pide la siguiente página' : quienPideLa(estado, pedida.peticion);
}

export function describir(accion: AccionDeReemplazo, estado: EstadoDeReemplazo): string {
  const { enCurso } = estado;
  switch (accion.tipo) {
    case 'siguiente-peticion':
      return describirSiguiente(estado);
    case 'peticion-entera':
      return enCurso === null
        ? describirSiguiente(estado)
        : `Termina de atender ${laPagina({ ...enCurso.peticion, conProceso: estado.procesos.length > 1 })}`;
    case 'elegir':
      return esReloj(estado.configuracion.politica)
        ? `La manecilla mira el marco ${estado.manecilla}`
        : 'Elige qué página sale';
    case 'cargar': {
      if (enCurso?.fase !== 'cargar') return 'Trae la página pedida';
      const pagina = laPagina({ ...enCurso.peticion, conProceso: estado.procesos.length > 1 });
      return `Trae ${pagina} al marco ${enCurso.marco}`;
    }
    case 'pedir':
      return quienPideLa(estado, { ...accion, orden: null });
    case 'suspender':
      return `Suspende el proceso ${accion.proceso}`;
    case 'reanudar':
      return `Reanuda el proceso ${accion.proceso}`;
    case 'cambiar-ventana':
      return `Mide el conjunto de trabajo de cada proceso en ${susUltimas(accion.ventana)}`;
  }
}

const NO_PROCEDE: Readonly<Record<MotivoDeNoProcede, (proceso: string) => string>> = {
  'nadie-tiene-nada-que-pedir': () => 'Ningún proceso puede pedir nada: o han terminado o están suspendidos.',
  'hay-un-fallo-en-curso': () => 'Hay un fallo de página a medias: primero hay que terminar de atenderlo.',
  'no-hay-ningun-fallo-en-curso': () => 'No hay ningún fallo de página que atender.',
  'falta-elegir-que-pagina-sale': () => 'Todavía no hay marco para la página: falta elegir cuál sale.',
  'ya-hay-marco-para-la-pagina': () => 'La página ya tiene marco: solo falta traerla.',
  'no-existe-el-proceso': (proceso) => `No hay ningún proceso que se llame ${proceso}.`,
  'el-proceso-esta-suspendido': (proceso) => `El proceso ${proceso} está suspendido y no puede pedir nada.`,
  'el-proceso-ya-esta-suspendido': (proceso) => `El proceso ${proceso} ya estaba suspendido.`,
  'el-proceso-no-esta-suspendido': (proceso) => `El proceso ${proceso} no estaba suspendido.`,
  'pagina-fuera-de-rango': () => `Solo se pueden pedir las páginas de la 0 a la ${PAGINA_MAXIMA}.`,
  'ventana-fuera-de-rango': () => `La ventana tiene que medir entre 1 y ${VENTANA_MAXIMA} peticiones.`,
  'ya-es-esa-ventana': () => 'La ventana ya tenía ese tamaño.',
};

const MOTIVOS: Readonly<
  Record<MotivoDeVictima, (pagina: PaginaNombrada, marco: number, vuelveEn: number | null) => string>
> = {
  'entro-antes': (pagina, marco) => `Sale ${laPagina(pagina)}, del marco ${marco}: es la que entró antes.`,
  'lleva-mas-sin-usarse': (pagina, marco) =>
    `Sale ${laPagina(pagina)}, del marco ${marco}: es la que lleva más tiempo sin usarse.`,
  'tarda-mas-en-volver': (pagina, marco, vuelveEn) =>
    `Sale ${laPagina(pagina)}, del marco ${marco}: de las que hay en memoria, es la que más tarda en volver a pedirse, dentro de ${unaOVarias(vuelveEn ?? 0, 'petición', 'peticiones')}.`,
  'no-vuelve': (pagina, marco) => `Sale ${laPagina(pagina)}, del marco ${marco}: no se va a volver a pedir.`,
  'espera-a-reanudarse': (pagina, marco) =>
    `Sale ${laPagina(pagina)}, del marco ${marco}: no se volverá a pedir mientras ${pagina.proceso} siga suspendido.`,
  'al-azar': (pagina, marco) => `Sale ${laPagina(pagina)}, del marco ${marco}, elegida al azar.`,
  'bit-de-uso-apagado': (pagina, marco) =>
    `${mayuscula(laPagina(pagina))}, en el marco ${marco}, tiene el bit de uso apagado: la manecilla la elige.`,
  'sin-uso-y-limpia': (pagina, marco) =>
    `${mayuscula(laPagina(pagina))}, en el marco ${marco}, ni se ha usado desde la última pasada ni está sucia: la manecilla la elige.`,
  'sin-uso-y-sucia': (pagina, marco) =>
    `${mayuscula(laPagina(pagina))}, en el marco ${marco}, no se ha usado desde la última pasada, aunque está sucia: la manecilla la elige.`,
};

function porQuePasaDeLargo(uso: boolean, sucia: boolean): string {
  if (uso && sucia) return 'se ha usado hace poco y está sucia';
  return uso ? 'se ha usado hace poco' : 'está sucia, y antes se busca una limpia';
}

export function narrar(suceso: SucesoDeReemplazo): Narracion {
  switch (suceso.tipo) {
    case 'acierto': {
      const escribe = suceso.escritura ? ' Se escribe en ella y queda sucia.' : '';
      return {
        texto: `${mayuscula(laPagina(suceso.pagina))} está en el marco ${suceso.marco}: acierto.${escribe}`,
        piezas: [idDeMarco(suceso.marco), 'cuentas', ...suPeticion(suceso.pagina, suceso.orden)],
      };
    }
    case 'fallo': {
      const pagina = mayuscula(laPagina(suceso.pagina));
      const sitio =
        suceso.libre === null
          ? 'No queda ningún marco libre, así que otra página tiene que salir.'
          : `El marco ${suceso.libre} está libre.`;
      return {
        texto: `${pagina} no está en memoria: fallo de página. ${sitio}`,
        piezas: ['cuentas', ...suPeticion(suceso.pagina, suceso.orden)],
      };
    }
    case 'segunda-oportunidad':
      return {
        texto: `${mayuscula(laPagina(suceso.pagina))}, en el marco ${suceso.marco}, tiene el bit de uso encendido: la manecilla se lo apaga y sigue.`,
        piezas: [idDeMarco(suceso.marco)],
      };
    case 'pasa-de-largo':
      return {
        texto: `${mayuscula(laPagina(suceso.pagina))}, en el marco ${suceso.marco}, ${porQuePasaDeLargo(suceso.uso, suceso.sucia)}: la manecilla pasa de largo sin tocar nada.`,
        piezas: suceso.avanza ? ['manecilla'] : [],
      };
    case 'victima':
      return {
        texto: MOTIVOS[suceso.motivo](suceso.pagina, suceso.marco, suceso.vuelveEn),
        piezas: [idDeMarco(suceso.marco)],
      };
    case 'escrita-en-disco':
      return {
        texto: `${mayuscula(laPagina(suceso.pagina))} está sucia: se escribe en el disco antes de dejar libre el marco ${suceso.marco}.`,
        piezas: [idDeMarco(suceso.marco), idDeCopia(suceso.pagina), 'disco', 'cuentas'],
      };
    case 'descartada':
      return {
        texto: descartada(suceso),
        piezas: [
          idDeMarco(suceso.marco),
          ...(suceso.como === 'perdiendo-lo-escrito' ? [idDeCopia(suceso.pagina), 'cuentas'] : []),
        ],
      };
    case 'cargada':
      return {
        texto:
          suceso.desde === 'disco'
            ? `${mayuscula(laPagina(suceso.pagina))} llega del disco al marco ${suceso.marco}${suceso.escritura ? ' y se escribe en ella' : ''}.`
            : `El disco no guarda nada de ${laPagina(suceso.pagina)}: el sistema operativo llena de ceros el marco ${suceso.marco}${suceso.escritura ? ' y después se escribe en ella' : ''}.`,
        piezas: [
          idDeMarco(suceso.marco),
          'cuentas',
          ...(suceso.desde === 'disco' ? ['disco'] : []),
          ...suPeticion(suceso.pagina, suceso.orden),
        ],
      };
    case 'liberada':
      return {
        texto: `${mayuscula(laPagina(suceso.pagina))} no está entre las que ha usado el proceso ${suceso.pagina.proceso} en ${susUltimas(suceso.ventana)}: sale del conjunto de trabajo y deja libre el marco ${suceso.marco}.`,
        piezas: [idDeMarco(suceso.marco), idDeConjunto(suceso.pagina.proceso)],
      };
    case 'suspendido':
      return {
        texto: `El proceso ${suceso.proceso} queda suspendido: no pedirá nada hasta que se reanude.`,
        piezas: [idDeProceso(suceso.proceso)],
      };
    case 'reanudado':
      return {
        texto: `El proceso ${suceso.proceso} puede volver a pedir páginas.`,
        piezas: [idDeProceso(suceso.proceso)],
      };
    case 'ventana':
      return {
        texto: `El conjunto de trabajo de cada proceso se mide ahora en ${susUltimas(suceso.ventana)}.`,
      };
    case 'no-procede':
      return { texto: NO_PROCEDE[suceso.motivo](suceso.proceso ?? '') };
  }
}

function descartada(suceso: SucesoDeReemplazo & { tipo: 'descartada' }): string {
  const pagina = mayuscula(laPagina(suceso.pagina));
  switch (suceso.como) {
    case 'con-copia-en-disco':
      return `${pagina} está limpia: el disco ya tiene una copia igual, así que el marco ${suceso.marco} queda libre sin escribir nada.`;
    case 'sin-nada-escrito':
      return `${pagina} no tiene nada escrito: el marco ${suceso.marco} queda libre y, si se vuelve a pedir, se llenará otra vez de ceros.`;
    case 'perdiendo-lo-escrito':
      return `${pagina} está sucia, pero sale sin escribirse en el disco: lo que se escribió en ella se pierde.`;
  }
}

/** Cómo se lee un momento del reloj de la mesa. */
export const describirMomento = (ns: number): string => duracion(ns);
