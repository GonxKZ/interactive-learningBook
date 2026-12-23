import type { CSSProperties } from 'react';
import { mesaDelCambio } from '#dominio/instrumentos/ins-cambio-de-contexto-paso-a-paso/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-cambio-de-contexto-paso-a-paso/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { AtributosDePieza, PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  deQuienSon,
  duenoDe,
  estaViejo,
  mudanzaDe,
  nombreDelActual,
  pilaEnUso,
  REGISTROS,
  sinDueno,
  viajesDe,
} from './geometria.ts';
import type { Dueno, Mudanza, Proceso, Registro } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelCambio>;
type Tocar = (id: string) => Partial<AtributosDePieza>;
type ParaDibujar = Pick<Props, 'estado'> & { readonly pieza: Tocar };
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Las medidas que la hoja de estilos necesita saber de una pieza. */
const con = (medidas: Medidas): Medidas => medidas;

/** Lo que se dibuja sin que se pueda tocar. */
const INERTE: Tocar = () => ({});
/** La marca de un número que espera a que le llegue el nuevo. Lo que se ve de antes no espera nada. */
const datoDe = (pieza: Tocar) => (pieza === INERTE ? {} : { 'data-valor': '' });

/** La marca de cada dueño: la misma en el procesador y en la memoria. */
const Sello = ({ de, pid }: { readonly de: Dueno; readonly pid: number }) => (
  <span className="cdc-sello" data-de={de} data-pid={de === 'proceso' ? pid : undefined} />
);

/** Los signos que caben en un registro con las carpetas al lado. */
const CABEN = 21;

/** Lo que lleva un registro. De quién es ya se dice arriba, y donde no cabe entero no se repite. */
function Llevado({
  valor,
  nombre,
  marca,
}: {
  readonly valor: string;
  readonly nombre: string;
  readonly marca: ReturnType<typeof datoDe>;
}) {
  const corto = valor.length > CABEN ? sinDueno(valor, nombre) : valor;
  return (
    <b {...marca}>
      {corto}
      {corto !== valor && <span className="cdc-de">{valor.slice(corto.length)}</span>}
    </b>
  );
}

/** El único juego de registros que hay, con lo que lleva cada uno ahora mismo. */
function Procesador({ estado, pieza }: ParaDibujar) {
  const enUsuario = estado.fase === 'usuario';
  const { tablas, procesos, actual } = estado;
  const suyas = procesos.find(({ pid }) => pid === tablas)?.nombre;
  return (
    <div
      className="cdc-procesador"
      data-modo={enUsuario ? 'usuario' : 'privilegiado'}
      {...pieza('procesador')}
    >
      <p className="cdc-cabecera">
        <b>Procesador</b>{' '}
        <span className="cdc-modo">
          <span>modo </span>
          {enUsuario ? 'usuario' : 'privilegiado'}
        </span>
      </p>
      <p className="cdc-dicho">
        registros <b>{deQuienSon(estado)}</b>
      </p>
      <div className="cdc-registros">
        {REGISTROS.map((registro) => (
          <div key={registro} className="cdc-registro" {...pieza(`procesador/${registro}`)}>
            <Sello de={duenoDe(estado, registro)} pid={actual} />
            <span className="cdc-registro__nombre">{registro}</span>
            <Llevado
              valor={estado.registros[registro]}
              nombre={nombreDelActual(estado)}
              marca={datoDe(pieza)}
            />
          </div>
        ))}
      </div>
      <p className="cdc-dicho">
        tablas de páginas <b>{suyas === undefined ? 'del núcleo' : `de ${suyas}`}</b>
      </p>
    </div>
  );
}

const MUDANZA: Readonly<Record<Mudanza['hacia'], readonly [flecha: string, dicho: string]>> = {
  memoria: ['↓', 'se guardan'],
  procesador: ['↑', 'se reponen'],
};

/** Una hoja de la memoria con registros guardados. */
function Hoja({
  pieza,
  id,
  titulo,
  filas,
  mudanza,
  viejo = false,
}: Pick<ParaDibujar, 'pieza'> & {
  readonly id: string;
  readonly titulo: string;
  readonly filas: readonly (readonly [Registro, string])[];
  readonly mudanza: Mudanza | null;
  readonly viejo?: boolean;
}) {
  const suya = mudanza?.hoja === id ? mudanza.hacia : null;
  return (
    <div
      className="cdc-hoja"
      data-mudanza={suya ?? undefined}
      data-viejo={viejo ? '' : undefined}
      {...pieza(id)}
    >
      <code className="cdc-hoja__titulo">{titulo}</code>
      {filas.map(([registro, valor], lugar) => (
        <p key={registro} className="cdc-fila">
          <span>{registro}</span> <b {...(lugar === 0 ? datoDe(pieza) : {})}>{valor}</b>
        </p>
      ))}
      {(suya !== null || viejo) && (
        <b className="cdc-hoja__marca">
          {suya === null ? (
            'viejo'
          ) : (
            <>
              {MUDANZA[suya][0]} <span>{MUDANZA[suya][1]}</span>
            </>
          )}
        </b>
      )}
    </div>
  );
}

/** Las pilas de alguien. Sobre una de todas ellas está trabajando el procesador. */
const Pila = ({ rotulo, enUso }: { readonly rotulo: string; readonly enUso: boolean }) => (
  <span className="cdc-pila" data-en-uso={enUso ? '' : undefined}>
    {rotulo}
  </span>
);

