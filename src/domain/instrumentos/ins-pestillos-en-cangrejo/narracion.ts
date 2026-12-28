/** Cómo se cuenta lo que hace cada hilo. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { quiere, quienEs } from './hilos.ts';
import type { Accion, Estado, Suceso } from './hilos.ts';
import { conMayuscula, idDeHilo, idDePagina, lasPaginas } from './piezas.ts';

function alCoger({ hilo, pagina, modo, hijo, llena }: Suceso & { readonly tipo: 'coge' }): string {
  const coge = `coge la ${pagina}${modo === 'leer' ? ' para leer' : ', y mientras la tenga no entra nadie más'}.`;
  if (hijo !== null)
    return `${coge} Tiene que ir por la ${hijo}.${llena ? ` La ${pagina} está llena, así que no va a soltar las de arriba.` : ''}`;
  if (!hilo.startsWith('mete') || pagina === 'raíz') return coge;
  return `${coge} ${llena ? 'Está llena, y habrá que partirla.' : 'Le queda sitio.'}`;
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'coge':
      return alCoger(suceso);
    case 'mira':
      return `mira la ${suceso.pagina}. Tiene que ir por la ${suceso.hijo}.`;
    case 'suelta':
      return `suelta ${lasPaginas(suceso.paginas)}.`;
    case 'lee':
      if (suceso.esta) return `lee la ${suceso.pagina}, y la ${suceso.clave} está.`;
      return `lee la ${suceso.pagina}, y la ${suceso.clave} no está.${suceso.deVerdad ? ' Sí que está en el árbol. Se la han llevado a otra hoja mientras bajaba.' : ''}`;
    case 'pasa':
      return `ve que la ${suceso.pagina} solo llega hasta la ${suceso.hasta}. La suelta y pasa a la de su derecha, la ${suceso.derecha}.`;
    case 'mete':
      return `pone la ${suceso.clave} en la ${suceso.pagina}.`;
    case 'crea':
      return `crea la ${suceso.nueva} y copia en ella la mitad de la derecha de la ${suceso.pagina}. Desde arriba todavía no se llega a ella.`;
    case 'recorta':
      return `quita de la ${suceso.pagina} lo que se ha llevado la nueva.`;
    case 'avisa':
      return `apunta en la ${suceso.pagina} que desde la ${suceso.separa} hay que ir a la ${suceso.nueva}.${suceso.seParte ? ' Con esa clave ya no cabe, y también se tiene que partir.' : ''}`;
    case 'otra-vez':
      return `ve que la ${suceso.pagina} está llena. Suelta lo que tiene y empieza otra vez desde la raíz, a lo seguro.`;
    case 'espera':
      return `no puede seguir. La ${suceso.pagina} la tiene otro.`;
    case 'no-procede':
      return 'ya ha acabado.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({
  texto: `${conMayuscula(suceso.quien)} ${contar(suceso)}`,
  piezas: [
    ...suceso.cambian.hilos.map(idDeHilo),
    ...suceso.cambian.paginas.map(idDePagina),
    ...(suceso.tipo === 'crea' ? ['arbol'] : []),
  ],
});

/** Lo que va a hacer el que se elija. */
export function describir({ hilo: cual }: Accion, estado: Estado): string {
  const hilo = estado.hilos.find(({ id }) => id === cual);
  if (hilo === undefined) return 'No hay ningún hilo con ese nombre';
  const quien = conMayuscula(quienEs(hilo));
  const pagina = quiere(estado, hilo);
  if (pagina !== null && !(hilo.fase === 'sube' && hilo.tiene.length > 0))
    return `${quien} coge la ${pagina}`;
  switch (hilo.fase) {
    case 'baja':
      return `${quien} mira la ${hilo.pagina}`;
    case 'suelta-arriba':
      return `${quien} suelta ${estado.protocolo === 'derecha' ? lasPaginas(hilo.tiene) : lasPaginas(hilo.tiene.slice(0, -1))}`;
    case 'lee':
      return `${quien} lee la ${hilo.pagina}`;
    case 'pasa':
      return `${quien} pasa a la de la derecha`;
    case 'mete':
      return `${quien} la pone en la ${hilo.pagina}`;
    case 'crea':
      return `${quien} crea una página para la mitad de la ${hilo.pagina}`;
    case 'recorta':
      return `${quien} recorta la ${hilo.pagina}`;
    case 'avisa':
      return `${quien} avisa a la de arriba`;
    case 'otra-vez':
      return `${quien} empieza otra vez`;
    case 'sube':
    case 'suelta':
      return `${quien} suelta ${lasPaginas(hilo.tiene)}`;
    case 'acabado':
      return `${quien} ya ha acabado`;
  }
}
