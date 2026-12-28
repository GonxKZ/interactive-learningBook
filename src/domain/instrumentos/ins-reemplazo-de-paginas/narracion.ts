/** Cómo se cuenta cada petición. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Peticion } from './peticiones.ts';
import { cuantas, idDePagina, idEnElDisco } from './piezas.ts';
import type { Accion, Estado, Pagina, Politica, Suceso } from './reserva.ts';

function alEstar({ pagina, politica, pasaAFija }: Suceso & { readonly tipo: 'estaba' }): string {
  const esta = `La ${pagina} ya está en la memoria.`;
  switch (politica) {
    case 'lru':
      return `${esta} Pasa a ser la última en irse.`;
    case 'clock':
      return `${esta} Se le pone la marca, y no se mueve nada más.`;
    case 'lru2':
    case 'lru2-recuerda':
      return `${esta} Con este uso, el que cuenta para echarla es el anterior.`;
    case 'dos-listas':
      return pasaAFija
        ? `${esta} Se ha pedido otra vez estando de paso, así que se queda.`
        : `${esta} Pasa a ser la última de las que se quedan.`;
  }
}

/** Por qué le toca a esa. */
function porQueEsa({ pagina, penultimo, marcada }: Pagina, politica: Politica, marcas: number): string {
  switch (politica) {
    case 'lru':
      return `Se va la ${pagina}, que es la que lleva más tiempo sin usarse.`;
    case 'clock':
      if (marcada)
        return `La manecilla quita las ${marcas} marcas, da la vuelta entera y echa a la ${pagina}.`;
      return marcas === 0
        ? `La manecilla está en la ${pagina}, que no tiene marca, y la echa.`
        : `La manecilla quita ${cuantas(marcas, 'marca', 'marcas')} y echa a la ${pagina}, que no la tiene.`;
    case 'lru2':
    case 'lru2-recuerda':
      return penultimo === null
        ? `Se va la ${pagina}, que solo se ha usado una vez.`
        : `Todas se han usado dos veces. Se va la ${pagina}, que tiene el penúltimo uso más viejo.`;
    case 'dos-listas':
      return `Se va la ${pagina}, la más vieja de las que están de paso.`;
  }
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'estaba':
      return alEstar(suceso);
    case 'entra':
      return `La ${suceso.pagina} no está. Se lee del disco y ocupa un marco libre${suceso.libres === 0 ? ', que era el último' : ''}.${suceso.recordada ? ' Se acuerda de ella, y no la trata como nueva.' : ''}`;
    case 'echa':
      return `La ${suceso.pagina} no está, y no hay ningún marco libre. ${porQueEsa(suceso.sale, suceso.politica, suceso.marcas)}${suceso.recordada ? ` De la ${suceso.pagina} se acuerda, y no la trata como nueva.` : ''}`;
    case 'aparte':
      return suceso.leida
        ? `El informe lee la ${suceso.pagina} en uno de sus ${suceso.suyos} marcos. Los demás ni se enteran.`
        : `La ${suceso.pagina} ya estaba en la memoria, y el informe la lee ahí.`;
    case 'no-existe':
      return `El archivo no tiene ninguna página ${suceso.pagina}.`;
    case 'nada-que-pedir':
      return 'No queda nada por pedir.';
  }
}

/** Lo que cambia con cada cosa, sin contar las páginas que se mueven en la cola. */
function cambian(suceso: Suceso): readonly IdPieza[] {
  const siempre = ['peticion', 'cuentas'];
  switch (suceso.tipo) {
    case 'estaba':
      return [idDePagina(suceso.pagina), ...siempre];
    case 'entra':
      return [idDePagina(suceso.pagina), 'marcos', 'disco', ...siempre];
    case 'echa':
      return [idDePagina(suceso.pagina), 'marcos', 'disco', ...siempre];
    case 'aparte':
      return ['suyos', 'disco', ...siempre];
    case 'no-existe':
    case 'nada-que-pedir':
      return [];
  }
}

export const narrar = (suceso: Suceso): Narracion => ({
  texto: contar(suceso),
  piezas: [...cambian(suceso), ...suceso.seMueven.map(idDePagina), ...suceso.delDisco.map(idEnElDisco)],
});

const deLaPeticion = ({ pagina, de }: Peticion): string =>
  de === 'informe' ? `El informe pide la ${pagina}` : `Una lista pide la ${pagina}`;

export function describir(accion: Accion, { pendientes: [peticion] }: Estado): string {
  if (accion.tipo === 'pide') return deLaPeticion({ pagina: accion.pagina, de: 'listas' });
  return peticion === undefined ? 'No queda nada por pedir' : deLaPeticion(peticion);
}
