/** Lo que se puede tocar: Ana, lo que va por la red y la tienda, con sus butacas y su libreta. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { aSuNombre, IDENTIFICADOR, laDeAna } from './estado.ts';
import type { EnCamino, Entrada, Estado, Paquete } from './estado.ts';

export const idDePaquete = ({ clase, intento }: Paquete): IdPieza => `red/${clase}-${intento}`;
export const idDeButaca = (butaca: number): IdPieza => `tienda/butaca-${butaca}`;

export const nombreDe = ({ clase, intento }: Paquete): string =>
  clase === 'peticion' ? `la petición ${intento}` : `la respuesta a la ${intento}`;
const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;
export const laEntrada = ({ butaca, estado }: Entrada): string => `la butaca ${butaca}, ${estado}`;
const entradas = (cuantas: number): string => (cuantas === 1 ? '1 entrada' : `${cuantas} entradas`);

export const piezas = (): readonly IdPieza[] => ['ana', 'red', 'tienda'];

/** Lo que cree Ana, con lo que le han contestado hasta ahora. */
export function comoEstaAna(estado: Estado): string {
  const { pedidas, sabe } = estado;
  const suya = laDeAna(estado);
  const devuelta = sabe.find((una) => una.estado === 'devuelta');
  if (suya !== undefined)
    return devuelta === undefined ? `tiene la butaca ${suya.butaca}` : `le dicen que tiene la ${suya.butaca}`;
  if (devuelta !== undefined) return `ha devuelto la butaca ${devuelta.butaca}`;
  return pedidas === 0 ? 'quiere una entrada' : 'espera respuesta';
}

function deAna(estado: Estado): PiezaViva {
  const enTienda = aSuNombre(estado);
  const segunElla = laDeAna(estado) === undefined ? 0 : 1;
  return {
    id: 'ana',
    padre: null,
    nombre: 'Ana',
    valor: comoEstaAna(estado),
    explicacion:
      enTienda > segunElla
        ? `La tienda tiene ${entradas(enTienda)} a su nombre, y ella no lo sabe.`
        : 'Solo sabe lo que le contestan. Si no le llega nada, no puede distinguir si se ha perdido la petición o la respuesta.',
    cifras: [{ nombre: 'Veces que la ha pedido', valor: String(estado.pedidas), categoria: 'observacion' }],
    partes: [],
    relaciones: [],
  };
}

function delPaquete({ conIdentificador }: Estado, { paquete, dice }: EnCamino): PiezaViva {
  const base = {
    id: idDePaquete(paquete),
    padre: 'red',
    nombre: conMayuscula(nombreDe(paquete)),
    partes: [],
  };
  return dice === null
    ? {
        ...base,
        valor: conIdentificador ? `quiero una entrada, ${IDENTIFICADOR}` : 'quiero una entrada',
        explicacion: conIdentificador
          ? 'Todas las de esta compra llevan el mismo identificador, y así se ve que son la misma.'
          : 'Es igual que las demás. Quien la reciba no puede saber si es otra compra o la misma otra vez.',
        relaciones: [{ tipo: 'alimenta', hacia: 'tienda', explicacion: 'Va hacia la tienda.' }],
      }
    : {
        ...base,
        valor: laEntrada(dice),
        explicacion: 'Dice cómo estaba esa entrada cuando la tienda contestó.',
        relaciones: [{ tipo: 'alimenta', hacia: 'ana', explicacion: 'Vuelve a quien la pidió.' }],
      };
}

export function paraAna(estado: Estado): string {
  const vendidas = aSuNombre(estado);
  return vendidas === 0 ? 'ninguna entrada para Ana' : `${entradas(vendidas)} para Ana`;
}

function deLaTienda(estado: Estado): PiezaViva {
  return {
    id: 'tienda',
    padre: null,
    nombre: 'La tienda',
    valor: paraAna(estado),
    explicacion: estado.conIdentificador
      ? 'Al llegar una petición mira si su identificador está en la libreta. Si está, contesta con lo que haya de esa butaca.'
      : 'No tiene con qué comparar, así que cada petición que llega es una compra.',
    partes: [
      ...estado.entradas.map(({ butaca }) => idDeButaca(butaca)),
      ...(estado.conIdentificador ? ['tienda/libreta'] : []),
    ],
    relaciones: [],
  };
}

function deLaButaca({ butaca, estado }: Entrada): PiezaViva {
  return {
    id: idDeButaca(butaca),
    padre: 'tienda',
    nombre: `La butaca ${butaca}`,
    valor: `de Ana, ${estado}`,
    explicacion:
      estado === 'vendida'
        ? 'Está cobrada, y nadie más puede comprarla.'
        : 'No se borra. Se apunta que ya no vale, para poder contestar a quien pregunte por ella.',
    partes: [],
    relaciones: [],
  };
}

function deLaLibreta({ apuntada, olvidada }: Estado): PiezaViva {
  return {
    id: 'tienda/libreta',
    padre: 'tienda',
    nombre: 'La libreta de identificadores',
    valor:
      apuntada !== null
        ? `${IDENTIFICADOR} es la butaca ${apuntada}`
        : olvidada
          ? 'ya no tiene ninguno'
          : 'vacía',
    explicacion: olvidada
      ? 'Lo ha tirado. Si llega otra petición con ese identificador, le parecerá nueva.'
      : 'Se escribe a la vez que se vende, para que no pueda quedar una cosa sin la otra.',
    termino: 'operacion-idempotente',
    partes: [],
    relaciones:
      apuntada === null
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: idDeButaca(apuntada),
              explicacion: 'Es la que se vendió con ese identificador.',
            },
          ],
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'ana') return deAna(estado);
  if (id === 'tienda') return deLaTienda(estado);
  if (id === 'tienda/libreta') return estado.conIdentificador ? deLaLibreta(estado) : null;
  if (id === 'red')
    return {
      id,
      padre: null,
      nombre: 'La red',
      valor:
        estado.enCamino.length === 0
          ? 'nada en camino'
          : estado.enCamino.length === 1
            ? '1 paquete en camino'
            : `${estado.enCamino.length} paquetes en camino`,
      explicacion: 'Cada paquete llega cuando le toca. El que salió antes puede llegar después.',
      partes: estado.enCamino.map(({ paquete }) => idDePaquete(paquete)),
      relaciones: [],
    };
  const suyo = estado.enCamino.find(({ paquete }) => idDePaquete(paquete) === id);
  if (suyo !== undefined) return delPaquete(estado, suyo);
  const entrada = estado.entradas.find(({ butaca }) => idDeButaca(butaca) === id);
  return entrada === undefined ? null : deLaButaca(entrada);
}