function UnProceso({
  estado,
  proceso,
  mudanza,
  pieza,
}: ParaDibujar & {
  readonly proceso: Proceso;
  readonly mudanza: Mudanza | null;
}) {
  const { pid, nombre, listo, trapframe, context, estropeado } = proceso;
  const pila = pilaEnUso(estado);
  const esSuya = (de: Dueno): boolean => pila.pid === pid && pila.de === de;
  return (
    <div className="cdc-dueno" data-le-toca={listo ? undefined : ''} {...pieza(`proceso-${pid}`)}>
      <p className="cdc-cabecera">
        <span className="cdc-quien">
          <Sello de="proceso" pid={pid} />
          <b>{nombre}</b> {estropeado ? 'se perdió' : listo ? 'espera' : 'le toca'}
        </span>
        <span className="cdc-pilas">
          <Pila rotulo="su pila" enUso={esSuya('proceso')} />
          <Pila rotulo="la del núcleo" enUso={esSuya('nucleo')} />
        </span>
      </p>
      <Hoja
        pieza={pieza}
        id={`proceso-${pid}/trapframe`}
        titulo="trapframe"
        filas={[
          ['pc', trapframe.pc],
          ['a0', trapframe.a0],
        ]}
        mudanza={mudanza}
        viejo={estaViejo(estado, proceso)}
      />
      <Hoja
        pieza={pieza}
        id={`proceso-${pid}/context`}
        titulo="context"
        filas={[
          ['ra', sinDueno(context.ra, nombre)],
          ['sp', sinDueno(context.sp, nombre)],
        ]}
        mudanza={mudanza}
      />
    </div>
  );
}

function Planificador({ estado, mudanza, pieza }: ParaDibujar & { readonly mudanza: Mudanza | null }) {
  const { delPlanificador } = estado;
  return (
    <div className="cdc-dueno" {...pieza('planificador')}>
      <p className="cdc-cabecera">
        <span className="cdc-quien">
          <Sello de="planificador" pid={0} />
          <b>planificador</b>
        </span>
        <span className="cdc-pilas">
          <Pila rotulo="su pila" enUso={pilaEnUso(estado).de === 'planificador'} />
        </span>
      </p>
      <Hoja
        pieza={pieza}
        id="planificador/context"
        titulo="context"
        filas={[
          ['ra', delPlanificador.ra],
          ['sp', sinDueno(delPlanificador.sp, 'planificador').replace(/ del$/u, ' suya')],
        ]}
        mudanza={mudanza}
      />
    </div>
  );
}

/** La carpeta de cada proceso y, la última, la del planificador. */
const Memoria = ({
  estado,
  mudanza,
  pieza,
}: ParaDibujar & {
  readonly mudanza: Mudanza | null;
}) => (
  <div className="cdc-memoria">
    {estado.procesos.map((proceso) => (
      <UnProceso key={proceso.pid} estado={estado} proceso={proceso} mudanza={mudanza} pieza={pieza} />
    ))}
    <Planificador estado={estado} mudanza={mudanza} pieza={pieza} />
  </div>
);

/** Cuándo se da el cambio: al llegar el último registro o, si no se muda ninguno, a la mitad del paso. */
const AL_LLEGAR = 0.95;
const A_MEDIAS = 0.5;

function Vista({ estado, anterior, paso, medio, pieza }: Props) {
  const mudanza = mudanzaDe(anterior, estado);
  // Mientras los registros van de camino, cada sitio sigue teniendo lo suyo.
  const deAntes = medio === 'pantalla' ? anterior : null;
  return (
    <div
      className="cdc banco__desliza"
      style={con({ '--este-paso': paso, '--hasta': mudanza === null ? A_MEDIAS : AL_LLEGAR })}
    >
      <div className="cdc-sitio">
        <Procesador estado={estado} pieza={pieza} />
        {deAntes !== null && (
          <div className="cdc-antes" aria-hidden>
            <Procesador estado={deAntes} pieza={INERTE} />
          </div>
        )}
      </div>
      <div className="cdc-sitio">
        <Memoria estado={estado} mudanza={mudanza} pieza={pieza} />
        {deAntes !== null && (
          <div className="cdc-antes" aria-hidden>
            <Memoria estado={deAntes} mudanza={mudanza} pieza={INERTE} />
          </div>
        )}
      </div>
    </div>
  );
}

const NOMBRES = ['shell', 'cat', 'wc'] as const;

export default registrarVista(mesaDelCambio, {
  Vista,
  viajes: ({ anterior, estado }: { readonly anterior: Estado; readonly estado: Estado }) =>
    viajesDe(anterior, estado),
  ajustes: [
    {
      clase: 'numero',
      id: 'procesos',
      rotulo: 'Procesos',
      minimo: 1,
      maximo: NOMBRES.length,
      leer: ({ procesos }) => procesos.length,
      poner: (configuracion, cuantos) => ({ ...configuracion, procesos: NOMBRES.slice(0, cuantos) }),
    },
    {
      clase: 'numero',
      id: 'por-turno',
      rotulo: 'Instrucciones por turno',
      ayuda: 'Las que ejecuta cada programa antes de que salte el reloj, si no lo haces saltar tú.',
      minimo: 0,
      maximo: 5,
      leer: ({ porTurno }) => porTurno,
      poner: (configuracion, porTurno) => ({ ...configuracion, porTurno }),
    },
    {
      clase: 'activar',
      id: 'guarda',
      rotulo: '`uservec` guarda los registros del programa',
      leer: ({ guardaAlEntrar }) => guardaAlEntrar,
      poner: (configuracion, guardaAlEntrar) => ({ ...configuracion, guardaAlEntrar }),
    },
  ],
});
