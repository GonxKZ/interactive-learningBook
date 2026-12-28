/**
 * El tiempo va hacia la derecha, con una barra por ciudad y Madrid en medio. Un mensaje es una raya de una barra a otra,
 * más tumbada cuanto más tarda, y si todavía va de camino se queda donde está ahora. Lo rayado es el rato en duda, con
 * los cerrojos cogidos.
 */
import { acabaEn, LUGARES } from '#dominio/instrumentos/ins-coordinador-que-cae/motor.ts';
import type { Estado, Lugar, Mensaje } from '#dominio/instrumentos/ins-coordinador-que-cae/motor.ts';
import { mesaDelCoordinador } from '#dominio/instrumentos/ins-coordinador-que-cae/instrumento.ts';
import { NOMBRES } from '#dominio/instrumentos/ins-coordinador-que-cae/relato.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustables, ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDelCoordinador>;

/* Las mismas cuentas en la hoja de estilos y en el lienzo de los mensajes. */
const BARRA = 26;
const HUECO = 54;
const ALTO = LUGARES.length * BARRA + (LUGARES.length - 1) * HUECO;
const arribaDe = (lugar: Lugar): number => LUGARES.indexOf(lugar) * (BARRA + HUECO);

/** Hasta dónde llega el eje: la historia entera, o más si el lector la ha alargado. */
const finalDe = ({ configuracion, ahora, mensajes }: Estado): number =>
  Math.max(acabaEn(configuracion), ahora, ...mensajes.map(({ llega }) => llega));

interface ConEscala {
  readonly estado: Estado;
  readonly final: number;
}

/** De una ciudad, por lo que ha ido pasando hasta ahora. */
function Barra({
  lugar,
  estado,
  final,
  pieza,
}: ConEscala & Pick<Props, 'pieza'> & { readonly lugar: Lugar }) {
  const { tramos } = estado.maquinas[lugar];
  const medidas: Medidas = { '--arriba': arribaDe(lugar) };
  return (
    <div className="corte-barra" style={medidas} {...pieza(lugar)}>
      {tramos.map(({ desde, como }, cual) => {
        const hasta = tramos[cual + 1]?.desde ?? estado.ahora;
        const suyas: Medidas = { '--desde': desde / final, '--hasta': hasta / final };
        return (
          <i key={cual} data-como={como} style={suyas}>
            {como === 'preparada' && lugar !== 'madrid' && <b>{Math.round(hasta - desde)} ms</b>}
          </i>
        );
      })}
    </div>
  );
}

/** Dónde está ahora un mensaje: en qué momento y a qué altura. */
function puntaDe(
  { de, a, sale, llega }: Mensaje,
  ahora: number,
): { readonly x: number; readonly y: number; readonly baja: boolean } {
  const baja = arribaDe(a) > arribaDe(de);
  const [y1, y2] = baja ? [arribaDe(de) + BARRA, arribaDe(a)] : [arribaDe(de), arribaDe(a) + BARRA];
  const recorrido = Math.min(1, (ahora - sale) / (llega - sale));
  return { x: sale + recorrido * (llega - sale), y: y1 + recorrido * (y2 - y1), baja };
}

function Mensajes({ estado: { mensajes, ahora }, final }: ConEscala) {
  const puntas = mensajes.map((mensaje) => ({ mensaje, ...puntaDe(mensaje, ahora) }));
  return (
    <>
      <svg
        className="corte-mensajes"
        viewBox={`0 0 ${String(final)} ${String(ALTO)}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {puntas.map(({ mensaje, x, y, baja }, cual) => (
          <line
            key={cual}
            data-clase={mensaje.clase}
            x1={mensaje.sale}
            y1={arribaDe(mensaje.de) + (baja ? BARRA : 0)}
            x2={x}
            y2={y}
          />
        ))}
      </svg>
      {puntas.map(({ mensaje, x, y, baja }, cual) => {
        const medidas: Medidas = { '--x': x / final, '--y': y };
        const como = mensaje.perdido
          ? 'perdido'
          : mensaje.llega > ahora
            ? 'de-camino'
            : baja
              ? 'baja'
              : 'sube';
        return (
          <i key={cual} className="corte-punta" data-como={como} data-clase={mensaje.clase} style={medidas} />
        );
      })}
    </>
  );
}

function Vista({ estado, paso, pieza }: Props) {
  const final = finalDe(estado);
  const examinar = (id: Lugar | 'disco'): string =>
    mesaDelCoordinador.motor.examinar(estado, id)?.valor ?? '';
  const ahora: Medidas = { '--x': estado.ahora / final };
  const alto: Medidas = { '--alto': ALTO, '--barra': BARRA };
  return (
    <Dibujo paso={paso}>
      <div className="corte" style={alto}>
        <p className="corte-reloj" style={ahora}>
          <b>{Math.round(estado.ahora)} ms</b>
        </p>
        <div className="corte-nombres">
          {LUGARES.map((lugar) => {
            const medidas: Medidas = { '--arriba': arribaDe(lugar) };
            return (
              <p key={lugar} style={medidas}>
                {NOMBRES[lugar]}
                <small>{examinar(lugar)}</small>
              </p>
            );
          })}
        </div>
        <div className="corte-tiempo" style={ahora}>
          {LUGARES.map((lugar) => (
            <Barra key={lugar} lugar={lugar} estado={estado} final={final} pieza={pieza} />
          ))}
          <Mensajes estado={estado} final={final} />
        </div>
        <p className="corte-disco" {...pieza('disco')}>
          <span>En el disco de Madrid</span> <b data-valor>{examinar('disco')}</b>
        </p>
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelCoordinador, { Vista, ajustes, ajustables });
