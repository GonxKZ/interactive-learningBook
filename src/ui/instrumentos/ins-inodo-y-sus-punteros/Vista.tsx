/**
 * El inodo y el camino hasta un byte. Cada puntero que se sigue se abre en abanico, porque en el sitio de un número cabe
 * un bloque entero: así se ve por qué con tres números más se llega a archivos tan grandes.
 */
import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import { PUNTEROS_DIRECTOS } from '#dominio/instrumentos/comun-discos/ext2.ts';
import { cuenta } from '#dominio/instrumentos/comun-discos/numeros.ts';
import { bloquesQueGasta, mayorArchivo } from '#dominio/instrumentos/ins-inodo-y-sus-punteros/geometria.ts';
import { instrumento } from '#dominio/instrumentos/ins-inodo-y-sus-punteros/instrumento.ts';
import { paradas } from '#dominio/instrumentos/ins-inodo-y-sus-punteros/lectura.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Parada,
} from '#dominio/instrumentos/ins-inodo-y-sus-punteros/lectura.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { ElegirByte } from './elegir-byte.tsx';
import { abanico, centroDe, centroDelPuntero, conTamano, leerBytes, lugarEn } from './geometria.ts';

type Props = PropsDeVista<typeof instrumento>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const ESPECIALES = ['indirecto', 'doble', 'triple'];
const PUNTEROS = Array.from({ length: PUNTEROS_DIRECTOS + ESPECIALES.length }, (_, orden) => orden);

// — El inodo —————————————————————————————————————————————————————————————————————————————————————

