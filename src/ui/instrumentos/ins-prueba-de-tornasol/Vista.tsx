/**
 * Dos hilos a los lados y la L2 en medio, con una columna por variable. A los lados, cada hilo tiene sus dos peticiones en el
 * orden del programa. En el centro van de arriba abajo en el orden en que llegan, así que una petición que adelanta a otra se
 * ve como dos líneas que se cruzan. La columna se llena desde que llega la escritura, y a qué altura cae una lectura dice si
 * ha visto lo nuevo o lo viejo.
 *
 * La valla de bloque no sale de la caja de su hilo. La de GPU llega hasta la L2, pasa por debajo de la primera petición, y la
 * segunda se queda siempre por debajo de ella.
 */
import type { ReactNode } from 'react';
import {
  enlacesDe,
  enMiles,
  LO_RARO,
  mesaDeLaPruebaDeTornasol,
  NOMBRE_DE_PRUEBA,
  porQueNo,
} from '#dominio/instrumentos/ins-prueba-de-tornasol/instrumento.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-prueba-de-tornasol/instrumento.ts';
import {
  accesosDe,
  conValla,
  HILOS,
  llegaAlOtro,
  permite,
  PRUEBAS,
  TODAS,
  VALLAS,
} from '#dominio/instrumentos/ins-prueba-de-tornasol/reglas.ts';
import type {
  Hilo,
  IdAcceso,
  Puesto,
  Valla,
  Variable,
} from '#dominio/instrumentos/ins-prueba-de-tornasol/reglas.ts';
import {
  loQueHaVisto,
  MEDIDAS,
  quienLaRetiene,
  saleLoRaro,
} from '#dominio/instrumentos/ins-prueba-de-tornasol/tarjeta.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLaPruebaDeTornasol>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — Dónde va cada cosa, en tantos por ciento del dibujo de las líneas ———————————————— */

/** Donde empiezan las columnas de la L2, debajo de sus nombres. */
const CIMA = 12;
/** Lo que ocupa cada llegada. */
const PELDANO = (100 - CIMA) / 4;
const alturaDeLlegada = (lugar: number): number => CIMA + (lugar + 0.5) * PELDANO;
const debajoDe = ({ llegadas }: Estado, id: IdAcceso): number => CIMA + (llegadas.indexOf(id) + 1) * PELDANO;
/** A qué altura sale cada petición, y a cuál está la valla. */
const SALE = { primera: 20, segunda: 80, valla: 50 } as const;
const alturaDe = ({ id }: Puesto): number => (id.endsWith('/primera') ? SALE.primera : SALE.segunda);

const variablesDe = ({ prueba }: Estado): readonly Variable[] => [
  ...new Set(accesosDe(prueba).map(({ acceso }) => acceso.en)),
];
/** El centro de la columna de una variable. */
function dondeCae(estado: Estado, variable: Variable): number {
  const variables = variablesDe(estado);
  return variables.length === 1 ? 50 : variables.indexOf(variable) === 0 ? 39 : 61;
}
const enSuSitio = (x: number, y: number): Medidas => ({ '--x': `${x}%`, '--y': `${y}%` });

/* — Los hilos ———————————————————————————————————————————————————————————————— */

const EN_LA_VALLA: Readonly<Record<Valla, string>> = {
  ninguna: '',
  bloque: 'bloque',
  gpu: 'GPU',
  'gpu-sc': 'GPU, sc',
};

function Peticion({ estado, suyo, pieza }: { readonly suyo: Puesto } & Con<'estado' | 'pieza'>) {
  const { prueba, valla, llegadas } = estado;
  const { id, acceso } = suyo;
  const visto = loQueHaVisto(prueba, llegadas)[id];
  const por = quienLaRetiene(prueba, valla, llegadas, suyo);
  const esLaUltima = llegadas.at(-1) === id;
  const espera = por === 'valla' ? 'espera' : por === 'delante' ? 'en cola' : 'en camino';
  return (
    <span
      className="formas-caja tornasol-peticion"
      data-marca={esLaUltima ? 'usada' : undefined}
      data-actual={esLaUltima ? '' : undefined}
      {...pieza(id)}
    >
      <span>{acceso.clase}</span>
      <b>{acceso.en}</b>
      <small data-visto={visto} data-valor>
        {llegadas.includes(id) ? (visto ?? 'llegada') : espera}
      </small>
    </span>
  );
}

function ElHilo({ estado, hilo, pieza }: { readonly hilo: Hilo } & Con<'estado' | 'pieza'>) {
  const { prueba, valla } = estado;
  return (
    <div className="tornasol-hilo" data-hilo={hilo}>
      <p>
        <span {...pieza(hilo)}>{hilo}</span>
      </p>
      <div className="tornasol-programa">
        {accesosDe(prueba)
          .filter((suyo) => suyo.hilo === hilo)
          .map((suyo) => (
            <Peticion key={suyo.id} estado={estado} suyo={suyo} pieza={pieza} />
          ))}
        {valla !== 'ninguna' && conValla(prueba, valla).includes(hilo) && (
          <span className="tornasol-valla" data-valla={valla} {...pieza(`${hilo}/valla`)}>
            {EN_LA_VALLA[valla]}
          </span>
        )}
      </div>
    </div>
  );
}

