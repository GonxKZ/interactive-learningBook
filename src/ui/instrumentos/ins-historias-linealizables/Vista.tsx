/**
 * Arriba, una fila por persona y una barra por operación, que dura desde que sale la petición hasta que llega la
 * respuesta. De cada una que ya tiene sitio baja un hilo desde su instante hasta el orden. Debajo, lo que va valiendo
 * cada dato en la única copia.
 *
 * Si no se mira el reloj no hay instantes. Los hilos salen del centro de la barra y van adonde haga falta.
 */
import {
  comoVa,
  losDatos,
  losInstantes,
  quienVaDelante,
} from '#dominio/instrumentos/ins-historias-linealizables/busqueda.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-historias-linealizables/busqueda.ts';
import {
  alEmpezar,
  CABEN,
  corta,
  largoDe,
  leerHistoria,
} from '#dominio/instrumentos/ins-historias-linealizables/historia.ts';
import type { Operacion } from '#dominio/instrumentos/ins-historias-linealizables/historia.ts';
import { mesaDeLasHistorias } from '#dominio/instrumentos/ins-historias-linealizables/instrumento.ts';
import { cuantos, idDeOperacion } from '#dominio/instrumentos/ins-historias-linealizables/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { espera, hilo } from './trazado.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLasHistorias>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/* — Lo que vio cada uno ————————————————————————————————————————————————————————————— */

function Barra({
  cual,
  operacion,
  estado,
  pieza,
}: Con & { readonly cual: number; readonly operacion: Operacion }) {
  const { pide, recibe, que } = operacion;
  const largo = largoDe(estado.historia);
  const sitio: Medidas = { '--desde': pide / largo, '--dura': (recibe - pide + 1) / largo };
  return (
    <span
      className="historia__barra"
      data-que={que}
      data-va={comoVa(estado, cual)}
      style={sitio}
      {...pieza(idDeOperacion(cual))}
    >
      {corta(operacion)}
    </span>
  );
}

/** Los hilos van por detrás de las barras, y cada uno sale de un punto que sí se ve. */
function losHilos(estado: Props['estado'], personas: readonly string[]) {
  const { historia, puestas } = estado;
  const instantes = losInstantes(estado);
  const largo = largoDe(historia);
  return puestas.flatMap((cual, i) => {
    const operacion = historia[cual];
    if (operacion === undefined) return [];
    const instante = instantes[i];
    return [
      {
        cual,
        desde: (100 * (instante ?? (operacion.pide + operacion.recibe + 1) / 2)) / largo,
        fila: personas.indexOf(operacion.quien),
        filas: personas.length,
        hacia: (100 * (i + 0.5)) / historia.length,
        baja: instante !== undefined,
      },
    ];
  });
}

/** De la que ya había acabado a la que tiene que esperarla. El hueco que hay entre las dos es la razón. */
function lasEsperas(estado: Props['estado'], personas: readonly string[]) {
  const { historia } = estado;
  const largo = largoDe(historia);
  return historia.flatMap((operacion, cual) => {
    const antes = comoVa(estado, cual) === 'va-detras' ? quienVaDelante(estado, cual) : null;
    if (antes === null) return [];
    return [
      {
        cual,
        acaba: (100 * (antes.recibe + 1)) / largo,
        empieza: (100 * operacion.pide) / largo,
        deFila: personas.indexOf(antes.quien),
        aFila: personas.indexOf(operacion.quien),
      },
    ];
  });
}

