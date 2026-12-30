/** Cómo se cuenta lo que pasa en la mesa `sin-cerrojos`. */
import type { Narracion } from '../../nucleo/motor.ts';
import { codigoDelPaso, llamada } from './codigo.ts';
import { operacionDe, pasoDe } from './maquina.ts';
import type { Accion, Compartido, Direccion, Estado, Motivo, Puntero, Sorpresa, Suceso } from './tipos.ts';

export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** «1», «1 y 2», «1, 2 y 3». */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1) ?? '';
  return partes.length < 2 ? ultima : `${partes.slice(0, -1).join(', ')} y ${ultima}`;
}

/** «el hilo 1», «los hilos 1 y 3». */
export const losHilos = (hilos: readonly number[]): string =>
  hilos.length === 1 ? `el hilo ${hilos[0]}` : `los hilos ${enumerar(hilos.map(String))}`;

export const idDeNodo = (direccion: Direccion): string => `nodo-${direccion.toLowerCase()}`;
export const idDeHilo = (hilo: number): string => `hilo-${hilo}`;
const idDeLugar = (donde: Compartido): string => (donde === 'publicado' ? 'cabeza' : donde);

/** «A», «A con el número 2» o «nada». */
export const nombrar = ({ a, cuenta }: Puntero): string => {
  if (a === null) return cuenta === 0 ? 'nada' : `nada, con el número ${cuenta}`;
  return cuenta === 0 ? a : `${a} con el número ${cuenta}`;
};

const LUGARES: Readonly<Record<Compartido, (de: Direccion | null) => string>> = {
  cabeza: () => 'la cabeza',
  final: () => 'el final',
  publicado: () => 'el puntero publicado',
  siguiente: (de) => `el siguiente de ${de ?? ''}`,
};

const AVISOS: Readonly<Record<Sorpresa, string>> = {
  liberado: ' Ese nodo ya está liberado.',
  'es-otro': ' No es el nodo que había cuando cogió el puntero.',
};
const avisar = (sorpresa: Sorpresa | null): string => (sorpresa === null ? '' : AVISOS[sorpresa]);

/** «A en la cabeza», o «que no haya nada en la cabeza». */
const loQueEspera = (esperado: Puntero, lugar: string): string => {
  if (esperado.a !== null) return `${nombrar(esperado)} en ${lugar}`;
  const numero = esperado.cuenta === 0 ? '' : `, con el número ${esperado.cuenta}`;
  return `que no haya nada en ${lugar}${numero}`;
};

/** «encuentra B». Si no hay nodo y se esperaba que no lo hubiera, lo que cambia es el número. */
const loQueEncuentra = (esperado: Puntero, encontrado: Puntero): string => {
  if (encontrado.a !== null) return `encuentra ${nombrar(encontrado)}`;
  return esperado.a === null ? `encuentra el número ${encontrado.cuenta}` : 'no encuentra nada';
};

type Cas = Extract<Suceso, { tipo: 'cas' }>;

function contarCas({ hilo, donde, de, esperado, encontrado, nuevo, acierta, iba, para }: Cas): string {
  const lugar = LUGARES[donde](de);
  if (para === 'ayudar' || para === 'mover-final') {
    if (!acierta) return `El hilo ${hilo} iba a mover el final, pero ya no está en ${nombrar(esperado)}.`;
    return para === 'ayudar'
      ? `El final se había quedado atrás. El hilo ${hilo} lo mueve desde ${nombrar(esperado)} hasta ${nombrar(nuevo)} y vuelve a empezar.`
      : `El hilo ${hilo} mueve el final desde ${nombrar(esperado)} hasta ${nombrar(nuevo)}.`;
  }
  if (!acierta) {
    return `El hilo ${hilo} espera ${loQueEspera(esperado, lugar)} y ${loQueEncuentra(esperado, encontrado)}. No cambia nada y lo intenta otra vez.`;
  }
  const encuentra = esperado.a === null ? 'y así es. Pone' : `encuentra ${nombrar(encontrado)} y pone`;
  const hecho = `El hilo ${hilo} espera ${loQueEspera(esperado, lugar)}, ${encuentra} ${nombrar(nuevo)}.`;
  if (iba === null) return hecho;
  const detras = iba.a === null ? 'detrás de él no había ninguno' : `detrás de él iba ${iba.a}`;
  return `${hecho} La dirección es la misma, pero en ${encontrado.a ?? ''} hay ya otro nodo, y ${detras}.`;
}

