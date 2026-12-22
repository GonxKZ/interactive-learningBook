/** Qué se cuenta de cada suceso y qué piezas señala al contarlo. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Suceso } from './estado.ts';
import { idDeTabla, idDeZona, idDelTrozo, idEnLaTabla } from './identificadores.ts';
import { LINEAS } from './reparto.ts';
import type { Traduccion } from './reparto.ts';
import { contar } from './textos.ts';

/** La parte de la tabla que se mira para un trozo. Si no tiene ninguna, la tabla entera. */
function loQueSeMira(programa: string, trozo: Traduccion['trozo'], deUnaBase: 'base' | 'limite'): string {
  if (trozo === null) return idDeTabla(programa);
  if (typeof trozo === 'number' && trozo >= LINEAS) return idDeTabla(programa);
  return idEnLaTabla(programa, trozo === 'espacio' ? deUnaBase : trozo);
}

function dondeCae({ trozo, cae }: Extract<Suceso, { tipo: 'llega' }>): string {
  if (cae === null || trozo === null) return 'ram';
  return cae === 'sistema' ? cae : idDelTrozo(cae, trozo);
}

function senaladas(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'empieza':
      return [suceso.programa];
    case 'coloca': {
      const { programa, tramo, paginas } = suceso;
      return paginas.length === 0
        ? [idDeZona({ programa, tramo, pagina: null })]
        : paginas.map((pagina) => idDeZona({ programa, tramo, pagina }));
    }
    case 'cargado':
      return [suceso.programa, idDeTabla(suceso.programa)];
    case 'no-cabe':
    case 'faltan-marcos':
    case 'descarga':
      return [suceso.programa, 'ram'];
    case 'pide':
      return [suceso.programa, 'acceso', 'mmu'];
    case 'elige':
    case 'pasa':
      return ['acceso', loQueSeMira(suceso.programa, suceso.trozo, 'limite')];
    case 'excepcion':
      return [
        'acceso',
        loQueSeMira(suceso.programa, suceso.trozo, suceso.fallo === 'fuera-de-la-ram' ? 'base' : 'limite'),
      ];
    case 'llega':
      return ['acceso', loQueSeMira(suceso.programa, suceso.trozo, 'base'), dondeCae(suceso)];
    case 'muda':
      return [
        idDeZona({ programa: suceso.programa, tramo: 'espacio', pagina: null }),
        idEnLaTabla(suceso.programa, 'base'),
      ];
    case 'baja': {
      const { programa, tramo } = suceso;
      return [
        idDeZona({ programa, tramo, pagina: null }),
        idEnLaTabla(programa, tramo === 'espacio' ? 'base' : tramo),
      ];
    }
    case 'compactado':
      return ['ram'];
    case 'no-procede':
      return suceso.programa === null || suceso.motivo === 'no-existe' ? [] : [suceso.programa];
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: senaladas(suceso) });