function Gente({ estado, pieza }: Con) {
  const { historia, conReloj } = estado;
  const personas = [...new Set(historia.map(({ quien }) => quien))];
  const hilos = losHilos(estado, personas);
  const esperas = lasEsperas(estado, personas);
  return (
    <div className="historia__gente" {...pieza('historia')}>
      <ul>
        {personas.map((quien) => (
          <li key={quien}>{quien}</li>
        ))}
        <li>{conReloj ? 'con reloj' : 'sin reloj'}</li>
      </ul>
      <div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {esperas.map((una) => (
            <path key={`espera-${una.cual}`} data-espera="" d={espera({ ...una, filas: personas.length })} />
          ))}
          {hilos.map((uno) => (
            <path key={uno.cual} data-sin-reloj={uno.baja ? undefined : ''} d={hilo(uno)} />
          ))}
        </svg>
        {personas.map((quien) => (
          <p key={quien}>
            {historia.map((operacion, cual) =>
              operacion.quien === quien ? (
                <Barra key={cual} cual={cual} operacion={operacion} estado={estado} pieza={pieza} />
              ) : null,
            )}
          </p>
        ))}
        {esperas.map(({ cual, empieza, aFila }) => {
          const sitio: Medidas = { '--x': empieza / 100, '--fila-de': aFila + 0.5 };
          return <i key={`espera-${cual}`} data-espera="" style={sitio} aria-hidden />;
        })}
        {hilos.map(({ cual, desde, fila }) => {
          const sitio: Medidas = { '--x': desde / 100, '--fila-de': fila + 1 };
          return <i key={cual} style={sitio} aria-hidden />;
        })}
      </div>
    </div>
  );
}

/* — El orden y la copia ————————————————————————————————————————————————————————————— */

function Orden({ estado, pieza }: Con) {
  const { historia, puestas, hayOrden } = estado;
  return (
    <div
      className="historia__orden"
      data-hay={hayOrden === null ? undefined : hayOrden ? 'si' : 'no'}
      {...pieza('orden')}
    >
      <span>orden</span>
      <ol>
        {historia.map((_, i) => {
          const operacion = historia[puestas[i] ?? -1];
          return operacion === undefined ? (
            <li key={i} data-vacio="">
              {hayOrden === false ? '✕' : i + 1}
            </li>
          ) : (
            <li key={i} data-que={operacion.que}>
              <small>{operacion.quien}</small> {corta(operacion)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Lo que vale cada dato después de cada una de las puestas. Delante, el 0 con el que empieza. */
function Copia({ estado, pieza }: Con) {
  const { historia, puestas } = estado;
  return (
    <div className="historia__copia" {...pieza('copia')}>
      {Object.keys(alEmpezar(historia)).map((dato) => (
        <p key={dato}>
          <span>
            {dato} = <b>0</b>
          </span>
          {historia.map((_, i) => {
            const operacion = historia[puestas[i] ?? -1];
            const vale = operacion && losDatos({ historia, puestas: puestas.slice(0, i + 1) })[dato];
            const cambia = operacion?.que === 'escribe' && operacion.dato === dato;
            return (
              <i key={i} data-cambia={cambia ? '' : undefined}>
                {vale}
              </i>
            );
          })}
        </p>
      ))}
    </div>
  );
}

const Cuentas = ({ estado: { situaciones, callejones }, pieza }: Con) => (
  <p className="historia__cuentas" {...pieza('cuentas')}>
    <span data-valor>{cuantos(situaciones, 'situación probada', 'situaciones probadas')}</span>
    <span>{cuantos(callejones.length, 'callejón', 'callejones')}</span>
  </p>
);

const Vista = ({ estado, paso, pieza }: Props) => {
  const medidas: Medidas = { '--caben': estado.historia.length };
  return (
    <Dibujo paso={paso}>
      <div className="historia" style={medidas}>
        <Gente estado={estado} pieza={pieza} />
        <Orden estado={estado} pieza={pieza} />
        <Copia estado={estado} pieza={pieza} />
        <Cuentas estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
};

/* — Antes de empezar —————————————————————————————————————————————————————————— */

export default registrarVista(mesaDeLasHistorias, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'texto',
      id: 'historia',
      rotulo: 'La historia',
      ayuda:
        'El nombre, y desde la sexta letra lo que hace: `x=1--` escribe un 1 y `x?1--` lee y le contestan 1. Los guiones son lo que tarda.',
      renglones: CABEN.personas,
      leer: ({ texto }) => texto,
      poner: (configuracion: Configuracion, texto) => {
        const historia = leerHistoria(texto);
        return 'error' in historia ? historia : { ...configuracion, texto, historia };
      },
    },
    {
      clase: 'activar',
      id: 'reloj',
      rotulo: 'Cuenta el reloj de la pared',
      leer: ({ conReloj }) => conReloj,
      poner: (configuracion, conReloj) => ({ ...configuracion, conReloj }),
    },
  ],
});