function contarPuntero({ hilo, donde, de, ve, sorpresa }: Extract<Suceso, { tipo: 'lee-puntero' }>): string {
  if (donde === 'siguiente') {
    const mira = `El hilo ${hilo} mira detrás de ${de ?? ''} y`;
    return `${mira} ${ve.a === null ? 'no hay ningún nodo' : `ve ${nombrar(ve)}`}.${avisar(sorpresa)}`;
  }
  return ve.a === null
    ? `El hilo ${hilo} lee ${LUGARES[donde](null)} y no hay ningún nodo.`
    : `El hilo ${hilo} lee ${LUGARES[donde](null)}: ${nombrar(ve)}.`;
}

function contarMotivo(hilo: number, motivo: Motivo): string {
  switch (motivo.tipo) {
    case 'no-hay-hilo':
      return `No hay ningún hilo ${hilo}.`;
    case 'terminado':
      return `El hilo ${hilo} ya ha acabado.`;
    case 'roto':
      return `El hilo ${motivo.rotura.hilo} ha seguido un puntero al nodo ${motivo.rotura.direccion}, que estaba liberado. Desde ahí el programa puede hacer cualquier cosa.`;
    case 'nada-que-recoger':
      return motivo.esperan.length === 0
        ? 'No hay nada retirado que se pueda liberar.'
        : `No se puede liberar nada todavía. Lo ${motivo.esperan.length === 1 ? 'impide' : 'impiden'} ${losHilos(motivo.esperan)}.`;
  }
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'crea': {
      const { hilo, direccion, valor, vida } = suceso;
      const usada = vida === 1 ? '' : ' Es una dirección que él mismo había liberado.';
      return `El hilo ${hilo} pide un nodo para el ${valor} y le dan ${direccion}.${usada}`;
    }
    case 'lee-puntero':
      return contarPuntero(suceso);
    case 'lee-valor':
      return `El hilo ${suceso.hilo} lee ${suceso.valor} en ${suceso.direccion}.${avisar(suceso.sorpresa)}`;
    case 'cas':
      return contarCas(suceso);
    case 'escribe-sin-mirar': {
      const { hilo, nuevo, habia, sePierde } = suceso;
      return `El hilo ${hilo} pone ${nombrar(nuevo)} en la cabeza sin mirar qué hay.${sePierde ? ` Estaba ${nombrar(habia)}, y ya no se llega a él.` : ''}`;
    }
    case 'cambia':
      return `El hilo ${suceso.hilo} publica ${nombrar(suceso.nuevo)} y se queda con el anterior, ${nombrar(suceso.habia)}.`;
    case 'anota':
      return suceso.direccion === null
        ? `Detrás no hay ningún nodo, y el hilo ${suceso.hilo} no tiene un segundo que anotar.`
        : `El hilo ${suceso.hilo} anota ${suceso.direccion} en su puntero de peligro.`;
    case 'comprueba': {
      const { hilo, donde, encontrado, sigue } = suceso;
      return sigue
        ? `El hilo ${hilo} vuelve a mirar ${LUGARES[donde](null)}, y sigue siendo ${nombrar(encontrado)}.`
        : `El hilo ${hilo} vuelve a mirar ${LUGARES[donde](null)}, y ${encontrado.a === null ? 'ya no hay nada' : `ahora es ${nombrar(encontrado)}`}. Empieza otra vez.`;
    }
    case 'entra':
      return suceso.epoca === null
        ? `El hilo ${suceso.hilo} avisa de que entra a leer.`
        : `El hilo ${suceso.hilo} entra y anota la época ${suceso.epoca}.`;
    case 'sale':
      return `El hilo ${suceso.hilo} sale. No le queda ningún puntero a mano.`;
    case 'retira':
      return suceso.seLiberara
        ? `El hilo ${suceso.hilo} retira ${suceso.direccion}. Ya no se llega a él desde la estructura, y se liberará cuando no pueda mirarlo nadie.`
        : `El hilo ${suceso.hilo} deja ${suceso.direccion} sin liberar.`;
    case 'libera': {
      const { hilo, direccion, miran } = suceso;
      const aviso =
        miran.length === 0
          ? ''
          : ` ${conMayuscula(losHilos(miran))} ${miran.length === 1 ? 'tiene' : 'tienen'} todavía un puntero a él.`;
      return `Se libera ${direccion}, y su memoria queda en el cajón del hilo ${hilo}.${aviso}`;
    }
    case 'avanza-la-epoca':
      return `No queda dentro nadie de una época anterior a la ${suceso.epoca - 1}. Empieza la ${suceso.epoca}.`;
    case 'devuelve':
      return suceso.resultado === null
        ? `El hilo ${suceso.hilo} responde que no hay nada.`
        : `El hilo ${suceso.hilo} devuelve ${suceso.resultado}.`;
    case 'acaba':
      return `El hilo ${suceso.hilo} ha acabado.`;
    case 'lee-liberado':
      return `El hilo ${suceso.hilo} sigue su puntero al nodo ${suceso.direccion}, que está liberado. Lo que lea puede ser cualquier cosa, y desde aquí C++ no promete nada.`;
    case 'no-procede':
      return contarMotivo(suceso.hilo, suceso.motivo);
  }
}

