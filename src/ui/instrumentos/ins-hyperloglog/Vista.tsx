/**
 * Cada registro es una columna con los ceros que tiene apuntados, uno encima de otro. Se ve subir la que toca, y al juntar
 * dos días van las dos al lado y se queda la más alta. Con los grupos, cada cuenta es un punto según lo que se aparte.
 */
import { mesaDeRegistros } from '#dominio/instrumentos/ins-hyperloglog/instrumento.ts';
import {
  errorEscrito,
  idDeRegistro,
  loQueDice,
  porCiento,
} from '#dominio/instrumentos/ins-hyperloglog/motor.ts';
import { BITS_DEL_HASH, errorTipico, hashDe, leer } from '#dominio/instrumentos/ins-hyperloglog/registros.ts';
import type { Registros } from '#dominio/instrumentos/ins-hyperloglog/registros.ts';
import {
  distintosDe,
  elUltimo,
  erroresDe,
  GRUPOS,
  juntados,
  losDosDias,
  pasosDe,
  registrosDe,
  seAcabo,
  seguidos,
  tipicoDe,
} from '#dominio/instrumentos/ins-hyperloglog/visitas.ts';
import type { Estado } from '#dominio/instrumentos/ins-hyperloglog/visitas.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDeRegistros>;
type Con = Pick<Props, 'estado' | 'pieza'>;

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);
const mayorDe = (registros: Registros): number => Math.max(1, ...registros);

/** Lo más alto que llega un registro en cualquier paso, para que el dibujo mida siempre lo mismo. */
const topeDe = (estado: Estado): number =>
  Math.max(...seguidos(pasosDe(estado) + 1).map((hechos) => mayorDe(registrosDe({ ...estado, hechos }))));

const Barra = ({ mide, antes = mide, dia }: { mide: number; antes?: number; dia?: 'lunes' | 'martes' }) => {
  const medidas: Medidas = { '--mide': mide, '--antes': Math.min(antes, mide) };
  return <i style={medidas} data-dia={dia} />;
};

