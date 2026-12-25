/**
 * El diagrama de siempre, hecho con tiras de papel. Cada instrucción es una tira con sus cinco etapas, puesta en el
 * ciclo en que entra, y debajo lleva su texto. Los ciclos que se pierden van rayados. La tira que está en la mano se
 * sube, se baja o cambia de registros con los mandos de abajo, y la escalera se rehace.
 */
import { useState } from 'react';
import { mesaDelDiagrama } from '#dominio/instrumentos/ins-diagrama-de-ciclos/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import type { Estado, Hueco, Linea } from '#dominio/instrumentos/ins-diagrama-de-ciclos/motor.ts';
import {
  calculaLoMismo,
  escribirInstruccion,
  REGISTROS,
} from '#dominio/instrumentos/ins-diagrama-de-ciclos/programa.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import {
  ALTO_DE_CASILLA,
  cablesDe,
  ciclosDeLaRegla,
  laQueEspera,
  PASO,
  tirasDe,
  trozosDe,
} from './geometria.ts';
import type { Casilla, Tira } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelDiagrama>;
type Actuar = Props['actuar'];

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const textoDe = ({ instruccion }: Linea): string => escribirInstruccion(instruccion);
const conDosDecimales = escritor({ minimumFractionDigits: 2, maximumFractionDigits: 2 });

// — Las tiras ———————————————————————————————————————————————————————————————————————————————

function UnaCasilla({ etapa, ciclos, cuando, llega, espera }: Casilla) {
  const medidas: Medidas = { '--ciclos': ciclos };
  return (
    <span
      className="ciclos-casilla"
      style={medidas}
      data-cuando={cuando}
      data-llega={llega ?? undefined}
      data-espera={si(espera !== null)}
    >
      {/* Donde MEM no cabe, se ve la M. */}
      <b data-larga={si(etapa === 'MEM')}>{etapa}</b>
      {etapa === 'MEM' && <b data-corta="">M</b>}
      {espera !== null && espera !== '' && <small>{espera}</small>}
    </span>
  );
}

function UnaTira({
  tira: { linea, entra, dura, casillas, libres },
  lugar,
  enLaMano,
  pieza,
  alCoger,
}: Pick<Props, 'pieza'> & {
  readonly tira: Tira;
  readonly lugar: number;
  readonly enLaMano: boolean;
  /** `null` si ahora no se puede cambiar nada. */
  readonly alCoger: ((id: string) => void) | null;
}) {
  const texto = textoDe(linea);
  const medidas: Medidas = {
    '--lugar': lugar,
    '--entra': entra,
    '--dura': dura,
    '--libres': libres,
    '--letras': texto.length,
  };
  return (
    <div
      className="ciclos-tira"
      style={medidas}
      data-en-la-mano={si(enLaMano)}
      aria-current={enLaMano ? 'true' : undefined}
      {...pieza(linea.id)}
      onClick={(evento) => {
        // El primer toque la coge. Con ella en la mano, se abre su ficha.
        if (alCoger === null || enLaMano) return;
        evento.preventDefault();
        alCoger(linea.id);
      }}
    >
      <span className="ciclos-casillas">
        {casillas.map((casilla) => (
          <UnaCasilla key={casilla.etapa} {...casilla} />
        ))}
      </span>
      <code className="ciclos-texto">{texto}</code>
    </div>
  );
}