function Inodo({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { tamano, bytesPorBloque } = estado;
  const trozos = Math.ceil(tamano / bytesPorBloque);
  const [primera] = paradas(estado);
  const alcanza = (orden: number): boolean => {
    if (orden < PUNTEROS_DIRECTOS) return orden < trozos;
    // Cada puntero especial hace falta desde el primer trozo al que no llegan los anteriores.
    const hasta = paradas({ ...estado, posicion: tamano - 1 })[0]?.puntero ?? -1;
    return orden <= hasta;
  };
  return (
    <div className="inodo__ficha" {...pieza('inodo')}>
      {PUNTEROS.map((orden) => (
        <span
          key={orden}
          className="inodo__puntero"
          data-vacio={alcanza(orden) ? undefined : ''}
          data-se-sigue={primera?.puntero === orden ? '' : undefined}
          data-especial={orden < PUNTEROS_DIRECTOS ? undefined : ''}
          {...pieza(`inodo/puntero-${orden}`)}
        >
          {ESPECIALES[orden - PUNTEROS_DIRECTOS] ?? orden}
        </span>
      ))}
    </div>
  );
}

// — El camino ————————————————————————————————————————————————————————————————————————————————————

/** De dónde sale lo que lleva a una parada: del inodo, o del puntero que se sigue en la anterior. */
function salidaHacia(estado: Estado, camino: readonly Parada[], lugar: number): number {
  const parada = camino[lugar];
  if (lugar === 0) return centroDelPuntero(parada?.puntero ?? 0);
  return centroDe(lugarEn(estado, camino, lugar - 1));
}

function Camino({
  estado,
  anterior,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'anterior' | 'pieza' | 'relacion'>) {
  const camino = paradas(estado);
  const { enMemoria, hechas, posicion, tamano } = estado;
  return (
    <div className="inodo__camino">
      {camino.length === 0 && (
        <p>
          {posicion === null || tamano === 0
            ? 'El archivo está vacío: ningún puntero lleva a ningún sitio.'
            : 'Ese byte está más allá del final.'}
        </p>
      )}
      {camino.map((parada, lugar) => {
        const { bloque, desde, puntero } = parada;
        const suyo = lugarEn(estado, camino, lugar);
        const esDeDatos = lugar === camino.length - 1;
        const leido = enMemoria.includes(bloque);
        const recien = leido && anterior !== null && !anterior.enMemoria.includes(bloque);
        const sitio: Medidas = { '--sitio': `${centroDe(suyo) / 10}%` };
        return (
          <Fragment key={bloque}>
            <svg
              className="inodo__abanico"
              viewBox="0 0 1000 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d={abanico(salidaHacia(estado, camino, lugar))}
                data-andado={lugar < hechas ? '' : undefined}
                {...relacion(lugar === 0 ? `inodo/puntero-${puntero}` : desde, bloque)}
              />
            </svg>
            <div
              className="inodo__bloque"
              data-leido={leido ? '' : undefined}
              data-de-datos={esDeDatos ? '' : undefined}
              style={sitio}
              {...pieza(bloque)}
            >
              <i className="inodo__marca" />
              <span>
                {esDeDatos ? 'datos, byte' : 'puntero'} <b>{numeroEscrito(suyo.orden)}</b> de{' '}
                {numeroEscrito(suyo.total)}
              </span>
              <span className={recien ? 'inodo__donde inodo__ahora' : 'inodo__donde'}>
                {leido ? 'en la memoria' : 'en el disco'}
              </span>
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

function Gasto({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { datos, punteros } = bloquesQueGasta(estado.tamano, estado.bytesPorBloque);
  return (
    <div className="inodo__gasto" {...pieza('gasto')}>
      <span>
        <b>{numeroEscrito(datos)}</b> {datos === 1 ? 'bloque' : 'bloques'} de datos
      </span>
      <span>
        <b>{numeroEscrito(punteros)}</b> de punteros
      </span>
      <span>{cuenta(estado.lecturas, 'lectura', 'lecturas')}</span>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, paso, actuar } = props;
  const medidas: Medidas = { '--este': paso };
  return (
    <div className="inodo banco__desliza" style={medidas}>
      <div className="inodo__lamina">
        <Inodo {...props} />
        <Camino {...props} />
        <div className="inodo__abajo">
          <ElegirByte
            tamano={estado.tamano}
            bytesPorBloque={estado.bytesPorBloque}
            posicion={estado.posicion}
            pedir={
              actuar === null
                ? null
                : (posicion) => {
                    actuar({ tipo: 'pedir', posicion });
                  }
            }
          />
          <Gasto {...props} />
        </div>
      </div>
    </div>
  );
}

/** El número del bloque viaja del puntero al bloque al que lleva. */
const viajes = ({ sucesos }: Pick<Props, 'sucesos'>): readonly Viaje[] =>
  sucesos.flatMap((suceso) =>
    suceso.tipo === 'sigue-puntero'
      ? [
          {
            desde: suceso.desde === 'inodo' ? `inodo/puntero-${suceso.puntero}` : suceso.desde,
            hacia: suceso.bloque,
            que: suceso.delDisco ? 'del disco' : 'ya estaba',
          },
        ]
      : [],
  );

const TAMANOS_DE_BLOQUE = [1024, 2048, 4096] as const;

const cantidad = (escrito: string, poner: (bytes: number) => Configuracion) => {
  const bytes = leerBytes(escrito);
  return bytes === null ? { error: 'Escribe cuántos bytes: 49 153, 64 MiB o 1 GiB.' } : poner(bytes);
};

export default registrarVista(instrumento, {
  Vista,
  viajes,
  acciones: ({ enMemoria, hechas, posicion, ...suyo }): readonly Accion[] =>
    enMemoria.length > 0 && posicion !== null && hechas === paradas({ ...suyo, posicion }).length
      ? [{ tipo: 'olvidar' }]
      : [],
  ajustes: [
    {
      clase: 'texto',
      id: 'tamano',
      rotulo: 'Lo que mide el archivo',
      renglones: 1,
      leer: ({ tamano }) => numeroEscrito(tamano),
      poner: (configuracion, escrito) => {
        const mayor = mayorArchivo(configuracion.bytesPorBloque);
        return cantidad(escrito, (bytes) => conTamano(configuracion, Math.min(bytes, mayor)));
      },
    },
    {
      clase: 'texto',
      id: 'posicion',
      rotulo: 'El byte que se pide',
      renglones: 1,
      disponible: ({ tamano }) => tamano > 0,
      leer: ({ posicion }) => numeroEscrito(posicion ?? 0),
      poner: (configuracion, escrito) => cantidad(escrito, (posicion) => ({ ...configuracion, posicion })),
    },
    {
      clase: 'elegir',
      id: 'bloque',
      rotulo: 'Bytes de cada bloque',
      opciones: TAMANOS_DE_BLOQUE.map((bytes) => ({ valor: String(bytes), rotulo: String(bytes) })),
      leer: ({ bytesPorBloque }) => String(bytesPorBloque),
      poner: (configuracion, valor) => {
        const bytesPorBloque = TAMANOS_DE_BLOQUE.find((bytes) => String(bytes) === valor);
        return bytesPorBloque === undefined
          ? configuracion
          : conTamano({ ...configuracion, bytesPorBloque }, configuracion.tamano);
      },
    },
  ],
});
