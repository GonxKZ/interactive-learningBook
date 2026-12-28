/**
 * El programa a un lado y, al otro, lo que está en marcha y las dos colas de las que sale lo siguiente. Cada cola es una
 * caja con tapa, y la tapa solo se levanta cuando le toca.
 */
import type { ReactNode } from 'react';
import { programaDe, queToca, sentenciaDe } from '#dominio/instrumentos/ins-bucle-de-eventos/bucle.ts';
import type { Tarea } from '#dominio/instrumentos/ins-bucle-de-eventos/bucle.ts';
import { mesaDelBucle } from '#dominio/instrumentos/ins-bucle-de-eventos/instrumento.ts';
import { idDeEscrito, idDeTarea, tareasEn } from '#dominio/instrumentos/ins-bucle-de-eventos/piezas.ts';
import type { Cola } from '#dominio/instrumentos/ins-bucle-de-eventos/piezas.ts';
import { leer } from '#dominio/instrumentos/ins-bucle-de-eventos/programa.ts';
import { breveDe, lineaDe, nombreDeFuncion } from '#dominio/instrumentos/ins-bucle-de-eventos/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';

type Props = PropsDeVista<typeof mesaDelBucle>;

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

/* — El programa ————————————————————————————————————————————————————————— */

function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const marco = estado.pila.at(-1);
  const actual = marco === undefined ? undefined : sentenciaDe(estado, marco)?.linea;
  const apuntadas = (['microtareas', 'esperan', 'temporizadores'] as const).flatMap((cola) =>
    tareasEn(estado, cola),
  );
  // Al tocar una función apuntada se ve qué línea es.
  const miradas = apuntadas.filter((tarea) => {
    const suya = pieza(idDeTarea(tarea));
    return suya['data-senalada'] !== undefined || suya['data-elegida'] !== undefined;
  });
  const estaEn = (tareas: readonly Tarea[], linea: number): '' | undefined =>
    si(tareas.some((tarea) => lineaDe(estado, tarea) === linea));
  return (
    <div className="bucle__programa banco__desliza">
      <div {...pieza('programa')}>
        {programaDe(estado.programa)?.lineas.map((texto, lugar) => (
          <span
            key={lugar}
            className="bucle__linea"
            data-actual={si(actual === lugar + 1)}
            data-apuntada={estaEn(apuntadas, lugar + 1)}
            data-mirada={estaEn(miradas, lugar + 1)}
          >
            <i>{lugar + 1}</i>
            <code>{texto}</code>
          </span>
        ))}
      </div>
    </div>
  );
}

/* — Las tareas ——————————————————————————————————————————————————————————— */

/** Una función apuntada: la línea por la que empezará y lo primero que hará. */
function Ficha({
  estado,
  tarea,
  pieza,
  nueva,
}: Pick<Props, 'estado' | 'pieza'> & { readonly tarea: Tarea; readonly nueva: boolean }) {
  const linea = tarea.clase === 'programa' ? null : lineaDe(estado, tarea);
  const vence = estado.temporizadores.find(({ id }) => id === tarea.id)?.vence;
  return (
    <span className="bucle__ficha" data-nueva={si(nueva)} {...pieza(idDeTarea(tarea))}>
      {linea !== null && <i>{linea}</i>}
      <code>{tarea.clase === 'programa' ? 'el programa' : breveDe(estado, tarea)}</code>
      {vence !== undefined && <small>{vence} ms</small>}
    </span>
  );
}

