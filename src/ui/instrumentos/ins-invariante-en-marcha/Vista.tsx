/**
 * Euclides en el suelo y en el papel. Al principio del capítulo se cortan cuadrados con unas tijeras; después, el
 * mismo bucle con sus líneas a la vista y los tres pasos de la demostración, vuelta a vuelta.
 */
import type { CSSProperties } from 'react';
import { CUERPOS, GUARDAS } from '#dominio/instrumentos/ins-invariante-en-marcha/bucle.ts';
import type { IdCuerpo, IdGuarda } from '#dominio/instrumentos/ins-invariante-en-marcha/bucle.ts';
import { ajustarNumero, mesaDelBucle } from '#dominio/instrumentos/ins-invariante-en-marcha/instrumento.ts';
import { dividir } from '#dominio/instrumentos/ins-invariante-en-marcha/texto.ts';
import { cortarSuelo } from '#dominio/instrumentos/ins-invariante-en-marcha/suelo.ts';
import type { Corte, Suelo } from '#dominio/instrumentos/ins-invariante-en-marcha/suelo.ts';
import { Molde } from '../../laboratorio/Molde.tsx';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { useAsomar } from '../comun/asomar.ts';
import { trozo } from './sitios.ts';

type Props = PropsDeVista<typeof mesaDelBucle>;
type Medidas<Nombre extends `--${string}`> = CSSProperties & Readonly<Record<Nombre, number>>;

/** La parte del suelo que tiene que ocupar una tira para que su medida quepa dentro. */
const TIRA_FINA = 0.12;

/** Los cuadrados de una vuelta. De muchos se dibuja uno con su medida y los demás son la misma baldosa repetida. */
function Cortado({
  corte,
  suelo,
  numero,
  pieza,
}: Pick<Props, 'pieza'> & { readonly corte: Corte; readonly suelo: Suelo; readonly numero: number }) {
  const { lado, cuantos, hacia } = corte;
  // En una tira muy fina el número no cabe. Se escribe fuera, y solo el de la última, para que no se pisen.
  const fina = lado / (hacia === 'derecha' ? suelo.alto : suelo.ancho) < TIRA_FINA;
  const sitio: Medidas<'--cuantos' | '--grande'> = {
    ...trozo(suelo, corte),
    '--cuantos': cuantos,
    '--grande': lado / suelo.ancho,
  };
  return (
    <div
      className="bucle__corte"
      data-hacia={hacia}
      data-vuelta={numero % 2 === 0 ? 'par' : 'impar'}
      data-fina={fina ? '' : undefined}
      style={sitio}
      {...pieza(`suelo/corte-${numero}`)}
    >
      {(!fina || numero === suelo.cortes.length) && <span className="bucle__lado">{lado}</span>}
    </div>
  );
}

/** Unas tijeras abiertas, apoyadas en la línea de puntos por donde van a cortar. */
function Tijeras() {
  return (
    <svg className="bucle__tijeras" viewBox="0 0 44 30" aria-hidden="true">
      <path d="M2 15 27 9.6 29.5 12.4 16 16Z" />
      <path d="M2 15 27 20.4 29.5 17.6 16 14Z" />
      <circle cx="35" cy="7.5" r="5.6" />
      <circle cx="35" cy="22.5" r="5.6" />
      <circle className="bucle__eje" cx="22" cy="15" r="1.2" />
    </svg>
  );
}

