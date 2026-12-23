/**
 * Un procesador para varias tareas que se repiten. Arriba, la cuenta hecha de antemano: lo que piden, pegado en
 * una regla que acaba en el 100 %. Debajo, el tiempo, con un renglón por tarea. En él está a lápiz la cuenta de la
 * respuesta, que da saltos hasta donde cree que acabará, y encima se va escribiendo lo que ocurre de verdad.
 */
import { cota, tiempoDeRespuesta, utilizacion } from '#dominio/instrumentos/ins-planificabilidad/cuentas.ts';
import { ratosDe, trabajosDe } from '#dominio/instrumentos/ins-planificabilidad/historia.ts';
import type { Rato, Trabajo } from '#dominio/instrumentos/ins-planificabilidad/historia.ts';
import { mesaDePlanificabilidad } from '#dominio/instrumentos/ins-planificabilidad/instrumento.ts';
import {
  idDeHistoria,
  idDeRato,
  idDeTarea,
  idDeTrabajo,
} from '#dominio/instrumentos/ins-planificabilidad/piezas-de-la-historia.ts';
import {
  caben,
  idDeParte,
  idDeVuelta,
  porcentaje,
} from '#dominio/instrumentos/ins-planificabilidad/piezas.ts';
import { elegida, plazoDe } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import type { Configuracion, TareaViva } from '#dominio/instrumentos/ins-planificabilidad/simulacion.ts';
import {
  COMO_MUCHO,
  escribirTareas,
  leerTareas,
} from '#dominio/instrumentos/ins-planificabilidad/tareas-escritas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Eje, enElInstante, enElTiempo, Rollo } from '../linea-de-tiempo/Rollo.tsx';
import type { Medidas } from '../linea-de-tiempo/Rollo.tsx';
import { DEDO } from '../linea-de-tiempo/tiempo.ts';
import type { Escala, Trecho } from '../linea-de-tiempo/tiempo.ts';
import {
  escalaDe,
  hastaDonde,
  largoDeLaRegla,
  saltoEnPapel,
  saltosDe,
  zonasDelRenglon,
} from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDePlanificabilidad>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/* — La escala, una vez por configuración ————————————————————————————————— */

const escalas = new WeakMap<Configuracion, Escala>();

function laEscala(escena: string, configuracion: Configuracion): Escala {
  const sabida = escalas.get(configuracion);
  if (sabida !== undefined) return sabida;
  const suya = mesaDePlanificabilidad.escenarios.find(({ id }) => id === escena);
  const historias =
    suya?.comparar === undefined ? [configuracion] : [suya.configuracion, suya.comparar.configuracion];
  const escala = escalaDe(historias, suya?.horizonte ?? 0);
  escalas.set(configuracion, escala);
  return escala;
}

/** Hasta dónde llega el dedo a cada lado de algo estrecho. */
const alcance = ({ desde, hasta }: Trecho, zona: Trecho): Medidas => ({
  '--antes-de': desde - zona.desde,
  '--despues-de': zona.hasta - hasta,
});

/* — La cuenta hecha antes de empezar ———————————————————————————————————————— */