/* — El camino hasta la L2 ————————————————————————————————————————————————————— */

/** Las que siguen en el aire. Se toca una, y es la siguiente en llegar. */
function EnElAire({ estado, actuar, medio }: Con<'estado' | 'actuar' | 'medio'>) {
  const { prueba, valla, llegadas } = estado;
  return accesosDe(prueba)
    .filter(({ id }) => !llegadas.includes(id))
    .map((suyo) => {
      const { id, hilo, acceso } = suyo;
      const retenida = quienLaRetiene(prueba, valla, llegadas, suyo) !== null;
      const suyos = { className: 'tornasol-sobre', 'data-hilo': hilo, style: enSuSitio(0, alturaDe(suyo)) };
      const sobre = (
        <svg viewBox="0 0 24 16" aria-hidden="true" data-clase={acceso.clase}>
          <path d="M1 1h22v14H1z" />
          <path d={acceso.clase === 'escribe' ? 'M1 1l11 8 11-8' : 'M1 15l8-7M23 15l-8-7M1 1l11 8 11-8'} />
        </svg>
      );
      return medio === 'papel' || retenida ? (
        <span key={id} {...suyos} data-retenida={retenida ? '' : undefined}>
          {sobre}
        </span>
      ) : (
        <button
          key={id}
          type="button"
          {...suyos}
          disabled={actuar === null}
          aria-label={mesaDeLaPruebaDeTornasol.motor
            .describir({ tipo: 'llega', cual: id }, estado)
            .replaceAll('`', '')}
          onClick={() => actuar?.({ tipo: 'llega', cual: id })}
        >
          {sobre}
        </button>
      );
    });
}

/** Las líneas de las que han llegado, las vallas de GPU y la flecha que las enlaza. */
function Lineas({ estado, relacion }: Con<'estado' | 'relacion'>) {
  const { prueba, valla, llegadas } = estado;
  return (
    <svg className="tornasol-lineas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {accesosDe(prueba)
        .filter(({ id }) => llegadas.includes(id))
        .map((suyo) => {
          const { id, hilo, acceso } = suyo;
          const lugar = llegadas.indexOf(id);
          return (
            <path
              key={id}
              d={`M${hilo === 'uno' ? 0 : 100} ${alturaDe(suyo)}L${dondeCae(estado, acceso.en)} ${alturaDeLlegada(lugar)}`}
              data-ultima={lugar === llegadas.length - 1 ? '' : undefined}
              {...relacion(id, `l2/${acceso.en}`)}
            />
          );
        })}
      {llegaAlOtro(valla) &&
        conValla(prueba, valla).map((hilo) => {
          const primera: IdAcceso = `${hilo}/primera`;
          const [sale, fuera, dentro, centro] = hilo === 'uno' ? [0, 12, 29, 49] : [100, 88, 71, 51];
          // Mientras la primera no llega, la valla está cerrada y no pasa de la puerta.
          const sigue = llegadas.includes(primera)
            ? `L${dentro} ${debajoDe(estado, primera)}H${centro}`
            : `H${fuera}`;
          return (
            <path
              key={hilo}
              className="tornasol-barrera"
              d={`M${sale} ${SALE.valla}${sigue}`}
              data-valla={valla}
            />
          );
        })}
      {enlacesDe(estado).map(({ antes, despues }) => (
        <path
          key={antes}
          className="tornasol-enlace"
          d={`M50 ${debajoDe(estado, `${antes}/primera`)}V${debajoDe(estado, `${despues}/primera`)}`}
          {...relacion(`${antes}/valla`, `${despues}/valla`)}
        />
      ))}
    </svg>
  );
}

function LaL2({
  estado,
  pieza,
  relacion,
  actuar,
  medio,
}: Con<'estado' | 'pieza' | 'relacion' | 'actuar' | 'medio'>) {
  const { prueba, llegadas } = estado;
  const variables = variablesDe(estado);
  const accesos = accesosDe(prueba);
  /** Desde dónde está llena la columna de una variable. */
  const llenaDesde = (variable: Variable): Medidas => {
    const escritura = accesos.find(({ acceso }) => acceso.clase === 'escribe' && acceso.en === variable);
    const lugar = escritura === undefined ? -1 : llegadas.indexOf(escritura.id);
    return { '--desde': lugar === -1 ? '100%' : `${(lugar + 0.5) * 25}%` };
  };
  return (
    <div className="tornasol-camino">
      <p>
        <span>
          L2 <small>por orden de llegada</small>
        </span>
      </p>
      <div className="tornasol-llegadas">
        <div className="tornasol-l2" data-cuantas={variables.length} {...pieza('l2')}>
          {variables.map((variable) => (
            <span
              key={variable}
              className="tornasol-linea"
              style={llenaDesde(variable)}
              {...pieza(`l2/${variable}`)}
            >
              <b>{variable}</b>
              <i>
                <i />
              </i>
            </span>
          ))}
        </div>
        <Lineas estado={estado} relacion={relacion} />
        {accesos
          .filter(({ id }) => llegadas.includes(id))
          .map(({ id, acceso }) => (
            <i
              key={id}
              className="tornasol-marca"
              data-clase={acceso.clase}
              style={enSuSitio(dondeCae(estado, acceso.en), alturaDeLlegada(llegadas.indexOf(id)))}
            />
          ))}
        {enlacesDe(estado).map(({ despues }) => (
          <i
            key={despues}
            className="tornasol-punta"
            style={enSuSitio(50, debajoDe(estado, `${despues}/primera`))}
          />
        ))}
        <EnElAire estado={estado} actuar={actuar} medio={medio} />
      </div>
    </div>
  );
}

