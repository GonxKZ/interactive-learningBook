/** Cómo se cuenta cada paso de los dos hilos, antes de darlo y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Hecho, Suceso } from './motor.ts';
import { BLOQUES_POR_TROZO } from './reparto.ts';
import type { Reparto } from './reparto.ts';

const CON_LETRA = ['ningún', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];

/** «un bloque», «cuatro bloques», «12 trozos». */
export const cuantos = (numero: number, cosa: string): string =>
  `${CON_LETRA[numero] ?? String(numero)} ${cosa}${numero < 2 ? '' : 's'}`;

export const COMO_REPARTE: Readonly<Record<Reparto, string>> = {
  'se-lo-queda': 'cada hilo se queda lo que libera',
  'a-su-dueno': 'cada bloque vuelve al hilo que lo pidió',
  hoard: 'Hoard',
};

export function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'pedir':
      return `El hilo ${accion.hilo} pide ${cuantos(accion.cuantos, 'bloque')}`;
    case 'liberar':
      return `El hilo ${accion.hilo} libera \`${accion.objeto}\``;
    case 'liberar-todos':
      return `El hilo ${accion.hilo} libera todos los bloques en uso`;
    case 'elegir':
      return `Se vacía todo y se empieza otra vez con este reparto: ${COMO_REPARTE[accion.reparto]}`;
  }
}

const FILA = new Intl.ListFormat('es');
const enFila = (objetos: readonly string[]): string => FILA.format(objetos.map((objeto) => `\`${objeto}\``));

function alLiberar({ hilo, objetos, destino, amo }: Hecho & { tipo: 'libera' }): string {
  const uno = objetos.length === 1;
  const quien = `El hilo ${hilo} libera ${enFila(objetos)}`;
  switch (destino) {
    case 'lista':
      return `${quien} y ${uno ? 'lo' : 'los'} pone en su propia lista.`;
    case 'buzon':
      return `${quien} y ${uno ? 'lo' : 'los'} deja en el buzón del hilo ${amo ?? hilo}, que es quien ${uno ? 'lo' : 'los'} pidió.`;
    case 'trozo':
      return `${quien}, y ${uno ? 'su bloque queda libre en el trozo del que salió' : 'cada bloque queda libre en el trozo del que salió'}.`;
  }
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'entrega':
      return hecho.objetos.length === 1
        ? `El hilo ${hecho.hilo} tiene un bloque libre a mano, y ahí va ${enFila(hecho.objetos)}.`
        : `El hilo ${hecho.hilo} tiene bloques libres a mano, y ahí van ${enFila(hecho.objetos)}.`;
    case 'trozo-nuevo':
      return `El hilo ${hecho.hilo} no encuentra ningún bloque libre. Le pide al sistema otro trozo, el ${hecho.trozo}.`;
    case 'recoge':
      return `El hilo ${hecho.hilo} se ha quedado sin bloques en su lista. Mira el buzón y se lleva de una vez ${hecho.cuantos === 1 ? 'el que hay' : `los ${cuantos(hecho.cuantos, 'bloque')} que hay`}.`;
    case 'del-global':
      return `En los trozos del hilo ${hecho.hilo} no queda sitio, y en el montón global sí. El trozo ${hecho.trozo} pasa a ser suyo.`;
    case 'libera':
      return alLiberar(hecho);
    case 'al-global':
      return `El montón del hilo ${hecho.hilo} tiene demasiado sin usar, y su trozo más vacío, el ${hecho.trozo}, se va al global${hecho.vivos === 0 ? '' : ` con ${cuantos(hecho.vivos, 'objeto')} dentro`}.`;
    case 'elige':
      return `Todo vacío. Ahora el reparto es este: ${COMO_REPARTE[hecho.reparto]}.`;
    case 'sin-sitio':
      return `El hilo ${hecho.hilo} necesita otro trozo y en el dibujo no caben más. Un programa de verdad seguiría pidiendo.`;
    case 'no-existe':
      return `No hay ningún objeto que se llame \`${hecho.objeto}\`.`;
    case 'cantidad-imposible':
      return `Aquí se piden de 1 a ${BLOQUES_POR_TROZO} bloques cada vez.`;
    case 'nada-que-liberar':
      return 'No hay ningún bloque en uso que liberar.';
    case 'ya-elegido':
      return 'Ya se reparte así, y no hay nada que vaciar.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
