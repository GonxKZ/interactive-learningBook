/**
 * Arriba, la memoria: los 32 bits de la palabra, byte a byte, con la inicial del campo debajo de cada uno. Más abajo, el
 * registro de cada hilo, en las mismas columnas. La palabra entera baja, cambia y vuelve a subir, y lo que lleva de los demás
 * campos sube con ella. Si uno de esos ha cambiado en la memoria mientras tanto, se ve en el registro que está viejo.
 */
import { useRef, useState } from 'react';
import {
  camposDeBits,
  enC,
  idDeCampo,
  idDePalabra,
} from '#dominio/instrumentos/ins-campos-de-bits/instrumento.ts';
import type { Estado, Hilo } from '#dominio/instrumentos/ins-campos-de-bits/instrumento.ts';
import { enHexadecimal, leer } from '#dominio/instrumentos/ins-campos-de-bits/palabra.ts';
import type { CampoPuesto } from '#dominio/instrumentos/ins-campos-de-bits/palabra.ts';
import { enteroLeido } from '#dominio/texto/numeros.ts';
import { sinMarcas } from '#ui/laboratorio/atributos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { bitsDeLaTira, comoQuedaEnLaMemoria, comoVaEnElRegistro } from './tira.ts';
import type { EnElRegistro, EnLaMemoria } from './tira.ts';

type Props = PropsDeVista<typeof camposDeBits>;
type Actuar = NonNullable<Props['actuar']>;

const PASOS = ['trae', 'vacía', 'coloca', 'guarda'] as const;

interface PropsDeBits {
  readonly palabra: number;
  /** Lo que había un paso antes, o `null` si no había nada. */
  readonly antes: number | null;
  readonly campos: readonly CampoPuesto[];
  readonly como: (campo: CampoPuesto) => EnElRegistro | EnLaMemoria['como'] | null;
  /** En la memoria, debajo de cada bit va la inicial de su campo. El registro tiene las mismas columnas. */
  readonly conLetras: boolean;
  readonly deAntes?: boolean;
}

function Bits({ palabra, antes, campos, como, conLetras, deAntes = false }: PropsDeBits) {
  return (
    <span className="campos-bits" data-antes={deAntes ? '' : undefined} aria-hidden="true">
      {bitsDeLaTira(palabra, campos, antes).map((byte, lugar) => (
        <span key={lugar} className="campos-byte">
          {byte.map(({ valor, campo, empieza, acaba, cambia }, puesto) => (
            <i
              key={puesto}
              data-campo={campo === null ? undefined : campos.indexOf(campo) % 2}
              data-como={(campo === null ? null : como(campo)) ?? undefined}
              data-empieza={empieza ? '' : undefined}
              data-acaba={acaba ? '' : undefined}
              data-cambia={cambia ? '' : undefined}
            >
              <b>{valor}</b>
              {conLetras && <small>{campo?.nombre.charAt(0) ?? '\u00a0'}</small>}
            </i>
          ))}
        </span>
      ))}
    </span>
  );
}

/** Mientras el dato viene de camino se ve lo de antes: el nuevo está puesto debajo, esperando a que llegue. */
function Tira(props: PropsDeBits) {
  const { antes, palabra } = props;
  return (
    <>
      {antes !== null && antes !== palabra && (
        <Bits {...props} palabra={antes} antes={null} como={() => null} deAntes />
      )}
      <Bits {...props} />
      <b className="campos-hexadecimal" data-valor>
        {enHexadecimal(palabra)}
      </b>
    </>
  );
}