/* — Lo que se elige y lo que sale —————————————————————————————————————————————— */

function LasPruebas({ estado, actuar }: Con<'estado' | 'actuar'>) {
  return (
    <div className="tornasol-pruebas" role="group" aria-label="La prueba">
      {TODAS.map((prueba) => (
        <button
          key={prueba}
          type="button"
          aria-pressed={prueba === estado.prueba}
          disabled={actuar === null}
          onClick={() => actuar?.({ tipo: 'prueba', prueba })}
        >
          {NOMBRE_DE_PRUEBA[prueba]}
        </button>
      ))}
    </div>
  );
}

const ROTULO_DE_VALLA: Readonly<Record<Valla, string>> = {
  ninguna: 'sin valla',
  bloque: 'de bloque',
  gpu: 'de GPU',
  'gpu-sc': 'GPU, sc',
};

/** Una casilla por valla: cuántas veces salió lo raro en la tarjeta, y si las reglas lo permiten. */
function LosCasos({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const { prueba } = estado;
  return (
    <div className="tornasol-casos">
      <p className="formas__titulo">
        <span {...pieza('casos')}>Veces que sale, de 65 millones</span>
      </p>
      {VALLAS.map((valla) => {
        const seDeja = permite(prueba, valla, PRUEBAS[prueba].raro);
        return (
          <div key={valla} data-elegida={valla === estado.valla ? '' : undefined}>
            {medio === 'papel' ? (
              <span className="tornasol-rotulo">{ROTULO_DE_VALLA[valla]}</span>
            ) : (
              <button
                type="button"
                aria-pressed={valla === estado.valla}
                disabled={actuar === null}
                onClick={() => actuar?.({ tipo: 'valla', valla })}
              >
                {ROTULO_DE_VALLA[valla]}
              </button>
            )}
            <span className="tornasol-caso" {...pieza(`casos/${valla}`)}>
              <b data-valor>{enMiles(MEDIDAS[prueba][valla])}</b>
              <small data-permitido={seDeja ? '' : undefined}>{seDeja ? 'permitido' : 'prohibido'}</small>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Lo que va entre comillas de código, con su letra. */
const conCodigo = (texto: string): readonly ReactNode[] =>
  texto.split('`').map((trozo, i) => (i % 2 === 1 ? <code key={i}>{trozo}</code> : trozo));

function ElResultado({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const { prueba, llegadas } = estado;
  const dice =
    llegadas.length < accesosDe(prueba).length
      ? 'Lo raro es que '
      : saleLoRaro(prueba, llegadas)
        ? 'Ha salido lo raro, que '
        : porQueNo(estado) === null
          ? 'No ha salido, pero las reglas permiten que '
          : 'No puede salir. Está prohibido que ';
  return (
    <div className="tornasol-final">
      <p {...pieza('resultado')}>
        <b data-valor>{dice}</b>
        {conCodigo(LO_RARO[prueba])}
      </p>
      {medio === 'pantalla' && (
        <button
          type="button"
          aria-label="Manda las peticiones otra vez"
          disabled={actuar === null || llegadas.length === 0}
          onClick={() => actuar?.({ tipo: 'repite' })}
        >
          otra vez
        </button>
      )}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, relacion, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    {medio === 'pantalla' ? (
      <LasPruebas estado={estado} actuar={actuar} />
    ) : (
      <p className="formas__titulo">La prueba: {NOMBRE_DE_PRUEBA[estado.prueba]}</p>
    )}
    <div className="tornasol-ancho banco__desliza">
      <div className="tornasol-mesa">
        {HILOS.map((hilo) => (
          <ElHilo key={hilo} estado={estado} hilo={hilo} pieza={pieza} />
        ))}
        <LaL2 estado={estado} pieza={pieza} relacion={relacion} actuar={actuar} medio={medio} />
      </div>
    </div>
    <LosCasos estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    <ElResultado estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
  </Dibujo>
);

/** Una escritura deja en la L2 lo nuevo, y una lectura se lleva lo que encuentra. */
function viajes({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'llegada') return [];
    const linea = `l2/${suceso.variable}`;
    return suceso.visto === null
      ? [{ desde: suceso.cual, hacia: linea, que: 'nuevo' }]
      : [{ desde: linea, hacia: suceso.cual, que: suceso.visto }];
  });
}

export default registrarVista(mesaDeLaPruebaDeTornasol, { Vista, viajes });