function LosQueLlegan({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const quien = elUltimo(estado);
  const toca = quien === null ? null : leer(hashDe(quien), estado.bits).registro;
  const deAntes = registrosDe(anterior ?? estado);
  const medidas: Medidas = { '--tope': topeDe(estado) };
  return (
    <div className="contar__registros" style={medidas}>
      {registrosDe(estado).map((apunta, cual) => {
        const suyas: Medidas = { '--mide': apunta };
        return (
          <span
            key={cual}
            className="contar__registro"
            style={suyas}
            data-toca={si(cual === toca)}
            {...pieza(idDeRegistro(cual))}
          >
            <b data-valor>{apunta === 0 ? '·' : apunta}</b>
            <span className="contar__barras" aria-hidden="true">
              <Barra mide={apunta} antes={deAntes[cual] ?? 0} />
            </span>
            <small>{cual}</small>
          </span>
        );
      })}
    </div>
  );
}

function LosDosDias({ estado, pieza }: Con) {
  const { lunes, martes, todos } = losDosDias(estado);
  const medidas: Medidas = { '--tope': mayorDe(todos) };
  return (
    <div className="contar__registros" style={medidas}>
      {todos.map((deTodos, cual) => {
        const [uno, otro] = [lunes[cual] ?? 0, martes[cual] ?? 0];
        const mayor = Math.max(uno, otro);
        const suyas: Medidas = { '--mide': mayor };
        const junto = cual < juntados(estado);
        const raya: Medidas = { '--mide': deTodos };
        return (
          <span
            key={cual}
            className="contar__registro"
            style={suyas}
            data-queda={junto ? (uno === otro ? 'iguales' : uno > otro ? 'lunes' : 'martes') : undefined}
            {...pieza(idDeRegistro(cual))}
          >
            <b data-valor>{junto ? mayor : '·'}</b>
            <span className="contar__barras" aria-hidden="true">
              <Barra mide={uno} dia="lunes" />
              <Barra mide={otro} dia="martes" />
              {seAcabo(estado) && <u style={raya} />}
            </span>
            <small>{cual}</small>
          </span>
        );
      })}
    </div>
  );
}

/** Los 32 bits: los que dicen el registro, los ceros hasta el primer uno, y los demás, que no se miran. */
function Hash({ estado, pieza }: Con) {
  const { bits, hechos } = estado;
  const quien = elUltimo(estado);
  const hash = quien === null ? null : hashDe(quien);
  const escrito = hash === null ? '·'.repeat(BITS_DEL_HASH) : hash.toString(2).padStart(BITS_DEL_HASH, '0');
  const leido = hash === null ? null : leer(hash, bits);
  const hastaElUno = leido === null ? 0 : leido.ceros + 1;
  const dicho =
    leido === null
      ? hechos === 0
        ? 'nadie todavía'
        : 'muchos a la vez'
      : `al registro ${String(leido.registro)}, con ${leido.ceros === 1 ? 'un cero' : `${String(leido.ceros)} ceros`}`;
  return (
    <p className="contar__hash" data-leido={si(leido !== null)} {...pieza('hash')}>
      <span aria-hidden="true">
        <i data-dice="registro">{escrito.slice(0, bits)}</i>
        <i data-dice="ceros">{escrito.slice(bits, bits + hastaElUno)}</i>
        <i>{escrito.slice(bits + hastaElUno)}</i>
      </span>
      <b data-valor>{dicho}</b>
    </p>
  );
}

const Dato = ({
  id,
  rotulo,
  pieza,
  children,
}: Pick<Props, 'pieza'> & {
  readonly id: string;
  readonly rotulo: string;
  readonly children: string;
}) => (
  <p className="contar__dato" data-es={id} {...pieza(id)}>
    <span>{rotulo}</span>
    <b data-valor>{children}</b>
  </p>
);

const Pasan = ({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) => (
  <>
    <Hash estado={estado} pieza={pieza} />
    <LosQueLlegan estado={estado} anterior={anterior} pieza={pieza} />
    <div className="contar__datos">
      <Dato id="distintos" rotulo="han pasado" pieza={pieza}>
        {numeroEscrito(distintosDe(estado))}
      </Dato>
      <Dato id="estimacion" rotulo="el aparato dice" pieza={pieza}>
        {numeroEscrito(loQueDice(registrosDe(estado)))}
      </Dato>
    </div>
  </>
);

function Dias({ estado, pieza }: Con) {
  const { lunes, martes, todos } = losDosDias(estado);
  const dice = (registros: Registros): string => `dice ${numeroEscrito(loQueDice(registros))}`;
  const van = juntados(estado);
  return (
    <>
      <LosDosDias estado={estado} pieza={pieza} />
      <div className="contar__datos">
        <Dato id="lunes" rotulo="el del lunes" pieza={pieza}>
          {dice(lunes)}
        </Dato>
        <Dato id="martes" rotulo="el del martes" pieza={pieza}>
          {dice(martes)}
        </Dato>
        <Dato id="juntos" rotulo="los dos juntos" pieza={pieza}>
          {van < todos.length ? `${String(van)} de ${String(todos.length)}` : dice(registrosDe(estado))}
        </Dato>
        <Dato id="todos" rotulo="uno que los viera a todos" pieza={pieza}>
          {seAcabo(estado) ? dice(todos) : '…'}
        </Dato>
      </div>
    </>
  );
}

/** Hasta dónde llega el dibujo de los errores por arriba y por abajo, en tanto por uno. */
const HASTA_DONDE = 0.6;

function Grupos({ estado, pieza }: Con) {
  const registros = registrosDe(estado);
  const errores = erroresDe(estado);
  const formula = errorTipico(registros.length);
  const tope = topeDe(estado);
  // De lado, un grupo por unidad. De alto, un cero cada dos y medio por ciento.
  const alto = (error: number): number => 10 * error;
  return (
    <>
      <p className="contar__vistos" {...pieza('registros')}>
        <svg
          viewBox={`0 0 ${String(registros.length)} ${String(tope)}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d={registros
              .map(
                (apunta, cual) =>
                  `M${String(cual + 0.1)} ${String(tope)}v${String(-apunta)}h0.8v${String(apunta)}z`,
              )
              .join('')}
          />
        </svg>
        <span data-valor>
          {estado.hechos === 0
            ? 'vacíos'
            : `de ${String(Math.min(...registros))} a ${String(Math.max(...registros))}`}
        </span>
      </p>
      <Dato id="estimacion" rotulo="dice" pieza={pieza}>
        {numeroEscrito(loQueDice(registros))}
      </Dato>
      <div className="contar__errores" {...pieza('errores')}>
        <p aria-hidden="true">
          <span>{errorEscrito(HASTA_DONDE)}</span>
          <span>0</span>
          <span>{errorEscrito(-HASTA_DONDE)}</span>
        </p>
        <svg
          viewBox={`0 ${String(-alto(HASTA_DONDE))} ${String(GRUPOS)} ${String(2 * alto(HASTA_DONDE))}`}
          aria-hidden="true"
        >
          <rect y={-alto(formula)} width={GRUPOS} height={2 * alto(formula)} />
          <path d={`M0 0H${String(GRUPOS)}`} />
          {errores.map((error, grupo) => (
            <circle
              key={grupo}
              cx={grupo + 0.5}
              cy={-alto(error)}
              r={0.32}
              data-fuera={si(Math.abs(error) > formula)}
              data-ahora={si(grupo === errores.length - 1)}
            />
          ))}
        </svg>
        <b data-valor>
          {errores.length === 0
            ? 'sin contar'
            : `${String(errores.filter((error) => Math.abs(error) <= formula).length)} de ${String(errores.length)} en la franja`}
        </b>
      </div>
      <Dato id="tipico" rotulo="error típico" pieza={pieza}>
        {errores.length === 0 ? '…' : porCiento(tipicoDe(estado))}
      </Dato>
    </>
  );
}

const Vista = ({ estado, anterior, pieza, paso }: Props) => (
  <Dibujo paso={paso}>
    <div className="contar" data-modo={estado.modo}>
      {estado.modo === 'pasan' && <Pasan estado={estado} anterior={anterior} pieza={pieza} />}
      {estado.modo === 'grupos' && <Grupos estado={estado} pieza={pieza} />}
      {estado.modo === 'dias' && <Dias estado={estado} pieza={pieza} />}
    </div>
  </Dibujo>
);

export default registrarVista(mesaDeRegistros, {
  Vista,
  viajes: ({ sucesos }) =>
    sucesos.flatMap((suceso) =>
      suceso.tipo === 'pasa'
        ? [{ desde: 'hash', hacia: idDeRegistro(suceso.registro), que: String(suceso.ceros + 1) }]
        : [],
    ),
});
