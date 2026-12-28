/** Lo que el lector puede señalar: cada trozo del mensaje y lo que sale al leerlo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { campoDe, enNumero } from './mensajes.ts';
import type { Trozo } from './mensajes.ts';
import { lecturas } from './motor.ts';
import type { Estado } from './motor.ts';
import { conDe, conMayuscula, enHexadecimal, escrito } from './relato.ts';

export const idDe = (desde: number): IdPieza => `trozo/${String(desde)}`;

export const piezas = ({ trozos }: Estado): readonly IdPieza[] => [
  ...trozos.map(({ desde }) => idDe(desde)),
  'sale',
];

interface Dicho {
  readonly nombre: string;
  readonly explicacion: string;
}

/** Los que son de un campo. */
function deUnCampo(
  { papel, bytes, campo }: Trozo & { readonly campo: NonNullable<Trozo['campo']> },
  capn: boolean,
): Dicho {
  const { nombre, clase } = campoDe(campo);
  if (papel === 'puesto') {
    const donde = enNumero(bytes);
    return {
      nombre: `El puesto ${conDe(nombre)}`,
      explicacion:
        donde === 0
          ? 'Un 0 dice que no está. Vale lo que diga el esquema.'
          : `Dice que está a ${String(donde)} bytes del principio de la tabla.`,
    };
  }
  return {
    nombre: conMayuscula(nombre),
    explicacion:
      capn && campo === 'masa'
        ? 'Está combinada con el 1 del esquema mediante un XOR. Si vale 1, salen cuatro ceros.'
        : `Vale ${escrito(campo, enNumero(bytes, clase))}. Va con el byte de menos peso delante.`,
  };
}

function dicho(trozo: Trozo, capn: boolean): Dicho {
  const { papel, bytes, campo } = trozo;
  if (campo !== null) return deUnCampo({ ...trozo, campo }, capn);
  const dice = String(enNumero(bytes));
  switch (papel) {
    case 'raiz':
      return {
        nombre: 'Dónde está la tabla',
        explicacion: `Empieza ${dice} bytes más allá, contados desde aquí.`,
      };
    case 'largo-de-la-lista':
      return {
        nombre: 'Lo que mide la lista',
        explicacion: `Son ${dice} bytes desde aquí. Un campo con el puesto más allá no está en el mensaje.`,
      };
    case 'largo-de-la-tabla':
      return {
        nombre: 'Lo que mide la tabla',
        explicacion: `Son ${dice} bytes, con los cuatro del principio.`,
      };
    case 'a-la-lista':
      return {
        nombre: 'El principio de la tabla',
        explicacion: `Dice que su lista empieza ${dice} bytes antes. Es la única distancia que va hacia atrás.`,
      };
    case 'segmentos':
      return { nombre: 'Cuántos segmentos hay', explicacion: 'Pone uno menos de los que hay. Aquí hay uno.' };
    case 'palabras':
      return { nombre: 'Lo que mide el segmento', explicacion: `Son ${dice} palabras de 8 bytes.` };
    case 'puntero':
      return {
        nombre: 'Adónde lleva el puntero',
        explicacion:
          'Los dos bits de abajo dicen que es una estructura. Los otros 30, que no hay que saltar ninguna palabra: empieza donde acaba el puntero.',
      };
    case 'datos':
      return {
        nombre: 'Palabras de datos',
        explicacion: `Los campos ocupan ${dice} palabras. Uno que cayera más allá no estaría en el mensaje.`,
      };
    case 'punteros':
      return { nombre: 'Punteros', explicacion: 'Esta estructura no lleva ninguno.' };
    // Los de un campo ya han salido arriba.
    case 'puesto':
    case 'valor':
    case 'relleno':
      return capn
        ? {
            nombre: 'El hueco del final',
            explicacion: 'Completa la última palabra. Es donde un esquema más nuevo pone la masa.',
          }
        : { nombre: 'Relleno', explicacion: 'Está para que la tabla empiece en un múltiplo de 4.' };
  }
}

function sale({ configuracion: { campo }, sale: suyo }: Estado): PiezaViva {
  const { nombre } = campoDe(campo);
  const noEstaba = suyo?.porque === 'no-llega-la-lista' || suyo?.porque === 'cero-en-la-lista';
  return {
    id: 'sale',
    padre: null,
    nombre: conMayuscula(nombre),
    valor: suyo === null ? 'sin leer' : `${escrito(campo, suyo.valor)}${noEstaba ? ', del esquema' : ''}`,
    explicacion:
      suyo === null
        ? 'Sale en cuanto se sabe, aunque sea porque no está.'
        : noEstaba
          ? 'No está en el mensaje, y se da lo que dice el esquema.'
          : suyo.porque === 'no-se-nota'
            ? 'Sale de cuatro ceros. Con ellos no se sabe si alguien puso un 1 o si no la puso nadie.'
            : 'Es lo que hay en el mensaje.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'sale') return sale(estado);
  const trozo = estado.trozos.find(({ desde }) => idDe(desde) === id);
  if (trozo === undefined) return null;
  const saltos = lecturas(estado).flatMap((una) => una.saltos);
  return {
    id,
    padre: null,
    valor: enHexadecimal(trozo.bytes),
    ...dicho(trozo, estado.configuracion.formato === 'capn'),
    cifras: [{ nombre: 'Empieza en el byte', valor: String(trozo.desde), categoria: 'implementacion' }],
    partes: [],
    relaciones: saltos
      .filter(({ desde }) => desde === trozo.desde)
      .map(({ hasta, segun }) => ({
        tipo: 'apunta',
        hacia: idDe(hasta),
        explicacion:
          segun === 'mensaje' ? 'La distancia está escrita en el mensaje.' : 'La distancia la da el esquema.',
      })),
  };
}
