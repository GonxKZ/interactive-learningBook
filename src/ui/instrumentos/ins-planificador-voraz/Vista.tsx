import type { CSSProperties } from 'react';
import { NOMBRES_DE_GRAFO } from '#dominio/instrumentos/ins-planificador-voraz/grafos.ts';
import type { NombreDeGrafo } from '#dominio/instrumentos/ins-planificador-voraz/grafos.ts';
import {
  MAXIMO_DE_TRABAJADORES,
  cadenaDe,
  conComa,
  cuentasDe,
  mesaDelVoraz,
} from '#dominio/instrumentos/ins-planificador-voraz/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-planificador-voraz/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { AtributosDePieza, AtributosDeRelacion, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { lineasDe, medidasDelPlano, ranurasDe, sitiosDe, tareasDibujadas, viajesDe } from './geometria.ts';
import type { Ranura, TareaDibujada } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelVoraz>;
/** Lo que hace tocable cada cosa, o nada si se está enseñando lo de antes. */
interface Manos {
  readonly pieza: (id: string) => Partial<AtributosDePieza>;
  readonly relacion: (desde: string, hacia: string) => Partial<AtributosDeRelacion>;
  /** La marca de un número que espera a que le llegue el nuevo. */
  readonly dato: { readonly 'data-valor'?: '' };
}
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;
type ConEstado = { readonly estado: Estado } & Manos;

const con = (medidas: Medidas): Medidas => medidas;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Una tarea. Al hacerla se le pone al lado el turno. Antes lleva un punto por cada una que le falta. */
function LaTarea({
  tarea,
  enCadena,
  pieza,
}: { readonly tarea: TareaDibujada; readonly enCadena: boolean } & Manos) {
  const { numero, como, turno, leFaltan, columna, renglon } = tarea;
  return (
    <span
      className="vor-tarea"
      data-como={como}
      data-cadena={si(enCadena)}
      style={con({ '--columna': columna, '--renglon': renglon })}
      {...pieza(`tarea-${numero}`)}
    >
      <b>{numero}</b>
      {turno !== null && <span className="vor-turno">{turno}</span>}
      {leFaltan > 0 && (
        <span className="vor-faltan" aria-hidden>
          {Array.from({ length: leFaltan }, (_, cual) => (
            <i key={cual} />
          ))}
        </span>
      )}
    </span>
  );
}

function Grafo(props: ConEstado) {
  const { estado, relacion } = props;
  const tareas = tareasDibujadas(estado);
  const { columnas, renglones } = medidasDelPlano(tareas);
  const lineas = lineasDe(estado);
  const cadena = new Set(cadenaDe(estado));
  return (
    <div className="vor-grafo">
      <svg viewBox={`0 0 ${columnas} ${renglones}`} preserveAspectRatio="none" aria-hidden focusable="false">
        {/* La cadena más larga va subrayada como con un rotulador, por debajo de todo. */}
        {lineas
          .filter(({ enCadena }) => enCadena)
          .map(({ desde, hasta, d }) => (
            <path key={`${desde}-${hasta}`} className="vor-rotulador" d={d} />
          ))}
        {lineas.map(({ desde, hasta, d, enCadena }) => (
          <path
            key={`${desde}-${hasta}`}
            className="vor-linea"
            data-cadena={si(enCadena)}
            d={d}
            {...relacion(`tarea-${desde}`, `tarea-${hasta}`)}
          />
        ))}
      </svg>
      {tareas.map((tarea) => (
        <LaTarea key={tarea.numero} tarea={tarea} enCadena={cadena.has(tarea.numero)} {...props} />
      ))}
    </div>
  );
}

