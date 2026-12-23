/** Qué se cuenta de cada suceso y qué piezas señala al contarlo. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { PISOS, encimaDe, lineaDe, mismaTabla, tablaDe } from './arbol.ts';
import type { Piso } from './arbol.ts';
import type { Suceso } from './estado.ts';
import {
  LAS_PAGINAS,
  LA_QUE_ENTRA,
  idDeLinea,
  idDeNumero,
  idDePagina,
  idDePiso,
  idDeTabla,
} from './identificadores.ts';
import { contar } from './textos.ts';

/** La línea que se mira en un piso al bajar hacia una página. */
const lineaMirada = (pagina: number, piso: Piso): string =>
  idDeLinea(tablaDe(pagina, piso), lineaDe(pagina, piso));

function senaladas(suceso: Suceso): readonly string[] {
  switch (suceso.tipo) {
    case 'empieza':
      return [LA_QUE_ENTRA, ...PISOS.toReversed().map(idDeNumero)];
    case 'baja':
    case 'crea': {
      const { pagina, tabla, tipo } = suceso;
      const encima = encimaDe(tabla.piso);
      const numeros = [idDeNumero(encima), idDeNumero(tabla.piso)];
      const camino = [LA_QUE_ENTRA, ...numeros, lineaMirada(pagina, encima), idDeTabla(tabla)];
      return tipo === 'crea' ? [...camino, 'cuentas'] : camino;
    }
    case 'puesta':
      return [lineaMirada(suceso.pagina, 0), idDePagina(suceso.pagina), 'cuentas'];
    case 'puestas': {
      const { desde, cuantas, salto } = suceso;
      if (cuantas === 1) return [idDePagina(desde), 'cuentas'];
      const unaSola = mismaTabla(tablaDe(desde, 0), tablaDe(desde + (cuantas - 1) * salto, 0));
      return [...(unaSola ? [] : [idDePiso(0)]), LAS_PAGINAS, 'cuentas'];
    }
    case 'quitada':
      return [idDePagina(suceso.pagina), 'cuentas'];
    case 'no-procede':
      return suceso.motivo === 'ya-esta' ? [idDePagina(suceso.pagina)] : [];
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: senaladas(suceso) });