function SueloDibujado({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const suelo = cortarSuelo(estado);
  if (suelo === null) return null;
  const { ancho, alto, cortes, queda } = suelo;
  const baldosa = queda === null ? (cortes.at(-1)?.lado ?? null) : null;
  const medidas: Medidas<'--ancho' | '--alto' | '--baldosa'> = {
    '--ancho': ancho,
    '--alto': alto,
    '--baldosa': baldosa ?? 0,
  };
  const deLaQueda = queda === null ? null : Math.min(queda.ancho, queda.alto);
  return (
    <figure className="bucle__plano" style={medidas}>
      <span className="bucle__cota" data-lado="ancho">
        {ancho}
      </span>
      <span className="bucle__cota" data-lado="alto">
        {alto}
      </span>
      <div className="bucle__suelo" data-cubierto={baldosa === null ? undefined : ''} {...pieza('suelo')}>
        {cortes.map((corte, lugar) =>
          corte.cuantos === 0 ? null : (
            <Cortado key={lugar} corte={corte} suelo={suelo} numero={lugar + 1} pieza={pieza} />
          ),
        )}
        {queda !== null && (
          <div
            className="bucle__queda"
            data-hacia={queda.ancho >= queda.alto ? 'derecha' : 'abajo'}
            style={trozo(suelo, queda)}
            {...pieza('suelo/queda')}
          />
        )}
        {queda !== null && deLaQueda !== null && actuar !== null && (
          // Las tijeras se apoyan en lo que van a cortar. Se corta con el letrero de debajo.
          <span
            className="bucle__corta"
            data-hacia={queda.ancho >= queda.alto ? 'derecha' : 'abajo'}
            style={trozo(suelo, {
              ...queda,
              ...(queda.ancho >= queda.alto ? { ancho: deLaQueda } : { alto: deLaQueda }),
            })}
            aria-hidden="true"
          >
            <Tijeras />
          </span>
        )}
      </div>
    </figure>
  );
}

/** La tabla que el lector tiene hecha a lápiz, con una cuenta por vuelta. */
function Cuentas({ estado: { vueltas }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const lista = useAsomar<HTMLDivElement>('[data-ultima]', vueltas.length);
  return (
    <div className="bucle__cuentas banco__desliza" ref={lista} {...pieza('vueltas')}>
      {vueltas.map(({ antes }, lugar) => (
        <p
          key={lugar}
          data-ultima={lugar === vueltas.length - 1 ? '' : undefined}
          {...pieza(`vueltas/vuelta-${lugar + 1}`)}
        >
          {dividir(antes)}
        </p>
      ))}
    </div>
  );
}

const SIN_SABER = 'todavía no se sabe';

/** Lo que mide el lado de los cuadrados que tocan ahora, o `null` si ya no queda suelo. */
function loQueToca(estado: Props['estado']): number | null {
  const queda = cortarSuelo(estado)?.queda ?? null;
  return queda === null ? null : Math.min(queda.ancho, queda.alto);
}

function EnElSuelo(props: Props) {
  const { estado, pieza, actuar } = props;
  const toca = loQueToca(estado);
  const lado = estado.fin?.tipo === 'sale' ? estado.fin.respuesta : null;
  return (
    <div className="bucle banco__desliza">
      <SueloDibujado {...props} />
      {toca === null ? (
        <p className="bucle__tarea">ya no queda suelo por cubrir</p>
      ) : (
        actuar !== null && (
          <p className="bucle__tarea">
            <button
              type="button"
              className="toque bucle__cortar"
              onClick={() => {
                actuar({ tipo: 'vuelta' });
              }}
            >
              corta cuadrados de {toca}
            </button>
          </p>
        )
      )}
      <div className="bucle__alPie">
        <Cuentas {...props} />
        <p {...pieza('baldosa')}>
          La baldosa más grande{' '}
          <span className="apilado">
            <b data-valor>{lado === null ? SIN_SABER : `mide ${lado} cm`}</b>
            <b className="apilado__moldes" aria-hidden="true">
              <Molde texto={SIN_SABER} />
            </b>
          </span>
        </p>
      </div>
    </div>
  );
}

/** Una marca a mano: el visto de lo que aguanta o el aspa de lo que se ha roto. */
function Marca({ bien }: { readonly bien: boolean }) {
  return (
    <svg
      className="bucle__marca"
      viewBox="0 0 16 16"
      role="img"
      aria-label={bien ? 'sí' : 'no'}
      data-bien={bien ? '' : undefined}
    >
      <path
        d={
          bien
            ? 'M2.4 8.6C4 9.8 5.4 11.4 6.4 13.2 8 9 10.4 5.4 13.8 2.6'
            : 'M3 3.2C6.2 6 9.6 9.4 13 13.2M12.8 2.6C9.8 6.4 6.6 9.8 3 13'
        }
      />
    </svg>
  );
}

function Lineas({ estado: { configuracion }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { cuerpo, guarda } = configuracion;
  return (
    <pre className="bucle__lineas" {...pieza('bucle')}>
      <code>
        while (<span {...pieza('bucle/condicion')}>{GUARDAS[guarda].codigo}</span>) {'{\n'}
        <span className="bucle__cuerpo" {...pieza('bucle/cuerpo')}>
          {CUERPOS[cuerpo].codigo}
        </span>
        {'}'}
      </code>
    </pre>
  );
}

/** Una fila por vuelta, y la última es la pareja de ahora. A la derecha, las dos cosas que se vigilan. */
function Vueltas({ estado: { vueltas, actual }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const lista = useAsomar<HTMLDivElement>('[data-ultima]', vueltas.length);
  return (
    <div className="bucle__tabla">
      <div className="bucle__cabecera">
        <span aria-hidden="true" />
        <i>a</i>
        <i>b</i>
        <span {...pieza('invariante')}>invariante</span>
        <span {...pieza('variante')}>tiene que bajar</span>
      </div>
      <div className="bucle__vueltas banco__desliza" ref={lista} {...pieza('vueltas')}>
        {vueltas.map(({ antes, mcd, invariante, variante }, lugar) => {
          const numero = lugar + 1;
          return (
            <div
              key={numero}
              className="bucle__vuelta"
              data-ultima={numero === vueltas.length ? '' : undefined}
            >
              <span className="bucle__numero" {...pieza(`vueltas/vuelta-${numero}`)}>
                {numero}
              </span>
              <span>{antes.a}</span>
              <span>{antes.b}</span>
              <span className="bucle__vigilada">
                {mcd} <Marca bien={invariante} />
              </span>
              <span className="bucle__vigilada">
                {variante.antes} → {variante.despues} <Marca bien={variante.baja} />
              </span>
            </div>
          );
        })}
      </div>
      <div className="bucle__vuelta" data-ahora="">
        <span aria-hidden="true" />
        <span data-valor {...pieza('a')}>
          {actual.a}
        </span>
        <span data-valor {...pieza('b')}>
          {actual.b}
        </span>
      </div>
    </div>
  );
}

/** Lo que hace el bucle ahora, dicho con las palabras de su pieza. */
function comoAcaba({ fin }: Props['estado']): readonly [string, string] {
  if (fin === null) return ['El bucle está', 'en marcha'];
  switch (fin.tipo) {
    case 'sale':
      return ['El bucle sale y', `contesta ${fin.respuesta}`];
    case 'se-repite':
      return ['El bucle se repite y', 'no acaba'];
    case 'divide-entre-cero':
      return ['El bucle', 'divide entre 0'];
    case 'tope':
      return ['El bucle lleva cien vueltas', 'sin acabar'];
  }
}

function Vigilado(props: Props) {
  const { estado, pieza, actuar } = props;
  const { fin } = estado;
  const [quien, que] = comoAcaba(estado);
  return (
    <div className="bucle bucle--vigilado banco__desliza">
      <Lineas {...props} />
      <SueloDibujado {...props} actuar={null} />
      <Vueltas {...props} />
      <p className="bucle__final">
        {quien}{' '}
        <b data-valor {...pieza('final')}>
          {que}
        </b>
        {fin?.tipo === 'sale' && <Marca bien={fin.veredicto !== 'mala'} />}
        {fin === null && actuar !== null && (
          <button
            type="button"
            className="toque"
            onClick={() => {
              actuar({ tipo: 'vuelta' });
            }}
          >
            dale otra vuelta
          </button>
        )}
      </p>
    </div>
  );
}

function Vista(props: Props) {
  return props.estado.enElSuelo ? <EnElSuelo {...props} /> : <Vigilado {...props} />;
}

const esCuerpo = (valor: string): valor is IdCuerpo => valor in CUERPOS;
const esGuarda = (valor: string): valor is IdGuarda => valor in GUARDAS;

export default registrarVista(mesaDelBucle, {
  Vista,
  ajustables: ['tres-vueltas', 'tus-cambios'],
  ajustes: [
    {
      clase: 'texto',
      id: 'a',
      rotulo: '`a`, el primer número',
      renglones: 1,
      leer: ({ a }) => String(a),
      poner: (configuracion, escrito) => ajustarNumero(configuracion, 'a', escrito),
    },
    {
      clase: 'texto',
      id: 'b',
      rotulo: '`b`, el segundo número',
      renglones: 1,
      leer: ({ b }) => String(b),
      poner: (configuracion, escrito) => ajustarNumero(configuracion, 'b', escrito),
    },
    {
      clase: 'elegir',
      id: 'cuerpo',
      rotulo: 'En cada vuelta',
      opciones: Object.entries(CUERPOS).map(([valor, { texto }]) => ({ valor, rotulo: texto })),
      leer: ({ cuerpo }) => cuerpo,
      poner: (configuracion, valor) =>
        esCuerpo(valor) ? { ...configuracion, cuerpo: valor } : configuracion,
    },
    {
      clase: 'elegir',
      id: 'guarda',
      rotulo: 'Da vueltas',
      opciones: Object.entries(GUARDAS).map(([valor, { seLee }]) => ({ valor, rotulo: seLee })),
      leer: ({ guarda }) => guarda,
      poner: (configuracion, valor) =>
        esGuarda(valor) ? { ...configuracion, guarda: valor } : configuracion,
    },
  ],
});
