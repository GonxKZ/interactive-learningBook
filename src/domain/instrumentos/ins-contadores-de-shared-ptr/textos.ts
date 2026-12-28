/** Lo que se lee al copiar, al soltar y cuando una cuenta llega a cero. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { punteroDe } from './cuentas.ts';
import type { Accion, Cuentas, Estado, IdNodo, Suceso } from './estado.ts';

export const idDePuntero = (id: string): IdPieza => `puntero-${id}`;
export const idDeBloque = (id: IdNodo): IdPieza => `bloque-${id}`;
export const idDeObjeto = (id: IdNodo): IdPieza => `objeto-${id}`;

/** «la textura», «`a`». */
export const elNodo = (id: IdNodo): string => (id === 'textura' ? 'la textura' : `\`${id}\``);
const alNodo = (id: IdNodo): string => (id === 'textura' ? 'de la textura' : `de \`${id}\``);

export const enPlural = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;

const quedan = ({ duenos }: Cuentas): string =>
  duenos === 1 ? 'Queda 1 dueño.' : `Quedan ${duenos} dueños.`;

export function describirAccion(accion: Accion, estado: Estado): string {
  const nombre = (id: string): string => `\`${punteroDe(estado, id)?.nombre ?? id}\``;
  switch (accion.tipo) {
    case 'copiar':
      return `Se copia ${nombre(accion.desde)} en ${nombre(accion.a)}`;
    case 'soltar':
      return `Se suelta ${nombre(accion.cual)}`;
    case 'preguntar':
      return `Se pregunta con ${nombre(accion.con)}`;
    case 'destruir':
      return `Muere ${elNodo(accion.cual)}`;
    case 'devolver':
      return `Se devuelve la memoria ${alNodo(accion.cual)}`;
  }
}

function alMorir({
  nodo,
  suelta,
  devuelve,
  esperan,
  observadores,
}: Extract<Suceso, { tipo: 'destruido' }>): string {
  const lleva =
    suelta === null
      ? ''
      : suelta.clase === 'dueno'
        ? ` Con él se va \`${suelta.nombre}\`, que era dueño ${alNodo(suelta.nodo)}.`
        : ` Con él se va \`${suelta.nombre}\`, que solo miraba.`;
  const suyos = devuelve === null ? '' : ` Se devuelven los ${devuelve} bytes del objeto.`;
  const siguen =
    observadores === 0
      ? ''
      : devuelve === null
        ? ` Su memoria sigue pedida, ${esperan} bytes, porque va con el bloque y al bloque lo mira alguien.`
        : ` Siguen pedidos los ${esperan} del bloque, porque alguien lo mira.`;
  return `Muere ${elNodo(nodo)}.${lleva}${suyos}${siguen}`;
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'copiado':
      return suceso.clase === 'dueno'
        ? `\`${suceso.a} = ${suceso.desde}\`. Ahora hay ${enPlural(suceso.cuentas.duenos, 'dueño', 'dueños')}.`
        : `\`${suceso.a} = ${suceso.desde}\`. \`${suceso.a}\` mira y no cuenta como dueño. Sube el segundo contador, que pasa a ${suceso.cuentas.memoria}.`;
    case 'soltado': {
      const { clase, cuentas } = suceso;
      if (clase === 'observador') {
        return `\`${suceso.cual}.reset()\`. ${cuentas.observadores === 0 ? 'Ya no mira nadie.' : `Miran ${cuentas.observadores}.`}`;
      }
      return `\`${suceso.cual}.reset()\`. ${cuentas.duenos === 0 ? 'Era el último dueño.' : quedan(cuentas)}`;
    }
    case 'contestado':
      return suceso.hay
        ? `\`${suceso.a} = ${suceso.con}.lock()\`. ${suceso.nodo === 'textura' ? 'La textura' : elNodo(suceso.nodo)} sigue viva, y \`${suceso.a}\` es otro dueño.`
        : `\`${suceso.a} = ${suceso.con}.lock()\`. Ya no hay textura, y \`${suceso.a}\` se queda vacío.`;
    case 'destruido':
      return alMorir(suceso);
    case 'devuelto':
      return suceso.soloElBloque
        ? `Se devuelven los ${suceso.bytes} bytes del bloque.`
        : `Se devuelven los ${suceso.bytes} bytes ${alNodo(suceso.nodo)} y su bloque.`;
    case 'no-procede':
      return suceso.motivo;
  }
}

/** El de un miembro se escribe `a->otro`, y en el dibujo se llama `a-otro`. */
const piezaDe = (nombre: string): IdPieza => idDePuntero(nombre.replace('->', '-'));

/** Lo que cambia con cada cosa, y nada más. */
function piezasDe(suceso: Exclude<Suceso, { tipo: 'no-procede' }>): readonly IdPieza[] {
  const suyo = idDeBloque(suceso.nodo);
  switch (suceso.tipo) {
    case 'copiado':
      return [piezaDe(suceso.a), suyo];
    case 'soltado':
      return [piezaDe(suceso.cual), suyo];
    case 'contestado':
      return suceso.hay ? [piezaDe(suceso.a), suyo] : [piezaDe(suceso.con)];
    case 'destruido': {
      const { dentro, suelta, acabado, devuelve } = suceso;
      return [
        idDeObjeto(suceso.nodo),
        ...(acabado ? [suyo] : []),
        ...(dentro === null ? [] : [piezaDe(dentro)]),
        ...(suelta === null ? [] : [idDeBloque(suelta.nodo)]),
        ...(devuelve === null ? [] : ['memoria']),
      ];
    }
    case 'devuelto':
      return [suyo, ...(suceso.soloElBloque ? [] : [idDeObjeto(suceso.nodo)]), 'memoria'];
  }
}

export function narrar(suceso: Suceso): Narracion {
  const texto = contar(suceso);
  if (suceso.tipo === 'no-procede') return { texto };
  return {
    texto,
    categoria: suceso.tipo === 'devuelto' ? 'implementacion' : 'norma',
    piezas: piezasDe(suceso),
  };
}