function Escalera({
  estado,
  columnas,
  enLaMano,
  pieza,
  relacion,
  alCoger,
}: Pick<Props, 'estado' | 'pieza' | 'relacion'> & {
  readonly columnas: number;
  readonly enLaMano: string | null;
  readonly alCoger: ((id: string) => void) | null;
}) {
  const { programa, diagrama, ciclo } = estado;
  const tiras = tirasDe(estado);
  // El texto de la primera no puede empezar antes que ella. Si no cabe, la escalera se corre a la derecha.
  const medidas: Medidas = {
    '--letras-de-la-primera': programa[0] === undefined ? 0 : textoDe(programa[0]).length,
    '--libres-de-la-primera': tiras[0]?.libres ?? 0,
    '--sobran': columnas - diagrama.ciclos,
  };
  return (
    <div className="ciclos-ventana banco__desliza">
      <div className="ciclos-escalera" style={medidas}>
        {columnas > diagrama.ciclos && <span className="ciclos-sobran" />}
        {ciclo > 0 && <span className="ciclos-ahora" />}
        <ol className="ciclos-regla" aria-hidden>
          {Array.from({ length: columnas }, (_, i) => (
            <li key={i} data-ahora={si(i + 1 === ciclo)}>
              {i + 1}
            </li>
          ))}
        </ol>
        {tiras.map((tira, lugar) => (
          <UnaTira
            key={tira.linea.id}
            tira={tira}
            lugar={lugar}
            enLaMano={tira.linea.id === enLaMano}
            pieza={pieza}
            alCoger={alCoger}
          />
        ))}
        <svg
          className="ciclos-cables"
          viewBox={`0 0 ${columnas * PASO} ${programa.length * PASO}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          {cablesDe(estado).map(({ de, a, clase, llega, camino }) => (
            <path
              key={`${de} ${a}`}
              d={camino}
              data-clase={clase}
              data-usado={si(ciclo >= llega)}
              {...relacion(de, a)}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

// — La que está en la mano ——————————————————————————————————————————————————————————————————

const QUE_HACE_CON_EL: Readonly<Record<Hueco, string>> = {
  rd: 'Registro en el que escribe',
  rs1: 'Primer registro que lee',
  rs2: 'Segundo registro que lee',
};

function Mover({
  texto,
  linea,
  a,
  ultima,
  sube,
  actuar,
}: {
  readonly texto: string;
  readonly linea: string;
  readonly a: number;
  readonly ultima: number;
  readonly sube: boolean;
  readonly actuar: Actuar;
}) {
  return (
    <button
      type="button"
      aria-label={`${sube ? 'Sube' : 'Baja'} ${texto}`}
      disabled={actuar === null || a < 0 || a > ultima}
      onClick={() => {
        actuar?.({ tipo: 'mover', linea, a });
      }}
    >
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d={sube ? 'M8 13V3M3.5 7.5 8 3l4.5 4.5' : 'M8 3v10M3.5 8.5 8 13l4.5-4.5'} />
      </svg>
    </button>
  );
}

function Mandos({
  programa,
  linea,
  actuar,
}: Pick<Estado, 'programa'> & { readonly linea: Linea; readonly actuar: Actuar }) {
  const texto = textoDe(linea);
  const lugar = programa.indexOf(linea);
  const comun = { texto, linea: linea.id, ultima: programa.length - 1, actuar };
  return (
    <div className="ciclos-mandos" role="group" aria-label={`En la mano, ${texto}`}>
      <span className="ciclos-mover">
        <Mover {...comun} sube a={lugar - 1} />
        <Mover {...comun} sube={false} a={lugar + 1} />
      </span>
      <code>
        {trozosDe(linea.instruccion).map((trozo, cual) =>
          trozo.registro === null ? (
            <span key={cual}>{trozo.texto.trim()}</span>
          ) : (
            <UnRegistro key={cual} {...trozo.registro} linea={linea.id} texto={texto} actuar={actuar} />
          ),
        )}
      </code>
      <small>Toca otra tira para cogerla</small>
    </div>
  );
}

function UnRegistro({
  hueco,
  cual,
  linea,
  texto,
  actuar,
}: {
  readonly hueco: Hueco;
  readonly cual: string;
  readonly linea: string;
  readonly texto: string;
  readonly actuar: Actuar;
}) {
  return (
    <select
      value={cual}
      disabled={actuar === null}
      aria-label={`${QUE_HACE_CON_EL[hueco]} de ${texto}`}
      onChange={({ currentTarget: { value } }) => {
        actuar?.({ tipo: 'cambiar-registro', linea, hueco, registro: value });
      }}
    >
      {REGISTROS.map((uno) => (
        <option key={uno}>{uno}</option>
      ))}
    </select>
  );
}

// — Lo que calcula ——————————————————————————————————————————————————————————————————————————

/** Lo que queda al acabar, con los registros en letra de código. */
function Resultado({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const [antes = [], ahora = []] = [estado.original, estado.programa].map((lineas) =>
    lineas.map(({ instruccion }) => instruccion),
  );
  const igual = calculaLoMismo(antes, ahora, estado.salidas);
  // Las cuentas van entre acentos graves, y lo que las une, fuera.
  const cuentas = (motor.examinar(estado, 'resultado')?.valor ?? '')
    .split('`')
    .filter((_, lugar) => lugar % 2 === 1);
  return (
    <p className="ciclos-resultado" data-otro={si(!igual)} {...pieza('resultado')}>
      <b>{igual ? 'Calcula lo mismo:' : 'Ya no calcula lo mismo:'}</b>{' '}
      {cuentas.map((cuenta) => (
        <code key={cuenta}>{cuenta}</code>
      ))}
    </p>
  );
}

function Vista({ estado, escena, paso, medio, pieza, relacion, actuar }: Props) {
  const { programa, diagrama, atajos, ciclo } = estado;
  const { ciclos, burbujas } = diagrama;
  const [cogida, coger] = useState<string | null>(null);
  const enLaMano = programa.find(({ id }) => id === cogida) ?? laQueEspera(estado);
  const dibujo = useSeguir<HTMLDivElement>(
    ciclo === 0 ? '[data-en-la-mano]' : '[data-cuando="ahora"]',
    `${ciclo} ${String(programa.findIndex((linea) => linea === enLaMano))}`,
  );
  const columnas = ciclosDeLaRegla(estado, escena === 'con-atajos-y-sin-ellos');
  const enPantalla = medio === 'pantalla';
  const medidas: Medidas = {
    '--columnas': columnas,
    '--filas': programa.length,
    '--ciclo': ciclo,
    '--este-paso': paso,
    '--casilla': ALTO_DE_CASILLA,
  };
  return (
    <div className="ciclos banco__desliza" ref={dibujo} style={medidas} data-medio={medio}>
      <p className="ciclos-cabecera">
        <span {...pieza('programa')}>{atajos ? 'Con atajos' : 'Sin atajos'}</span>
        <span className="ciclos-cuentas" data-pierde={si(burbujas > 0)} {...pieza('cuentas')}>
          <b>{ciclos} ciclos</b>,{' '}
          {burbujas === 0 ? 'ninguno perdido' : `${burbujas} ${burbujas === 1 ? 'perdido' : 'perdidos'}`}, CPI{' '}
          {conDosDecimales(ciclos / programa.length)}
        </span>
      </p>
      <Escalera
        estado={estado}
        columnas={columnas}
        enLaMano={enPantalla ? (enLaMano?.id ?? null) : null}
        pieza={pieza}
        relacion={relacion}
        alCoger={enPantalla && actuar !== null ? coger : null}
      />
      <Resultado estado={estado} pieza={pieza} />
      {enPantalla && enLaMano !== undefined && (
        <Mandos programa={programa} linea={enLaMano} actuar={actuar} />
      )}
    </div>
  );
}

/** Las etapas se ven en su tira y no se tocan una a una: en un teléfono no llegan a lo que mide un dedo. */
const guardadaEn = (id: string): string | null => {
  const [linea = '', etapa] = id.split('/');
  return etapa === undefined ? null : linea;
};

export default registrarVista(mesaDelDiagrama, { Vista, viajes, guardadaEn });
