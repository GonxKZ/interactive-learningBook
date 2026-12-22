/** Qué se cuenta de cada suceso y qué piezas señala al contarlo. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { RAIZ, encimaDe, lineaDe, tablaDe } from './arbol.ts';
import type { Piso } from './arbol.ts';
import type { Suceso } from './estado.ts';
import { idDeLinea, idDePagina, idDeTabla } from './identificadores.ts';
import { contar } from './textos.ts';

/** La línea que se mira en un piso al bajar hacia una página. */
const lineaMirada = (pagina: number, piso: Piso): string =>
  idDeLinea(tablaDe(pagina, piso), lineaDe(pagina, piso));

function senaladas(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'empieza':
      return [idDeTabla(tablaDe(suceso.pagina, RAIZ))];
    case 'baja':
      return [lineaMirada(suceso.pagina, encimaDe(suceso.tabla.piso)), idDeTabla(suceso.tabla)];
    case 'crea':
      return [lineaMirada(suceso.pagina, encimaDe(suceso.tabla.piso)), idDeTabla(suceso.tabla), 'cuentas'];
    case 'puesta':
      return [lineaMirada(suceso.pagina, 0), idDePagina(suceso.pagina), 'cuentas'];
    case 'puestas': {
      const { desde, cuantas, salto } = suceso;
      return [...Array.from({ length: cuantas }, (_, i) => idDePagina(desde + i * salto)), 'cuentas'];
    }
    case 'quitada':
      return [idDePagina(suceso.pagina), 'cuentas'];
    case 'no-procede':
      return suceso.motivo === 'ya-esta' ? [idDePagina(suceso.pagina)] : [];
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: senaladas(suceso) });