/** Los trabajadores, uno por columna: lo que hace ahora y cuántas lleva. */
function Gente({ estado, pieza, dato }: ConEstado) {
  return (
    <div className="vor-gente">
      <span className="vor-rotulos" aria-hidden>
        <span>trabajador</span>
        <span>hace la</span>
        <span>lleva</span>
      </span>
      {Array.from({ length: estado.trabajadores }, (_, lugar) => {
        const tarea = estado.abierto[lugar];
        const lleva = estado.turnos.filter((tareas) => tareas[lugar] !== undefined).length;
        return (
          <span
            key={lugar}
            className="vor-trabajador"
            data-ocupado={si(tarea !== undefined)}
            {...pieza(`trabajador-${lugar + 1}`)}
          >
            <i>{lugar + 1}</i>
            <b {...dato}>{tarea ?? '–'}</b>
            <span>{lleva}</span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * Una columna por turno y un cuadro por trabajador. Los turnos que aún no han sido dejan su hueco, y va del color de la
 * cadena si se lo guarda ella.
 */
const Ranuras = ({
  ranuras,
  conNumeros,
}: {
  readonly ranuras: readonly Ranura[];
  readonly conNumeros: boolean;
}) => (
  <span className="vor-ranuras" aria-hidden>
    {ranuras.map(({ ancho, turno, tareas, guardada }, lugar) => (
      <span
        key={lugar}
        className="vor-ranura"
        data-hay={si(turno !== null)}
        data-guardada={si(guardada)}
        style={con({ '--parte-de-turno': ancho })}
      >
        <span className="vor-pila">
          {tareas.map((tarea, quien) => (
            <i key={quien} data-hecha={si(tarea !== null)}>
              {conNumeros && tarea}
            </i>
          ))}
        </span>
        <small>{turno}</small>
      </span>
    ))}
  </span>
);

/** A partir de aquí no caben los números de las tareas en los cuadros. */
const RANURAS_CON_NUMERO = 7;
const TRABAJADORES_CON_NUMERO = 3;

function Cuentas({ estado, pieza, dato }: ConEstado) {
  const { llenos, sinLlenar, trabajo, profundidad, tope } = cuentasDe(estado);
  const { trabajadores } = estado;
  const caben = Math.max(Math.ceil(trabajo / trabajadores), profundidad);
  const { llenas, sinLlenar: aMedias } = ranurasDe(estado);
  const conNumeros = caben <= RANURAS_CON_NUMERO && trabajadores <= TRABAJADORES_CON_NUMERO;
  const van = llenos + sinLlenar;
  return (
    <div className="vor-cuentas" style={con({ '--caben': caben })}>
      <div className="vor-cuenta" {...pieza('llenos')}>
        <span className="vor-cuantos">
          <span>
            llenos <b {...dato}>{llenos}</b> de {conComa(trabajo / trabajadores)}
          </span>
          {llenos > 0 && <small>turno</small>}
        </span>
        <Ranuras ranuras={llenas} conNumeros={conNumeros} />
      </div>
      <div className="vor-cuenta" {...pieza('sin-llenar')}>
        <span className="vor-cuantos">
          <span>
            sin llenar <b {...dato}>{sinLlenar}</b> de {profundidad}
          </span>
          {sinLlenar > 0 && <small>turno</small>}
        </span>
        <Ranuras ranuras={aMedias} conNumeros={conNumeros} />
      </div>
      <p className="vor-tope" {...pieza('tope')}>
        {van === 1 ? 'va 1 turno' : `van ${van} turnos`}, y el tope es {conComa(trabajo / trabajadores)} +{' '}
        {profundidad} = <b {...dato}>{conComa(tope)}</b>
      </p>
    </div>
  );
}

function Lamina(props: ConEstado) {
  const { estado, pieza, dato } = props;
  const quedan = cadenaDe(estado).length;
  return (
    <>
      <Grafo {...props} />
      <p className="vor-cadena" {...pieza('cadena')}>
        <span>la cadena más larga que queda</span>{' '}
        <b {...dato}>{quedan === 1 ? '1 tarea' : `${quedan} tareas`}</b>
      </p>
      <Gente {...props} />
      <Cuentas {...props} />
    </>
  );
}

const SIN_TOCAR: Manos = { pieza: () => ({}), relacion: () => ({}), dato: {} };

function Vista({ estado, anterior, sucesos, paso, medio, pieza, relacion }: Props) {
  const viaja = viajesDe(sucesos).length > 0;
  const { columnas, renglones } = medidasDelPlano(sitiosDe(estado.grafo));
  return (
    <div
      className="vor banco__desliza"
      style={con({
        '--este-paso': paso,
        '--columnas': columnas,
        '--renglones': renglones,
        '--trabajadores': estado.trabajadores,
      })}
    >
      <div className="vor-sitio">
        <div className="vor-lamina">
          <Lamina estado={estado} pieza={pieza} relacion={relacion} dato={{ 'data-valor': '' }} />
        </div>
        {/* Mientras la tarea va de camino, todo sigue como estaba. */}
        {anterior !== null && viaja && medio === 'pantalla' && (
          <div className="vor-lamina vor-lamina--antes" aria-hidden>
            <Lamina estado={anterior} {...SIN_TOCAR} />
          </div>
        )}
      </div>
    </div>
  );
}

const ROTULOS: Readonly<Record<NombreDeGrafo, string>> = {
  'ordenar-cuatro': 'ordenar cuatro números',
  'fila-y-sueltas': 'una fila y cuatro sueltas',
  'tres-filas': 'tres filas',
  bucle: 'un bucle partido por la mitad',
};

export default registrarVista(mesaDelVoraz, {
  Vista,
  viajes: ({ sucesos }) => viajesDe(sucesos),
  ajustables: ['ordenar-cuatro', 'libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'grafo',
      rotulo: 'Tareas',
      opciones: NOMBRES_DE_GRAFO.map((valor) => ({ valor, rotulo: ROTULOS[valor] })),
      leer: ({ grafo }) => grafo,
      poner: (configuracion, valor) => ({
        ...configuracion,
        grafo: NOMBRES_DE_GRAFO.find((uno) => uno === valor) ?? configuracion.grafo,
      }),
    },
    {
      clase: 'numero',
      id: 'trabajadores',
      rotulo: 'Trabajadores',
      minimo: 1,
      maximo: MAXIMO_DE_TRABAJADORES,
      leer: ({ trabajadores }) => trabajadores,
      poner: (configuracion, trabajadores) => ({ ...configuracion, trabajadores }),
    },
  ],
});
