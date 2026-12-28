/**
 * Arriba, la última compilación con las T encajadas. El pie de la fuente lleva un diente por cada letra que usa, y el
 * brazo del compilador, un hueco por cada una que conoce: si falta uno, no entra. Debajo, el estante es un árbol de
 * familia en el que cada archivo cuelga del que lo ha compilado. Sus cuatro cifras van también dibujadas, y así se ve de
 * lejos cuáles son iguales.
 */
import { useState } from 'react';
import {
  FUENTES,
  NUMERO_DE,
  TODAS_LAS_FUENTES,
} from '#dominio/instrumentos/ins-compilador-que-aprende/fuentes.ts';
import type { IdFuente, Letra } from '#dominio/instrumentos/ins-compilador-que-aprende/fuentes.ts';
import { mesaDelCompiladorQueAprende } from '#dominio/instrumentos/ins-compilador-que-aprende/instrumento.ts';
import { compilar, huella, motor } from '#dominio/instrumentos/ins-compilador-que-aprende/motor.ts';
import type {
  Binario,
  Estado,
  Mano,
  Suceso,
} from '#dominio/instrumentos/ins-compilador-que-aprende/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import { Huella } from './Huella.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelCompiladorQueAprende>;

const LETRAS: readonly Letra[] = ['n', 'a', 'v'];

const enArroba = (letras: readonly Letra[]): string => letras.map((letra) => `@${letra}`).join(' ');

const delEstante = ({ estante }: Estado, nombre: string | null): Binario | undefined =>
  estante.find((uno) => uno.nombre === nombre);

/** Lo que imprime un programa ya compilado, renglón a renglón. */
const imprime = ({ recuerdos }: Binario): readonly string[] =>
  recuerdos ? ['recuerdos del compilador', 'hola'] : ['hola'];

/* — Lo que hay en la mesa ————————————————————————————————————————————————— */

interface Compilacion {
  readonly que: 'compila';
  readonly fuente: IdFuente;
  readonly con: Binario;
  /** Lo que ha salido, por qué no ha salido nada, o `null` si todavía no se ha compilado. */
  readonly sale: Binario | 'falta-una-letra' | 'sale-dos-veces' | null;
}

interface Pareja {
  readonly que: 'compara';
  readonly uno: Binario;
  readonly otro: Binario;
  readonly hecha: boolean;
}

type EnLaMesa = Compilacion | Pareja;

/** Lo que ha elegido el lector y todavía no ha hecho. Vale solo en el paso en el que lo eligió. */
type Elegido =
  | { readonly que: 'compila'; readonly fuente: IdFuente; readonly con: string }
  | { readonly que: 'compara'; readonly uno: string; readonly otro: string };

function compilacion(
  estado: Estado,
  fuente: IdFuente,
  con: string | null,
  sale: Compilacion['sale'],
): Compilacion | null {
  const compilador = delEstante(estado, con);
  return compilador === undefined ? null : { que: 'compila', fuente, con: compilador, sale };
}

function pareja(estado: Estado, primero: string, segundo: string): Pareja | null {
  const [uno, otro] = [delEstante(estado, primero), delEstante(estado, segundo)];
  if (uno === undefined || otro === undefined) return null;
  const hecha = estado.comparaciones.some(
    (una) => [una.uno, una.otro].includes(primero) && [una.uno, una.otro].includes(segundo),
  );
  return { que: 'compara', uno, otro, hecha };
}

/** Lo que se acaba de hacer. Al principio, lo primero de la lista, con las T todavía separadas. */
function loUltimo(estado: Estado, sucesos: readonly Suceso[]): EnLaMesa | null {
  const ultimo = sucesos.at(-1);
  switch (ultimo?.tipo) {
    case 'no-la-conoce':
      return compilacion(estado, ultimo.fuente, ultimo.con, 'falta-una-letra');
    case 'dos-veces':
      return compilacion(estado, ultimo.fuente, ultimo.con, 'sale-dos-veces');
    case 'comparados':
      return pareja(estado, ultimo.comparacion.uno, ultimo.comparacion.otro);
    case 'compilado':
    case 'no-hace-falta':
    case undefined: {
      const [siguiente] = estado.guion;
      if (ultimo === undefined && siguiente?.tipo === 'compila')
        return compilacion(estado, siguiente.fuente, siguiente.con, null);
      const hecho = estado.estante.findLast(({ por }) => por !== null);
      return hecho === undefined || hecho.fuente === null
        ? null
        : compilacion(estado, hecho.fuente, hecho.por, hecho);
    }
  }
}