/** Uno de los sitios donde puede estar una tarea, con las que hay ahora. */
function Sitio({
  cual,
  titulo,
  abierta,
  estado,
  anterior,
  pieza,
  children,
}: Pick<Props, 'estado' | 'anterior' | 'pieza'> & {
  readonly cual: Cola;
  readonly titulo: string;
  /** Si le toca, en las que tienen tapa. */
  readonly abierta?: boolean;
  readonly children?: ReactNode;
}) {
  const deAntes = anterior === null ? [] : tareasEn(anterior, cual);
  return (
    <div className="bucle__sitio" data-cual={cual} data-abierta={si(abierta === true)} {...pieza(cual)}>
      {abierta !== undefined && <span className="bucle__tapa" aria-hidden="true" />}
      <span className="bucle__titulo">{titulo}</span>
      <span className="bucle__fichas banco__desliza">
        {tareasEn(estado, cual).map((tarea) => (
          <Ficha
            key={tarea.id}
            estado={estado}
            tarea={tarea}
            pieza={pieza}
            nueva={anterior !== null && !deAntes.some(({ id }) => id === tarea.id)}
          />
        ))}
        {children}
      </span>
    </div>
  );
}

function Escrito({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  return (
    <div className="bucle__escrito" {...pieza('escrito')}>
      <span className="bucle__titulo">escrito</span>
      <span className="bucle__lineas banco__desliza">
        {estado.escrito.map((texto, lugar) => (
          <samp
            key={lugar}
            data-nueva={si(anterior !== null && lugar >= anterior.escrito.length)}
            {...pieza(idDeEscrito(lugar))}
          >
            {texto === '' ? '\u00a0' : texto}
          </samp>
        ))}
      </span>
    </div>
  );
}

/* — Todo junto ——————————————————————————————————————————————————————————— */

function Vista({ estado, anterior, paso, pieza }: Props) {
  const dibujo = useSeguir<HTMLDivElement>('[data-actual], [data-nueva]', paso);
  const toca = queToca(estado);
  const abierta = toca?.tipo === 'sacar' ? toca.de : null;
  const comun = { estado, anterior, pieza };
  const dentro = estado.pila.length > 1 ? estado.pila.at(-1) : undefined;
  return (
    <div ref={dibujo} className="bucle banco__desliza">
      <Programa estado={estado} pieza={pieza} />
      <Sitio cual="en-marcha" titulo="en marcha" {...comun}>
        {estado.enMarcha === null && <span className="bucle__nada">nada</span>}
        {dentro !== undefined && (
          <code className="bucle__dentro">{nombreDeFuncion(estado, dentro.funcion).replaceAll('`', '')}</code>
        )}
      </Sitio>
      <Sitio cual="microtareas" titulo="microtareas" abierta={abierta === 'micro'} {...comun} />
      <Sitio
        cual="temporizadores"
        titulo="temporizadores"
        abierta={abierta === 'temporizadores'}
        {...comun}
      />
      <div className="bucle__fila">
        <Sitio cual="esperan" titulo="esperan a otra" {...comun} />
        <span className="bucle__reloj" {...pieza('reloj')}>
          <span className="bucle__titulo">reloj</span> <b data-valor>{estado.ahora} ms</b>
        </span>
      </div>
      <Escrito {...comun} />
    </div>
  );
}

/** Lo que escribe una línea baja de lo que está en marcha a la salida. */
export const viajes = ({
  anterior,
  estado,
}: {
  readonly anterior: Props['estado'];
  readonly estado: Props['estado'];
}): readonly Viaje[] =>
  estado.escrito.flatMap((texto, lugar) =>
    lugar < anterior.escrito.length || texto === ''
      ? []
      : [{ desde: 'en-marcha', hacia: idDeEscrito(lugar), que: texto }],
  );

export default registrarVista(mesaDelBucle, {
  Vista,
  viajes,
  ajustables: ['letras', 'dos-cadenas', 'dos-que-esperan', 'sin-fin'],
  ajustes: [
    {
      clase: 'texto',
      id: 'programa',
      rotulo: 'El programa',
      ayuda:
        'Puedes usar console.log, setTimeout, Promise.resolve() con sus then, await y funciones con nombre.',
      renglones: 10,
      leer: ({ programa }) => programa,
      poner: (configuracion, programa) => {
        const leido = leer(programa);
        return 'error' in leido ? leido : { ...configuracion, programa };
      },
    },
  ],
});