function Memoria({
  estado,
  anterior,
  sucesos,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'pieza'>) {
  const { memoria, campos, accesos } = estado;
  return (
    <>
      <p className="campos-titulo">
        <span {...pieza('memoria')}>
          La memoria, <b data-valor>{4 * memoria.length} bytes</b>
        </span>
        <span>{accesos === 1 ? '1 acceso' : `${accesos} accesos`}</span>
      </p>
      {memoria.map((palabra, cual) => (
        <div key={cual} className="campos-tira" {...pieza(idDePalabra(cual))}>
          <Tira
            palabra={palabra}
            antes={anterior?.memoria[cual] ?? null}
            campos={campos.filter((campo) => campo.palabra === cual)}
            como={(campo) => comoQuedaEnLaMemoria(sucesos, campo)?.como ?? null}
            conLetras
          />
        </div>
      ))}
    </>
  );
}

/** Cada campo con lo que vale, y qué hilo quiere cambiarlo. */
function Campos({
  estado,
  sucesos,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'sucesos' | 'pieza' | 'relacion'>) {
  return (
    <div className="campos-lista">
      {estado.campos.map((campo) => {
        const queda = comoQuedaEnLaMemoria(sucesos, campo);
        return (
          <span key={campo.nombre} className="campos-campo">
            <span data-como={queda?.como} {...pieza(idDeCampo(campo))}>
              {campo.nombre}
              {typeof queda?.valia === 'number' && <s>{queda.valia}</s>}
              <b data-valor>{leer(estado.memoria[campo.palabra] ?? 0, campo)}</b>
            </span>
            {estado.hilos.map(({ tarea, hechos }, cual) =>
              tarea.campo === campo.nombre && hechos < PASOS.length ? (
                <i key={cual} {...relacion(`hilo-${cual}`, idDeCampo(campo))}>
                  ← hilo {cual + 1}
                </i>
              ) : null,
            )}
          </span>
        );
      })}
    </div>
  );
}

interface PropsDeHilo extends Pick<Props, 'estado' | 'anterior' | 'pieza' | 'relacion'> {
  readonly hilo: Hilo;
  readonly cual: number;
  /** En qué fila de la hoja empieza. */
  readonly fila: number;
  readonly actuar: Actuar | null;
  /** Los pasos, contados en vez de nombrados. */
  readonly breve: boolean;
  readonly conBoton: boolean;
  /** Si ha sido él quien ha dado el último paso. */
  readonly seMueve: boolean;
}

function UnHilo({
  estado,
  anterior,
  hilo,
  cual,
  fila,
  pieza,
  relacion,
  actuar,
  breve,
  conBoton,
  seMueve,
}: PropsDeHilo) {
  const { registro, hechos, tarea } = hilo;
  const suyo = estado.campos.find(({ nombre }) => nombre === tarea.campo);
  const deSuPalabra = estado.campos.filter(({ palabra }) => palabra === suyo?.palabra);
  const como = (campo: CampoPuesto) => comoVaEnElRegistro(estado, hilo, campo);
  const estaVieja = deSuPalabra.some((campo) => como(campo) === 'viejo');
  const accion = { tipo: 'avanzar', hilo: cual } as const;
  return (
    <>
      <div className="campos-hilo" style={{ gridRow: fila }}>
        <span className="campos-quien" {...pieza(`hilo-${cual}`)}>
          hilo {cual + 1} <code>{enC(tarea)}</code>
          {estaVieja && <span className="campos-vieja">copia vieja</span>}
        </span>
        {breve ? (
          <span className="campos-cuenta">
            {hechos} de {PASOS.length}
          </span>
        ) : (
          <ol className="campos-pasos">
            {PASOS.map((nombre, lugar) => (
              <li
                key={nombre}
                data-hecho={lugar < hechos ? '' : undefined}
                data-toca={lugar === hechos ? '' : undefined}
              >
                {nombre}
              </li>
            ))}
          </ol>
        )}
        {conBoton && (
          <button
            type="button"
            className="toque"
            aria-label={
              hechos === PASOS.length
                ? `hilo ${cual + 1}, listo`
                : sinMarcas(camposDeBits.motor.describir(accion, estado))
            }
            disabled={actuar === null || hechos === PASOS.length}
            onClick={() => {
              actuar?.(accion);
            }}
          >
            {PASOS[hechos] ?? 'listo'}
          </button>
        )}
      </div>
      <div
        className="campos-tira"
        data-vacia={registro === null ? '' : undefined}
        data-actual={seMueve ? '' : undefined}
        style={{ gridRow: fila + 1 }}
        {...pieza(`hilo-${cual}/registro`)}
      >
        {registro === null ? (
          <>
            <span className="campos-hueco">su registro</span>
            <b className="campos-hexadecimal" data-valor>
              vacío
            </b>
          </>
        ) : (
          <Tira
            palabra={registro}
            antes={anterior?.hilos[cual]?.registro ?? null}
            campos={deSuPalabra}
            como={como}
            conLetras={false}
          />
        )}
      </div>
      {registro !== null && suyo !== undefined && (
        <span
          className="campos-hilo-de-copia"
          aria-hidden="true"
          data-lado={cual === 0 ? 'izquierdo' : 'derecho'}
          data-vieja={estaVieja ? '' : undefined}
          data-devuelta={hechos === PASOS.length ? '' : undefined}
          style={{ gridRow: `${PRIMERA_PALABRA + suyo.palabra} / ${fila + 2}` }}
          {...relacion(`hilo-${cual}/registro`, idDePalabra(suyo.palabra))}
        />
      )}
    </>
  );
}

/** Para empezar, uno que no cabe en el primer campo. */
const EL_PRIMERO = '9';

/**
 * Se escribe como en C: `d.x = 9`. Si no es un entero, lo dice el propio campo. Al ponerlo se queda escrito, para poder
 * repetirlo cuando un hilo lo haya borrado.
 */
function Pon({ estado, actuar }: { readonly estado: Estado; readonly actuar: Actuar }) {
  const [nombre, elegir] = useState(estado.campos[0]?.nombre ?? '');
  const [texto, escribir] = useState(EL_PRIMERO);
  const campo = useRef<HTMLInputElement>(null);
  const alPoner = () => {
    const valor = enteroLeido(texto);
    if (valor === null) {
      campo.current?.setCustomValidity(sinMarcas(camposDeBits.motor.narrar({ tipo: 'no-es-entero' }).texto));
      campo.current?.reportValidity();
      return;
    }
    actuar({ tipo: 'poner', campo: nombre, valor });
  };
  return (
    <form
      className="campos-pon"
      onSubmit={(evento) => {
        evento.preventDefault();
        alPoner();
      }}
    >
      <span>d.</span>
      <select
        aria-label="Qué campo"
        value={nombre}
        onChange={({ target }) => {
          elegir(target.value);
        }}
      >
        {estado.campos.map((uno) => (
          <option key={uno.nombre}>{uno.nombre}</option>
        ))}
      </select>
      <span>=</span>
      <input
        ref={campo}
        type="text"
        autoComplete="off"
        aria-label={`Lo que se pone en ${nombre}`}
        value={texto}
        onChange={({ target }) => {
          target.setCustomValidity('');
          escribir(target.value);
        }}
      />
      <button type="submit" className="toque" disabled={texto.trim() === ''}>
        Ponlo
      </button>
    </form>
  );
}

/** Encima de la primera palabra está el título. */
const PRIMERA_PALABRA = 2;

function Vista({ estado, anterior, sucesos, escena, paso, medio, pieza, relacion, actuar }: Props) {
  // Ahí van dos historias con los mismos pasos en el mismo orden: las lleva la tira, a las dos a la vez.
  const seCompara = escena === 'separados';
  const enLibre = escena === 'libre' && actuar !== null;
  const primerHilo = PRIMERA_PALABRA + estado.memoria.length + (enLibre ? 2 : 1);
  return (
    <Dibujo paso={paso}>
      <div className="campos" data-hilos={estado.hilos.length}>
        <Memoria estado={estado} anterior={anterior} sucesos={sucesos} pieza={pieza} />
        <Campos estado={estado} sucesos={sucesos} pieza={pieza} relacion={relacion} />
        {enLibre && <Pon estado={estado} actuar={actuar} />}
        {estado.hilos.map((hilo, cual) => (
          <UnHilo
            key={cual}
            estado={estado}
            anterior={anterior}
            hilo={hilo}
            cual={cual}
            fila={primerHilo + 2 * cual}
            pieza={pieza}
            relacion={relacion}
            actuar={actuar}
            breve={seCompara}
            conBoton={medio === 'pantalla' && !seCompara}
            seMueve={sucesos.some((suceso) => suceso.tipo === 'paso' && suceso.hilo === cual)}
          />
        ))}
      </div>
    </Dibujo>
  );
}

/** La palabra entera baja al registro y vuelve a subir. Lo que se coloca sale de la línea de C. */
const viajes = ({ sucesos }: Pick<Props, 'sucesos'>): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'paso') return [];
    const { paso, hilo, campo, registro, nuevo } = suceso;
    const [suRegistro, palabra] = [`hilo-${hilo}/registro`, idDePalabra(campo.palabra)];
    if (paso === 'trae') return [{ desde: palabra, hacia: suRegistro, que: enHexadecimal(registro) }];
    if (paso === 'coloca') return [{ desde: `hilo-${hilo}`, hacia: suRegistro, que: String(nuevo) }];
    return paso === 'guarda' ? [{ desde: suRegistro, hacia: palabra, que: enHexadecimal(registro) }] : [];
  });

export default registrarVista(camposDeBits, { Vista, viajes });
