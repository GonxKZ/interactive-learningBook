/** Lo que se cuenta de cada lectura y de cada viaje. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { largoDeLinea } from './motor.ts';
import type { Accion, Bloque, Estado, Recorrido, Suceso } from './motor.ts';

const cuantos = (n: number, uno: string, varios: string): string => `${String(n)} ${n === 1 ? uno : varios}`;

const viajes = (n: number): string => cuantos(n, 'viaje', 'viajes');

const nombreDeLinea = (recorrido: Exclude<Recorrido, 'barajado'>, numero: number): string =>
  `la ${recorrido === 'por-filas' ? 'fila' : 'columna'} ${String(numero)}`;

const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const datos = ({ desde, hasta }: Bloque): string =>
  desde === hasta ? `el dato ${String(desde)}` : `los datos del ${String(desde)} al ${String(hasta)}`;

function viaje({ dato, bloque, olvidado, antes }: Extract<Suceso, { tipo: 'viaje' }>): string {
  const lugar = `El dato ${String(dato)} está en el bloque ${String(bloque.numero)}, que no`;
  if (antes !== null) {
    const previas = antes === 1 ? 'una lectura' : cuantos(antes, 'lectura', 'lecturas');
    const hace = antes === 0 ? 'Hace falta un viaje.' : `Después de ${previas} gratis hace falta un viaje.`;
    return `${hace} ${lugar} estaba cerca.`;
  }
  return olvidado === null
    ? `${lugar} está cerca. Se va a por él y vuelve con ${datos(bloque)}.`
    : `${lugar} está cerca. Se va a por él, y para hacerle sitio se olvida el bloque ${String(olvidado)}.`;
}

function linea(suceso: Extract<Suceso, { tipo: 'linea' }>): string {
  const { recorrido, numero, entera, gratis } = suceso;
  const lecturas = suceso.viajes + gratis;
  const que =
    recorrido === 'barajado'
      ? { nombre: lecturas === 1 ? 'este dato' : `estos ${String(lecturas)} datos`, varios: lecturas > 1 }
      : {
          nombre: `${entera ? '' : 'lo que quedaba de '}${nombreDeLinea(recorrido, numero)}`,
          varios: false,
        };
  const ha = `${conMayuscula(que.nombre)} ${que.varios ? '' : 'no '}`;
  if (suceso.viajes === 0) return `${que.varios ? `${ha}no han` : `${ha}ha`} costado ningún viaje.`;
  const coste = `${conMayuscula(que.nombre)} ${que.varios ? 'han' : 'ha'} costado ${viajes(suceso.viajes)}.`;
  if (gratis === 0) return `${coste} No ha habido ninguna lectura gratis.`;
  return `${coste} ${gratis === 1 ? 'La otra lectura' : `Las otras ${String(gratis)} lecturas`}, gratis.`;
}

function texto(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'viaje':
      return viaje(suceso);
    case 'gratis':
      return `El dato ${String(suceso.dato)} está en el bloque ${String(suceso.bloque)}, que ya está cerca. Sale gratis.`;
    case 'resto-gratis':
      return suceso.lecturas === 1
        ? 'La lectura que quedaba ha salido gratis.'
        : `Las ${String(suceso.lecturas)} lecturas que quedaban han salido gratis.`;
    case 'linea':
      return linea(suceso);
    case 'nada-que-leer':
      return suceso.datos === 1
        ? 'Ya se ha leído el único dato que hay.'
        : `Ya se han leído los ${String(suceso.datos)} datos.`;
  }
}

/** Las piezas que cambian a la vista. De un avance largo basta con la cuenta. */
function afecta(suceso: Suceso): readonly IdPieza[] {
  if (suceso.tipo === 'gratis') {
    const numero = String(suceso.bloque);
    return [`lejos/${numero}/${String(suceso.dato)}`, `cerca/${numero}`, 'cuenta'];
  }
  if (suceso.tipo !== 'viaje' || suceso.antes !== null) return ['cuenta'];
  const { dato, bloque, olvidado } = suceso;
  const numero = String(bloque.numero);
  return [
    `lejos/${numero}/${String(dato)}`,
    `cerca/${numero}`,
    ...(olvidado === null ? [] : [`cerca/${String(olvidado)}`]),
    'cerca',
    `lejos/${numero}`,
    'cuenta',
  ];
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: texto(suceso), piezas: afecta(suceso) });

export function describir({ tipo }: Accion, { configuracion, orden, hechas }: Estado): string {
  const dato = orden[hechas];
  if (dato === undefined) return 'No queda ningún dato por leer';
  if (tipo === 'leer') return `Leer el dato ${String(dato)}`;
  if (tipo === 'hasta-el-viaje') return 'Leer hasta que haga falta un viaje';
  const largo = largoDeLinea(configuracion);
  if (configuracion.recorrido === 'barajado') {
    return `Leer ${cuantos(Math.min(largo - (hechas % largo), orden.length - hechas), 'dato', 'datos')}`;
  }
  return `Leer ${nombreDeLinea(configuracion.recorrido, Math.floor(hechas / largo))}`;
}