function Cuenta({ estado, pieza }: Con) {
  const { tareas, regla } = estado;
  const uso = utilizacion(tareas);
  const largo: Medidas = { '--largo': largoDeLaRegla(uso) };
  const laCota = cota(tareas.length);
  const enLaCota: Medidas = { '--en': laCota };
  return (
    <div className="cab__cuenta" {...pieza('cuentas')}>
      <p className="cab__veredicto">
        Piden el {porcentaje(uso)}. En teoría, <b data-valor>{caben(estado) ? 'caben' : 'no caben'}</b>
      </p>
      <div className="cab__regla" style={largo}>
        <div className="cab__uso" {...pieza('cuentas/uso')}>
          {tareas.map(({ nombre, computo, periodo }, cual) => {
            const parte: Medidas = { '--parte-de': computo / periodo, '--letras': nombre.length + 1 };
            return (
              <span
                key={nombre}
                className="cab__parte"
                data-tinte={cual}
                style={parte}
                {...pieza(idDeParte(cual))}
              >
                <b>{nombre}</b>
              </span>
            );
          })}
        </div>
        <i className="cab__lleno" aria-hidden>
          100&nbsp;%
        </i>
        {regla === 'rm' && (
          <span className="cab__cota" style={enLaCota} {...pieza('cuentas/cota')}>
            cota <span data-valor>{porcentaje(laCota)}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/* — Los trabajos de una tarea ——————————————————————————————————————————————— */

/** Una marca a lápiz: lo hizo a tiempo o no. */
const Marca = ({ bien }: { readonly bien: boolean }) => (
  <svg viewBox="0 0 10 10" aria-hidden>
    <path
      d={
        bien
          ? 'M1.2 5.4C2.4 6.4 3.2 7.4 4 8.8 5.2 5.4 6.8 3 9 1.2'
          : 'M1.6 1.4C4 3.8 6.2 6 8.6 8.8M8.2 1.2C6 3.8 3.8 6.2 1.4 8.6'
      }
    />
  </svg>
);

/** Lo que se apunta al cerrar un trabajo: lo que ha tardado, o que no llegó. */
function Resultado({ trabajo: { como, llego, hasta } }: { readonly trabajo: Trabajo }) {
  if (como === 'pendiente') return null;
  return (
    <span className="cab__resultado">
      <Marca bien={como === 'acabado'} />
      {como === 'acabado' && <span>{hasta - llego}</span>}
    </span>
  );
}

function TrabajoDibujado({
  trabajo,
  ratos,
  estado,
  pieza,
  nuevo,
}: Con & {
  readonly trabajo: Trabajo;
  readonly ratos: readonly { readonly rato: Rato; readonly zona: Trecho }[];
  readonly nuevo: boolean;
}) {
  const { tarea, numero, llego, plazo, hasta, como } = trabajo;
  const medidas: Medidas = { ...enElTiempo({ desde: llego, hasta: plazo }), '--hasta': hasta };
  return (
    <span
      className="cab__trabajo"
      data-como={como}
      data-nuevo={nuevo ? '' : undefined}
      style={medidas}
      {...pieza(idDeTrabajo(tarea, numero))}
    >
      <i className="cab__espera" />
      <span className="cab__ratos">
        {ratos.map(({ rato, zona }) => {
          const suyo = { desde: rato.desde - llego, hasta: rato.hasta - llego };
          const estilo: Medidas = { ...enElTiempo(suyo), ...alcance(rato, zona) };
          return (
            <span key={rato.desde} className="tiempo-trozo" style={estilo} {...pieza(idDeRato(estado, rato))}>
              <i className="tiempo-bloque" />
            </span>
          );
        })}
      </span>
      <Resultado trabajo={trabajo} />
    </span>
  );
}

function Historia({
  estado,
  anterior,
  pieza,
  cual,
  dedo,
}: Con & Pick<Props, 'anterior'> & { readonly cual: number; readonly dedo: number }) {
  const ratos = ratosDe(estado).filter(({ tarea }) => tarea === cual);
  const zonas = zonasDelRenglon(ratos, hastaDonde(estado, 0), dedo);
  const conZona = ratos.map((rato, lugar) => ({ rato, zona: zonas[lugar] ?? rato }));
  return (
    <span className="cab__historia" {...pieza(idDeHistoria(cual))}>
      {trabajosDe(estado, cual).map((trabajo) => (
        <TrabajoDibujado
          key={trabajo.llego}
          trabajo={trabajo}
          ratos={conZona.filter(({ rato }) => rato.llego === trabajo.llego)}
          estado={estado}
          pieza={pieza}
          nuevo={anterior !== null && trabajo.llego > anterior.ahora}
        />
      ))}
    </span>
  );
}

/* — La cuenta de la respuesta, a lápiz ———————————————————————————————————————— */

function Respuesta({ estado, pieza, cual, dedo }: Con & { readonly cual: number; readonly dedo: number }) {
  const { pasos, cabe } = tiempoDeRespuesta(estado.tareas, cual);
  const saltos = saltosDe(pasos);
  const acaba = pasos.at(-1) ?? 0;
  const zonas = zonasDelRenglon(saltos, acaba, dedo);
  return (
    <span
      className="cab__respuesta"
      data-cabe={cabe ? '' : undefined}
      style={enElTiempo({ desde: 0, hasta: acaba })}
      {...pieza(`${idDeTarea(cual)}/respuesta`)}
    >
      {saltos.map((salto, lugar) => (
        <span
          key={salto.hasta}
          className="cab__salto"
          style={{ ...enElTiempo(salto), ...alcance(salto, zonas[lugar] ?? salto) }}
          {...pieza(idDeVuelta(cual, lugar))}
        />
      ))}
      <b data-valor>{cabe ? `≤\u00a0${acaba}` : 'se pasa'}</b>
    </span>
  );
}

/* — Un renglón por tarea ———————————————————————————————————————————————————— */

const leQueda = ({ queda }: TareaViva): string => {
  if (queda === 0) return 'ha acabado';
  return queda === 1 ? 'falta 1' : `faltan ${queda}`;
};

function Renglon(
  props: Con &
    Pick<Props, 'anterior'> & { readonly cual: number; readonly tarea: TareaViva; readonly dedo: number },
) {
  const { estado, pieza, cual, tarea, dedo } = props;
  const id = idDeTarea(cual);
  return (
    <div
      className="cab__renglon"
      data-tinte={cual}
      data-le-toca={elegida(estado) === cual ? '' : undefined}
      {...pieza(id)}
    >
      <span className="cab__quien">
        <b>{tarea.nombre}</b>
        <span {...pieza(`${id}/trabajo`)}>
          <span data-valor>{leQueda(tarea)}</span>
        </span>
        <span {...pieza(`${id}/plazo`)}>
          <span data-valor>hasta el {plazoDe(tarea)}</span>
        </span>
      </span>
      {estado.regla === 'rm' && <Respuesta estado={estado} pieza={pieza} cual={cual} dedo={dedo} />}
      <Historia {...props} />
    </div>
  );
}

function Vista(props: Props) {
  const { estado, anterior, escena, configuracion, paso, medio, pieza } = props;
  const { tareas, ahora, regla } = estado;
  const escala = laEscala(escena, configuracion);
  const enPapel = medio === 'papel';
  const ancho = hastaDonde(estado, enPapel ? 0 : escala.ventana);
  const medidas: Medidas = {
    '--antes': anterior?.ahora ?? ahora,
    '--ahora': ahora,
    '--este-paso': paso,
    // En papel no hay quien desplace nada: la historia entera se ajusta al ancho, y a la derecha cabe lo escrito.
    '--minima': enPapel ? 0 : escala.minima,
    '--ventana': enPapel ? ancho * 1.1 : escala.ventana,
  };
  const quien = elegida(estado);
  return (
    <div className="tiempo cab banco__desliza" data-regla={regla} style={medidas}>
      <Cuenta estado={estado} pieza={pieza} />
      <p className="cab__reparto">
        <span {...pieza('reloj')}>
          <b data-valor>{ahora} ms</b>
        </span>
        <span {...pieza('procesador')}>
          El procesador,{' '}
          <b data-valor>{quien === null ? 'libre' : `para «${tareas[quien]?.nombre ?? ''}»`}</b>
        </span>
      </p>
      <Rollo ancho={ancho}>
        {tareas.map((tarea, cual) => (
          <Renglon
            key={tarea.nombre}
            estado={estado}
            anterior={anterior}
            pieza={pieza}
            tarea={tarea}
            cual={cual}
            dedo={DEDO / escala.minima}
          />
        ))}
        <Eje hasta={ancho} salto={enPapel ? saltoEnPapel(ancho) : escala.salto} />
        <i className="tiempo-ahora" style={enElInstante(ahora)} />
      </Rollo>
    </div>
  );
}

const REGLAS = [
  { valor: 'rm', rotulo: 'La que más se repite' },
  { valor: 'edf', rotulo: 'La del plazo más cercano' },
] as const;

export default registrarVista(mesaDePlanificabilidad, {
  Vista,
  viajes,
  acciones: ({ tareas, ahora, hasta }) =>
    ahora >= hasta
      ? []
      : tareas.flatMap(({ queda }, tarea) => (queda === 0 ? [] : [{ tipo: 'alargar', tarea } as const])),
  ajustes: [
    {
      clase: 'elegir',
      id: 'regla',
      rotulo: 'Quién va primero',
      opciones: REGLAS,
      leer: ({ regla }) => regla,
      poner: (configuracion, valor) => ({
        ...configuracion,
        regla: REGLAS.find((regla) => regla.valor === valor)?.valor ?? configuracion.regla,
      }),
    },
    {
      clase: 'texto',
      id: 'tareas',
      rotulo: 'Las tareas',
      ayuda: `Una por renglón, hasta ${COMO_MUCHO}: su nombre, los milisegundos que necesita y cada cuántos le llega trabajo.`,
      renglones: COMO_MUCHO,
      leer: ({ tareas }) => escribirTareas(tareas),
      poner: (configuracion, escrito) => {
        const tareas = leerTareas(escrito);
        return 'error' in tareas ? tareas : { ...configuracion, tareas };
      },
    },
  ],
});