/** Las piezas de las que habla un suceso: también las que solo se miran. */
function piezasDe(suceso: Suceso): readonly string[] {
  const nodo = (puntero: Puntero): readonly string[] => (puntero.a === null ? [] : [idDeNodo(puntero.a)]);
  switch (suceso.tipo) {
    case 'no-procede':
      return [];
    case 'avanza-la-epoca':
      return ['epoca'];
    case 'crea':
    case 'lee-valor':
    case 'retira':
    case 'lee-liberado':
      return [idDeHilo(suceso.hilo), idDeNodo(suceso.direccion)];
    case 'anota':
      return [idDeHilo(suceso.hilo), ...(suceso.direccion === null ? [] : [idDeNodo(suceso.direccion)])];
    case 'libera':
      return [idDeNodo(suceso.direccion), ...suceso.miran.map(idDeHilo)];
    case 'lee-puntero':
      return [
        idDeHilo(suceso.hilo),
        suceso.de === null ? idDeLugar(suceso.donde) : idDeNodo(suceso.de),
        ...nodo(suceso.ve),
      ];
    case 'cas':
      return [
        idDeHilo(suceso.hilo),
        suceso.de === null ? idDeLugar(suceso.donde) : idDeNodo(suceso.de),
        ...nodo(suceso.acierta ? suceso.nuevo : suceso.encontrado),
      ];
    case 'comprueba':
      return [idDeHilo(suceso.hilo), idDeLugar(suceso.donde), ...nodo(suceso.encontrado)];
    case 'escribe-sin-mirar':
    case 'cambia':
      return [idDeHilo(suceso.hilo), 'cabeza', ...nodo(suceso.nuevo), ...nodo(suceso.habia)];
    case 'entra':
    case 'sale':
    case 'devuelve':
    case 'acaba':
      return [idDeHilo(suceso.hilo)];
  }
}

export function narrar(suceso: Suceso): Narracion {
  const piezas = [...new Set([...piezasDe(suceso), ...(suceso.ademas ?? [])])];
  const texto = contar(suceso);
  return piezas.length === 0 ? { texto } : { texto, piezas };
}

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'recoger') {
    return estado.recuperacion === 'epocas'
      ? 'Pasar de época si se puede, y liberar lo que ya no puede mirar nadie'
      : 'Liberar lo que ya no puede mirar nadie';
  }
  const { hilo } = accion;
  const [operacion, paso] = [operacionDe(estado, hilo), pasoDe(estado, hilo)];
  if (operacion === undefined || paso === null) return `Avanzar el hilo ${hilo}, que no tiene nada que hacer`;
  return `El hilo ${hilo}, en \`${llamada(operacion)}\`: \`${codigoDelPaso(estado, operacion, paso)}\``;
}
