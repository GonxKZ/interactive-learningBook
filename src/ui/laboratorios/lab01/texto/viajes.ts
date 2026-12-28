/** Qué trozos de letra se mueven en cada paso, y de dónde a dónde. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDeTexto, SucesoDeTexto } from '#dominio/laboratorios/lab01/texto/estado.ts';
import { motorDeTexto } from '#dominio/laboratorios/lab01/texto/motor.ts';
import { codigoDe, dibujoDe, partir } from '#dominio/laboratorios/lab01/texto/textos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { conQueSeMiran } from './reparto.ts';

interface PasoDado {
  readonly sucesos: readonly SucesoDeTexto[];
  readonly anterior: EstadoDeTexto;
  readonly estado: EstadoDeTexto;
}

/** Con más a la vez no se distinguiría cuál es cuál. */
const A_LA_VEZ = 8;

const enHex = (byte: number): string => byte.toString(16).padStart(2, '0');

/** Lo que lleva un byte de su letra y dónde está escrito: sus bits en UTF-8, o el byte entero en las demás. */
function loQueLleva(estado: EstadoDeTexto, byte: number, numero: number): readonly [IdPieza, string] {
  const id: IdPieza = `bytes/byte-${String(numero)}`;
  if (conQueSeMiran(estado) !== 'utf-8') return [id, enHex(byte)];
  const { marca, carga } = partir(byte);
  return carga === '' ? [`${id}/marca`, marca] : [`${id}/carga`, carga];
}

/** El tramo de cada uno, si en un paso van varios seguidos. */
const porTurno = (cual: number, cuantos: number, desde = 0, hasta = 1): readonly [number, number] => {
  const largo = (hasta - desde) / cuantos;
  return [desde + largo * cual, desde + largo * (cual + 1)];
};

export function viajes({ sucesos, anterior, estado }: PasoDado): readonly Viaje[] {
  const todos = sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'punto-escrito': {
        const punto: IdPieza = `texto/punto-${String(anterior.hechos + 1)}`;
        return suceso.bytes.map((byte, lugar) => {
          const [hacia, que] = loQueLleva(estado, byte, suceso.en + lugar);
          return { desde: punto, hacia, que, tramo: porTurno(lugar, suceso.bytes.length) };
        });
      }
      case 'byte-leido': {
        const { bytes, en, sale, repite, lector } = suceso;
        const aLaBandeja: IdPieza =
          sale === null || lector.faltan > 0
            ? 'lector/lleva'
            : `lector/trozo-${String(estado.leidos.length)}`;
        // El que no era de esta letra se queda donde está: lo que sale son los que había a medias.
        if (repite) return [];
        return bytes.map((byte, lugar) => {
          const [desde, que] = loQueLleva(estado, byte, en + lugar);
          return { desde, hacia: aLaBandeja, que, tramo: porTurno(lugar, bytes.length, 0, 0.6) };
        });
      }
      case 'leido':
        return suceso.texto.slice(0, A_LA_VEZ).map((punto, cual) => ({
          desde: `lector/trozo-${String(cual + 1)}`,
          hacia: `texto/punto-${String(cual + 1)}`,
          que: dibujoDe(punto) ?? codigoDe(punto),
          tramo: [0.6, 1],
        }));
      case 'desde-el-principio':
      case 'linea-cambiada':
      case 'entrada-cambiada':
      case 'bit-cambiado':
      case 'escrito':
      case 'cortado':
      case 'normalizado':
      case 'parado':
      case 'se-acaban':
      case 'no-procede':
        return [];
    }
  });
  // La primera vez que se lee no hay bandeja de donde salga nada.
  return todos.filter(
    ({ desde, hacia }) =>
      motorDeTexto.examinar(anterior, desde) !== null && motorDeTexto.examinar(estado, hacia) !== null,
  );
}
