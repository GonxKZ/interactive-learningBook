/**
 * El anillo, redondo: ocho huecos en círculo y, en el centro, los dos contadores que nunca se ponen a cero. Una punta
 * llena marca el hueco de la cola, y una hueca, el de la cabeza. Arriba están las tres escrituras del programa, con la
 * barrera delante de la última, y abajo, lo que se va llevando el núcleo.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelAnillo } from '#dominio/instrumentos/ins-anillo-compartido/instrumento.ts';
import {
  cuantasHay,
  estaEntera,
  huecoDe,
  HUECOS,
  peticion,
  siguienteA,
} from '#dominio/instrumentos/ins-anillo-compartido/motor.ts';
import type { Dato, Estado } from '#dominio/instrumentos/ins-anillo-compartido/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustables, ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDelAnillo>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;

/** Las últimas que se ven de las que ha recogido el núcleo. */
const A_LA_VISTA = 3;

/** Lo que dice un dato de una petición. */
const dice = (dato: Dato, numero: number): string => String(peticion(numero)[dato]);

/* — Los dos lados ———————————————————————————————————————————————————————————————— */

function Programa({ estado, pieza }: DeEstado) {
  const { faltan, numero, cola, configuracion } = estado;
  const datos = (['operacion', 'descriptor'] as const).filter((dato) => faltan.includes(dato));
  const colaMovida = !faltan.includes('cola');
  const frenada = configuracion.barrera && datos.length > 0;
  return (
    <div className="anillo-lado" data-de="programa" {...pieza('programa')}>
      <span>El programa escribe</span>
      <div>
        {(['operacion', 'descriptor'] as const).map((dato) => (
          <b key={dato} className="formas-caja" data-marca={faltan.includes(dato) ? undefined : 'vacia'}>
            {dice(dato, numero)}
          </b>
        ))}
        <i className="anillo-barrera" data-puesta={configuracion.barrera ? '' : undefined} />
        <b className="formas-caja" data-marca={colaMovida ? 'vacia' : frenada ? 'apagada' : undefined}>
          cola {numeroEscrito(colaMovida ? cola : siguienteA(cola))}
        </b>
      </div>
    </div>
  );
}

function Nucleo({ estado: { recogidas }, pieza }: DeEstado) {
  const ultimas = recogidas.slice(-A_LA_VISTA);
  return (
    <div className="anillo-lado" data-de="nucleo" {...pieza('nucleo')}>
      <span>
        {recogidas.length === 0
          ? 'El núcleo no ha recogido nada'
          : `El núcleo ha recogido ${String(recogidas.length)}`}
      </span>
      <div>
        {Array.from({ length: A_LA_VISTA }, (_, lugar) => {
          const una = ultimas[lugar];
          if (una === undefined) return <b key={lugar} className="formas-caja" data-marca="vacia" />;
          return (
            <b key={lugar} className="formas-caja" data-marca={estaEntera(una) ? 'usada' : 'mal'}>
              {una.operacion === null ? '0' : dice('operacion', una.operacion)}{' '}
              {una.descriptor === null ? '0' : dice('descriptor', una.descriptor)}
            </b>
          );
        })}
      </div>
    </div>
  );
}

/* — La rueda ————————————————————————————————————————————————————————————————————— */

/** Dónde cae un hueco, con el 0 arriba y en el sentido del reloj. `corre` lo mueve un poco a un lado. */
function enElCirculo(hueco: number, corre = 0): Medidas {
  const vuelta = (hueco + corre) / HUECOS - 0.25;
  return {
    '--x': Math.cos(2 * Math.PI * vuelta).toFixed(4),
    '--y': Math.sin(2 * Math.PI * vuelta).toFixed(4),
    '--gira': `${String(360 * vuelta)}deg`,
  };
}

function marcaDe(cual: number, estado: Estado, tocado: number | null): Marca | undefined {
  if (cual === tocado) return 'activa';
  if ((cual - huecoDe(estado.cabeza) + HUECOS) % HUECOS < cuantasHay(estado)) return 'usada';
  return estado.huecos[cual]?.operacion === null ? 'vacia' : 'apagada';
}

function Hueco({
  cual,
  estado,
  tocado,
  pieza,
}: DeEstado & { readonly cual: number; readonly tocado: number | null }) {
  const suyo = estado.huecos[cual];
  if (suyo === undefined) return null;
  // La petición que tendría que haber aquí, si ya se está metiendo o si está dentro.
  const desdeLaCabeza = (cual - huecoDe(estado.cabeza) + HUECOS) % HUECOS;
  const esperada = estado.cabeza + desdeLaCabeza;
  const laDeAhora =
    desdeLaCabeza < cuantasHay(estado) || (estado.faltan.length < 3 && cual === huecoDe(estado.numero));
  return (
    <span
      className="anillo-hueco formas-caja"
      data-marca={marcaDe(cual, estado, tocado)}
      style={enElCirculo(cual)}
      {...pieza(`hueco/${String(cual)}`)}
    >
      <small>{cual}</small>
      {(['operacion', 'descriptor'] as const).map((dato) => {
        const de = suyo[dato];
        const vieja = laDeAhora && de !== null && de !== esperada % 2 ** 32;
        return (
          <b key={dato} data-vieja={vieja ? '' : undefined}>
            {de === null ? '0' : dice(dato, de)}
          </b>
        );
      })}
    </span>
  );
}

function Contador({
  id,
  texto,
  valor,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly id: IdPieza;
  readonly texto: string;
  readonly valor: number;
}) {
  return (
    <p data-de={id} {...pieza(id)}>
      <span>{texto}</span>
      <b data-valor>{numeroEscrito(valor)}</b>
    </p>
  );
}

function Vista({ estado, paso, sucesos, pieza, relacion }: Props) {
  const { cola, cabeza } = estado;
  const ultimo = sucesos.at(-1);
  const tocado = ultimo?.tipo === 'escribe' || ultimo?.tipo === 'recoge' ? huecoDe(ultimo.numero) : null;
  return (
    <Dibujo paso={paso}>
      <div className="anillo">
        <Programa estado={estado} pieza={pieza} />
        <div className="anillo-rueda">
          {Array.from({ length: HUECOS }, (_, cual) => (
            <Hueco key={cual} cual={cual} estado={estado} tocado={tocado} pieza={pieza} />
          ))}
          {(['cabeza', 'cola'] as const).map((id) => {
            const hueco = huecoDe(estado[id]);
            return (
              <i
                key={id}
                className="anillo-punta"
                data-de={id}
                style={enElCirculo(hueco, id === 'cola' ? 0.17 : -0.17)}
                {...relacion(id, `hueco/${String(hueco)}`)}
              />
            );
          })}
          <div className="anillo-centro">
            <Contador id="cola" texto="cola" valor={cola} pieza={pieza} />
            <Contador id="cabeza" texto="cabeza" valor={cabeza} pieza={pieza} />
            <Contador id="dentro" texto="dentro" valor={cuantasHay(estado)} pieza={pieza} />
          </div>
        </div>
        <Nucleo estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelAnillo, { Vista, ajustes, ajustables });
