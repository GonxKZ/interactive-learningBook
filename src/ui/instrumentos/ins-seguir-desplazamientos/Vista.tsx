/**
 * El mensaje como está en la memoria, con cuatro bytes en cada renglón. Una distancia de 24 baja seis renglones, y una
 * hacia atrás sube. A la derecha queda dibujado el camino que se ha hecho: con raya, las distancias que estaban escritas
 * en el mensaje, y con puntos, las que pone quien tiene el esquema.
 */
import { mesaDeLosDesplazamientos } from '#dominio/instrumentos/ins-seguir-desplazamientos/instrumento.ts';
import { lecturas } from '#dominio/instrumentos/ins-seguir-desplazamientos/motor.ts';
import type { Estado, Salto } from '#dominio/instrumentos/ins-seguir-desplazamientos/motor.ts';
import type { Formato, Trozo } from '#dominio/instrumentos/ins-seguir-desplazamientos/mensajes.ts';
import { idDe } from '#dominio/instrumentos/ins-seguir-desplazamientos/piezas.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustables, ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDeLosDesplazamientos>;

const POR_RENGLON = 4;
/** Los saltos que puede haber en cada formato: cada uno va por su carril, y el sitio está guardado desde el principio. */
const CARRILES: Readonly<Record<Formato, Medidas>> = { flat: { '--saltos': 4 }, capn: { '--saltos': 3 } };
const renglonDe = (sitio: number): number => Math.floor(sitio / POR_RENGLON) + 1;

/** Lo que se lee al lado de los bytes, que no puede ser largo. De un campo, su nombre. */
const ROTULOS: Readonly<Record<Trozo['papel'], string>> = {
  raiz: 'raíz',
  relleno: '',
  'largo-de-la-lista': 'lista',
  'largo-de-la-tabla': 'tabla',
  puesto: '',
  'a-la-lista': 'a la lista',
  segmentos: 'segmentos',
  palabras: 'palabras',
  puntero: 'puntero',
  datos: 'datos',
  punteros: 'punteros',
  valor: '',
};

/** Hasta dónde se ha leído: lo último, lo de antes y lo que todavía no. */
function marcaDe({ desde }: Trozo, estado: Estado): Marca | undefined {
  const cual = lecturas(estado).findLastIndex(
    (una) => desde >= una.desde && desde < una.desde + una.bytes.length,
  );
  if (cual === -1) return undefined;
  return cual === estado.hechas - 1 ? 'activa' : 'usada';
}

/** Con qué empieza lo que hay al otro lado de una distancia: la tabla, el puntero o la estructura. */
const empiezaAlgo = ({ papel, campo }: Trozo, formato: Formato): boolean =>
  papel === 'a-la-lista' || papel === 'puntero' || (formato === 'capn' && campo === 'id');

function Bytes({ trozo, estado, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly trozo: Trozo }) {
  const { desde, bytes, papel, campo } = trozo;
  const medidas: Medidas = {
    gridRow: renglonDe(desde),
    gridColumn: `${String((desde % POR_RENGLON) + 2)} / span ${String(bytes.length)}`,
  };
  const rotulo = campo ?? ROTULOS[papel];
  return (
    <span
      className="camino-trozo formas-caja"
      data-marca={marcaDe(trozo, estado)}
      data-empieza={empiezaAlgo(trozo, estado.configuracion.formato) ? '' : undefined}
      data-ultimo={renglonDe(desde) === renglonDe(estado.trozos.at(-1)?.desde ?? 0) ? '' : undefined}
      style={medidas}
      {...pieza(idDe(desde))}
    >
      {rotulo !== '' && <small>{rotulo}</small>}
      <b data-valor>{bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' ')}</b>
    </span>
  );
}

const conSigno = (cuanto: number): string =>
  cuanto > 0 ? `+${numeroEscrito(cuanto)}` : numeroEscrito(cuanto);

/** De un sitio a otro, por el margen. Cada salto va por fuera de los de antes. */
function Vuelta({
  salto,
  lugar,
  esElUltimo,
  relacion,
}: Pick<Props, 'relacion'> & {
  readonly salto: Salto;
  readonly lugar: number;
  readonly esElUltimo: boolean;
}) {
  const { desde, hasta, cuanto, adonde, segun } = salto;
  const [arriba, abajo] = [renglonDe(Math.min(desde, hasta)), renglonDe(Math.max(desde, hasta))];
  const medidas: Medidas = {
    gridRow: `${String(arriba)} / ${String(abajo + 1)}`,
    gridColumn: `${String(POR_RENGLON + 2)} / span ${String(lugar + 1)}`,
  };
  return (
    <i
      className="camino-salto"
      data-segun={segun}
      data-rumbo={hasta > desde ? 'abajo' : 'arriba'}
      data-ultimo={esElUltimo ? '' : undefined}
      style={medidas}
      {...relacion(idDe(desde), idDe(hasta))}
    >
      {esElUltimo && (
        <span>
          <b>{conSigno(cuanto)}</b> <small>hasta {adonde}</small>
        </span>
      )}
    </i>
  );
}

function Vista({ estado, paso, pieza, relacion }: Props) {
  const { trozos } = estado;
  const saltos = lecturas(estado).flatMap((una) => una.saltos);
  const sale = mesaDeLosDesplazamientos.motor.examinar(estado, 'sale');
  const renglones = [...new Set(trozos.map(({ desde }) => renglonDe(desde)))];
  return (
    <Dibujo paso={paso}>
      <div className="camino">
        <p className="camino-sale" {...pieza('sale')}>
          <span>{sale?.nombre.replaceAll('`', '')}</span> <b data-valor>{sale?.valor}</b>
        </p>
        <div className="camino-mensaje" style={CARRILES[estado.configuracion.formato]}>
          {renglones.map((renglon) => (
            <small key={renglon} className="camino-sitio" style={{ gridRow: renglon }}>
              {POR_RENGLON * (renglon - 1)}
            </small>
          ))}
          {trozos.map((trozo) => (
            <Bytes key={trozo.desde} trozo={trozo} estado={estado} pieza={pieza} />
          ))}
          {saltos.map((salto, lugar) => (
            <Vuelta
              key={lugar}
              salto={salto}
              lugar={lugar}
              esElUltimo={lugar === saltos.length - 1}
              relacion={relacion}
            />
          ))}
        </div>
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDeLosDesplazamientos, { Vista, ajustes, ajustables });