const loElegido = (estado: Estado, elegido: Elegido): EnLaMesa | null =>
  elegido.que === 'compara'
    ? pareja(estado, elegido.uno, elegido.otro)
    : compilacion(estado, elegido.fuente, elegido.con, null);

const losQueCompilan = ({ estante }: Estado): readonly string[] =>
  estante.filter(({ hace }) => hace === 'compila').map(({ nombre }) => nombre);

/** Lo que toca en la historia. Cuando se acaba, volver a compilar con el último. */
function propuesta(estado: Estado): Elegido {
  const [siguiente] = estado.guion;
  if (siguiente?.tipo === 'compila') return { que: 'compila', fuente: siguiente.fuente, con: siguiente.con };
  if (siguiente?.tipo === 'compara') return { que: 'compara', uno: siguiente.uno, otro: siguiente.otro };
  return { que: 'compila', fuente: 'arroba', con: losQueCompilan(estado).at(-1) ?? '' };
}

type Reparto = Pick<Props, 'estado' | 'pieza' | 'relacion'>;

/** Lo último que ha dicho `cmp`, si ya ha dicho algo. */
function Parecer({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const ultima = estado.comparaciones.at(-1);
  if (ultima === undefined) return null;
  return (
    <p className="compila-parecer" {...pieza('comparacion')}>
      <span data-valor>{`${ultima.uno} ${ultima.iguales ? '=' : '≠'} ${ultima.otro}`}</span>
    </p>
  );
}

/* — Las T ———————————————————————————————————————————————————————————————— */

const Flecha = () => (
  <i className="compila-flecha" aria-hidden="true">
    →
  </i>
);

/** Los brazos de una T: las letras que lee y quién escribe lo que salga de ella. */
const Brazos = ({ lee, remata }: { readonly lee: readonly Letra[]; readonly remata: Mano }) => (
  <span className="compila-brazos">
    <b>
      <i>lee </i>
      {enArroba(lee)}
    </b>
    <Flecha />
    <b>
      <i>remata </i>
      {remata}
    </b>
  </span>
);

/** Un programa no tiene brazos. Tiene una pantalla con lo que imprime. */
const Pantalla = ({ renglones }: { readonly renglones: readonly string[] }) => (
  <span className="compila-brazos compila-pantalla">
    {renglones.map((renglon) => (
      <span key={renglon}>{renglon}</span>
    ))}
  </span>
);

/** Los dientes de lo que usa una fuente, o los huecos de lo que conoce un compilador, cada letra a su altura. */
const Encaje = ({
  clase,
  letras,
  falta,
}: {
  readonly clase: 'dientes' | 'huecos';
  readonly letras: readonly Letra[];
  readonly falta?: Letra | undefined;
}) => (
  <span className={`compila-${clase}`}>
    {LETRAS.map((letra) => (
      <span key={letra} data-esta={letra === falta ? 'mal' : letras.includes(letra) ? 'si' : 'no'}>
        {letras.includes(letra) ? `@${letra}` : ''}
      </span>
    ))}
  </span>
);

function Tes({ mesa, relacion }: { readonly mesa: Compilacion } & Pick<Props, 'relacion'>) {
  const { fuente, con, sale } = mesa;
  const { archivo, usa, conoce, linea } = FUENTES[fuente];
  const hecho = typeof sale === 'string' ? null : sale;
  const falta = sale === 'falta-una-letra' ? usa.find((una) => !con.conoce.includes(una)) : undefined;
  return (
    <>
      <div
        className="compila-te compila-fuente"
        data-dentro={sale === null || falta !== undefined ? undefined : ''}
        {...(hecho === null ? {} : relacion(`fuentes/${fuente}`, `estante/${hecho.nombre}`))}
      >
        <b className="compila-nombre">{archivo}</b>
        {conoce === null ? (
          <Pantalla renglones={['hola']} />
        ) : (
          <Brazos lee={conoce} remata={compilar(fuente, con, '').remata} />
        )}
        <span className="compila-pie">
          <Encaje clase="dientes" letras={usa} falta={falta} />
        </span>
      </div>
      <div className="compila-te compila-trabaja">
        <span className="compila-brazos">
          <Encaje clase="huecos" letras={con.conoce} />
          <Flecha />
          <b>
            <i>remata </i>
            {con.remata}
          </b>
        </span>
        <span className="compila-pie">
          <Huella cifras={huella(con)} />
        </span>
        <b className="compila-nombre">{con.nombre}</b>
      </div>
      {hecho === null ? (
        <div className="compila-te compila-sale" data-vacia>
          <span className="compila-brazos">{sale !== null && 'no sale nada'}</span>
          <span className="compila-pie" />
        </div>
      ) : (
        <div
          className="compila-te compila-sale"
          {...relacion(`estante/${hecho.nombre}`, `estante/${con.nombre}`)}
        >
          <b className="compila-nombre">{hecho.nombre}</b>
          {hecho.hace === 'compila' ? (
            <Brazos lee={hecho.conoce} remata={hecho.remata} />
          ) : (
            <Pantalla renglones={imprime(hecho)} />
          )}
          <span className="compila-pie">
            <Huella cifras={huella(hecho)} />
            <small>{hecho.mano}</small>
          </span>
        </div>
      )}
      <code className="compila-linea">{linea}</code>
    </>
  );
}

/* — Dos archivos, cifra a cifra ——————————————————————————————————————————— */

const ESCRITO_POR: Readonly<Record<Mano, string>> = {
  gcc: 'lo ha escrito gcc',
  clang: 'lo ha escrito clang',
  python: 'es de Python',
};

function Comparados({
  mesa: { uno, otro, hecha },
  estado,
  relacion,
}: { readonly mesa: Pareja } & Pick<Props, 'estado' | 'relacion'>) {
  const ultima = estado.comparaciones.at(-1);
  const lado = (cual: Binario, contra: Binario) => (
    <div
      className="compila-lado"
      {...(ultima !== undefined && [ultima.uno, ultima.otro].includes(cual.nombre)
        ? relacion('comparacion', `estante/${cual.nombre}`)
        : {})}
    >
      <b className="compila-nombre">{cual.nombre}</b>
      <Huella cifras={huella(cual)} {...(hecha ? { contra: huella(contra) } : {})} />
      <small>
        <b>{huella(cual)}</b> {ESCRITO_POR[cual.mano]}
      </small>
    </div>
  );
  return (
    <>
      {lado(uno, otro)}
      <b className="compila-signo">{!hecha ? '?' : huella(uno) === huella(otro) ? '=' : '≠'}</b>
      {lado(otro, uno)}
    </>
  );
}

/* — El estante ——————————————————————————————————————————————————————————— */

type EnElEstante = Reparto & {
  /** El que acaba de salir, y los que se están usando. */
  readonly nuevo: string | null;
  readonly usados: readonly string[];
};

function Archivo({
  binario,
  estado,
  nuevo,
  usados,
  pieza,
  relacion,
}: { readonly binario: Binario } & EnElEstante) {
  const { nombre, hace, conoce, fuente, mano } = binario;
  const id = `estante/${nombre}`;
  const cifras = huella(binario);
  const iguales = estado.comparaciones.flatMap((una) =>
    !una.iguales ? [] : una.uno === nombre ? [una.otro] : una.otro === nombre ? [una.uno] : [],
  );
  return (
    <div
      className="compila-archivo"
      data-actual={nombre === nuevo ? '' : undefined}
      data-usado={usados.includes(nombre) ? '' : undefined}
      {...pieza(id)}
    >
      <p>
        <span>
          <b>{nombre}</b>
          {iguales.map((otro) => (
            <span key={otro} {...relacion(id, `estante/${otro}`)}>{` = ${otro}`}</span>
          ))}
        </span>
        {fuente !== null && <small>{FUENTES[fuente].archivo}</small>}
      </p>
      {hace === 'compila' ? (
        <span className="compila-letras" {...pieza(`${id}/letras`)}>
          {enArroba(conoce)}
        </span>
      ) : (
        <span className="compila-imprime">{imprime(binario).join(', ')}</span>
      )}
      <span className="compila-bytes" {...pieza(`${id}/bytes`)}>
        <Huella cifras={cifras} />
        <b>{cifras}</b>
        <small>{mano}</small>
      </span>
    </div>
  );
}

/** Un archivo y, colgando de él, los que ha compilado. */
function Rama({ binario, ...reparto }: { readonly binario: Binario } & EnElEstante) {
  const { estado, relacion } = reparto;
  const { nombre } = binario;
  const hijos = estado.estante.filter(({ por }) => por === nombre);
  return (
    <div className="compila-rama">
      <Archivo binario={binario} {...reparto} />
      {hijos.length > 0 && (
        <div className="compila-hijos">
          {hijos.map((hijo) => (
            <div key={hijo.nombre} className="compila-hijo">
              <i {...relacion(`estante/${hijo.nombre}`, `estante/${nombre}`)} />
              <Rama binario={hijo} {...reparto} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Cuántos habrá en el estante cuando acabe la historia. Se les guarda el sitio desde el principio. */
function cuantosHabra(estado: Estado): number {
  const accion = motor.siguiente(estado);
  return accion === null ? estado.estante.length : cuantosHabra(motor.reducir(estado, accion).estado);
}

/* — Los mandos ——————————————————————————————————————————————————————————— */

/** Una frase con dos huecos: se compila una fuente con un compilador, o se compara un archivo con otro. */
function Mandos({
  estado,
  elegido,
  elegir,
  actuar,
}: {
  readonly elegido: Elegido;
  readonly elegir: (elegido: Elegido) => void;
} & Pick<Props, 'estado' | 'actuar'>) {
  const nombres = estado.estante.map(({ nombre }) => nombre);
  const compila = elegido.que === 'compila';
  const primero = compila ? FUENTES[elegido.fuente].archivo : elegido.uno;
  const segundo = compila ? elegido.con : elegido.otro;
  const segundos = compila ? losQueCompilan(estado) : nombres.filter((nombre) => nombre !== primero);
  const deLaHistoria = estado.guion[0];
  const esLaQueToca =
    deLaHistoria?.tipo === 'compila'
      ? compila && deLaHistoria.fuente === elegido.fuente && deLaHistoria.con === segundo
      : deLaHistoria?.tipo === 'compara' && deLaHistoria.uno === primero && deLaHistoria.otro === segundo;
  const cambiarElPrimero = (nombre: string): void => {
    const fuente = TODAS_LAS_FUENTES.find((una) => FUENTES[una].archivo === nombre);
    if (fuente !== undefined) {
      const con = losQueCompilan(estado).find((uno) => uno === segundo) ?? losQueCompilan(estado).at(-1);
      if (con !== undefined) elegir({ que: 'compila', fuente, con });
      return;
    }
    const otro =
      segundo !== nombre && nombres.includes(segundo) ? segundo : nombres.findLast((uno) => uno !== nombre);
    if (otro !== undefined) elegir({ que: 'compara', uno: nombre, otro });
  };
  return (
    <div className="compila-mandos">
      <select
        aria-label="Lo que se compila o se compara"
        disabled={actuar === null}
        value={primero}
        onChange={(evento) => {
          cambiarElPrimero(evento.target.value);
        }}
      >
        <optgroup label="Compilar una fuente">
          {TODAS_LAS_FUENTES.map((una) => (
            <option key={una}>{FUENTES[una].archivo}</option>
          ))}
        </optgroup>
        <optgroup label="Comparar un archivo" disabled={nombres.length < 2}>
          {nombres.map((uno) => (
            <option key={uno}>{uno}</option>
          ))}
        </optgroup>
      </select>
      <span>con</span>
      <select
        aria-label="Con qué"
        disabled={actuar === null}
        value={segundo}
        onChange={(evento) => {
          const { value } = evento.target;
          elegir(compila ? { ...elegido, con: value } : { ...elegido, otro: value });
        }}
      >
        {segundos.map((uno) => (
          <option key={uno}>{uno}</option>
        ))}
      </select>
      <button
        type="button"
        disabled={actuar === null}
        onClick={() => {
          actuar?.(
            esLaQueToca
              ? { tipo: 'sigue' }
              : compila
                ? { tipo: 'compila', fuente: elegido.fuente, con: segundo, nombre: null }
                : { tipo: 'compara', uno: primero, otro: segundo },
          );
        }}
      >
        {compila ? 'Compila' : 'Compara'}
      </button>
    </div>
  );
}

/* — Todo ————————————————————————————————————————————————————————————————— */

function Vista({ estado, sucesos, paso, pieza, relacion, actuar, medio }: Props) {
  const [suyo, setSuyo] = useState<{ readonly paso: number; readonly que: Elegido } | null>(null);
  const elegido = suyo?.paso === paso ? suyo.que : null;
  // En la mesa está lo último que se ha hecho, o lo que el lector acaba de elegir.
  const mesa = (elegido === null ? null : loElegido(estado, elegido)) ?? loUltimo(estado, sucesos);
  const raices = estado.estante.filter(({ por }) => delEstante(estado, por) === undefined);
  const nuevo = mesa?.que === 'compila' && typeof mesa.sale === 'object' ? (mesa.sale?.nombre ?? null) : null;
  const usados =
    mesa === null ? [] : mesa.que === 'compila' ? [mesa.con.nombre] : [mesa.uno.nombre, mesa.otro.nombre];
  const sitio: Medidas = { '--sitio': cuantosHabra(estado) };
  return (
    <Dibujo paso={paso}>
      <div className="compila-fuentes" {...pieza('fuentes')}>
        {TODAS_LAS_FUENTES.map((id) => (
          <span
            key={id}
            className="formas-caja"
            data-marca={mesa?.que === 'compila' && mesa.fuente === id ? 'usada' : undefined}
            {...pieza(`fuentes/${id}`)}
          >
            {id}
            <span>.arr</span>
          </span>
        ))}
      </div>
      <div className="compila-mesa" data-que={mesa?.que}>
        {mesa?.que === 'compila' && <Tes mesa={mesa} relacion={relacion} />}
        {mesa?.que === 'compara' && <Comparados mesa={mesa} estado={estado} relacion={relacion} />}
        <Parecer estado={estado} pieza={pieza} />
      </div>
      <Cede minimo={4}>
        <div className="compila-estante" style={sitio} {...pieza('estante')}>
          {raices.map((binario) => (
            <Rama
              key={binario.nombre}
              binario={binario}
              estado={estado}
              nuevo={nuevo}
              usados={usados}
              pieza={pieza}
              relacion={relacion}
            />
          ))}
        </div>
      </Cede>
      {medio === 'pantalla' && (
        <Mandos
          estado={estado}
          elegido={elegido ?? propuesta(estado)}
          elegir={(que) => {
            setSuyo({ paso, que });
          }}
          actuar={actuar}
        />
      )}
    </Dibujo>
  );
}

/** La fuente va a lo que sale. El 11 de `@v` viene de la fuente la primera vez, y después, del compilador. */
function viajes({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'compilado') return [];
    const { nombre, fuente, por, conoce } = suceso.binario;
    if (fuente === null || por === null) return [];
    const { usa, archivo } = FUENTES[fuente];
    const deLaFuente: Viaje = { desde: `fuentes/${fuente}`, hacia: `estante/${nombre}`, que: archivo };
    if (!conoce.includes('v')) return [deLaFuente];
    return [
      deLaFuente,
      {
        desde: usa.includes('v') ? `estante/${por}` : `fuentes/${fuente}`,
        hacia: `estante/${nombre}/letras`,
        que: `@v = ${String(NUMERO_DE.v)}`,
      },
    ];
  });
}

export default registrarVista(mesaDelCompiladorQueAprende, { Vista, viajes });
