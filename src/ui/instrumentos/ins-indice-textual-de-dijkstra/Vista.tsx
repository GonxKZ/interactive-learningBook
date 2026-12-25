/**
 * El programa, impreso en la columna de la izquierda de un tablero. Cada momento deja una ficha en su línea y en su
 * vuelta, que son sus coordenadas. Con repeticiones cada una tiene su casilla. Con saltos no hay vueltas, y las fichas
 * se amontonan. Las que están llenas llevan escrita la gente que faltaba por contar, así que se ve de un vistazo en qué
 * líneas se puede uno fiar de `n`.
 */
import { mesaDeLasCoordenadas } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/instrumento.ts';
import { iguales } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/motor.ts';
import {
  PERSONAS_MAXIMAS,
  PROGRAMAS,
} from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/programas.ts';
import type { Instante } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/programas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { Algol } from '../comun/Algol.tsx';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { saltoDe, tableroDe } from './tablero.ts';
import type { Tablero } from './tablero.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLasCoordenadas>;

// — Las coordenadas ————————————————————————————————————————————————————————————

/** Un número con su nombre encima, como en un contador. */
const Cifra = ({
  nombre,
  valor,
  ...suyo
}: { readonly nombre: string; readonly valor: number } & ReturnType<Props['pieza']>) => (
  <span className="donde__cifra" {...suyo}>
    <span>{nombre}</span>
    <b data-valor>{valor}</b>
  </span>
);

function Contador({ estado, ahora, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly ahora: Instante }) {
  const veces = iguales(estado).length;
  return (
    <div className="donde__contador">
      <span className="donde__coordenadas" {...pieza('coordenadas')}>
        {ahora.coordenadas.map((una, cual) => (
          <Cifra
            key={cual}
            nombre={una.tipo === 'linea' ? 'línea' : 'vuelta'}
            valor={una.tipo === 'linea' ? una.linea : una.cual}
            {...pieza(`coordenadas/${cual}`)}
          />
        ))}
      </span>
      <span data-repetida={veces > 1 ? '' : undefined}>
        <Cifra nombre={veces === 1 ? 'vez' : 'veces'} valor={veces} {...pieza('veces')} />
      </span>
      <Cifra nombre="pasos" valor={estado.vistos.length - 1} {...pieza('reloj')} />
    </div>
  );
}

// — El tablero —————————————————————————————————————————————————————————————————

/** Los nombres que hay en los programas. Lo demás está escrito en castellano. */
const NOMBRES: ReadonlySet<string> = new Set(['n', 'abre', 'otra', 'cuenta', 'fin']);

/** Dos renglones de cabecera: desde dónde se ha llamado y qué vuelta es. */
const CABECERA = 2;
const fila = (linea: number): number => linea + CABECERA;
/** Delante van el salto, el número de la línea y su texto. */
const columna = (cual: number): number => cual + 4;

function Cabecera({ columnas, ahora }: Pick<Tablero, 'columnas' | 'ahora'>) {
  const conVueltas = columnas.some(({ vuelta }) => vuelta !== null);
  const llamadas = [...new Set(columnas.flatMap(({ desde }) => (desde === null ? [] : [desde])))];
  return (
    <>
      {llamadas.length > 0 && <span className="donde__eje">desde la línea</span>}
      {llamadas.map((desde) => {
        const suyas = columnas.flatMap((una, cual) => (una.desde === desde ? [cual] : []));
        const [primera = 0] = suyas;
        return (
          <span
            key={desde}
            className="donde__llamada"
            data-vista={columnas.some((una) => una.desde === desde && una.vista) ? '' : undefined}
            style={{ gridColumn: `${columna(primera)} / span ${suyas.length}` }}
          >
            {desde}
          </span>
        );
      })}
      <span className="donde__eje" data-de="vuelta">
        {conVueltas ? 'vuelta' : 'no hay vueltas'}
      </span>
      {columnas.map(({ vuelta, vista }, cual) =>
        vuelta === null ? null : (
          <span
            key={cual}
            className="donde__vuelta"
            data-vista={vista ? '' : undefined}
            data-ahora={cual === ahora?.columna ? '' : undefined}
            style={{ gridColumn: columna(cual) }}
          >
            {vuelta}
          </span>
        ),
      )}
    </>
  );
}

/** Por dónde ha venido, cuando no es de la línea de encima. En dos mitades, para que acabe en mitad de cada renglón. */
function Salto({ estado }: Pick<Props, 'estado'>) {
  const salto = saltoDe(estado);
  if (salto === null) return null;
  const [arriba, abajo] = [Math.min(salto.de, salto.a), Math.max(salto.de, salto.a)];
  return (
    <>
      <i
        className="donde__salto"
        data-parte="arriba"
        data-punta={salto.a === arriba ? '' : undefined}
        style={{ gridRow: fila(arriba) }}
      />
      {abajo - arriba > 1 && (
        <i className="donde__salto" style={{ gridRow: `${fila(arriba) + 1} / ${fila(abajo)}` }} />
      )}
      <i
        className="donde__salto"
        data-parte="abajo"
        data-punta={salto.a === abajo ? '' : undefined}
        style={{ gridRow: fila(abajo) }}
      />
    </>
  );
}

function Programa({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { columnas, casillas, monton, ahora } = tableroDe(estado);
  const { lineas } = PROGRAMAS[estado.programa];
  const medidas: Medidas = { '--lineas': lineas.length, '--columnas': columnas.length, '--monton': monton };
  const enUnaVuelta = ahora !== null && columnas[ahora.columna]?.vuelta !== null;
  return (
    <div className="donde__tablero" style={medidas} {...pieza('programa')}>
      <Cabecera columnas={columnas} ahora={ahora} />
      {ahora !== null && (
        <>
          <i
            className="donde__fila"
            data-actual
            style={{ gridRow: fila(ahora.linea) }}
            {...relacion('coordenadas', 'programa')}
          />
          {enUnaVuelta && (
            <i
              className="donde__columna"
              style={{ gridColumn: columna(ahora.columna) }}
              {...relacion('coordenadas', 'programa')}
            />
          )}
          {/* De aquí sale lo que la línea escribe. */}
          <b className="donde__marca" style={{ gridRow: fila(ahora.linea) }} data-valor>
            ▸
          </b>
        </>
      )}
      <Salto estado={estado} />
      {lineas.map((texto, cual) => {
        const sangria: Medidas = {
          gridRow: fila(cual + 1),
          '--nivel': (texto.length - texto.trimStart().length) / 2,
        };
        return (
          <span key={cual} className="donde__linea" style={sangria}>
            <span>{cual + 1}</span>
            <span>
              <Algol texto={texto.trimStart()} esNombre={(palabra) => NOMBRES.has(palabra)} />
            </span>
          </span>
        );
      })}
      {casillas.map(({ linea, columna: cual, fichas }) => (
        <span
          key={`${linea}.${cual}`}
          className="donde__casilla"
          style={{ gridRow: fila(linea), gridColumn: columna(cual) }}
        >
          {fichas.map(({ paso, faltan }) => (
            <span
              key={paso}
              className="donde__ficha"
              data-faltan={faltan}
              data-ahora={paso === estado.vistos.length - 1 ? '' : undefined}
            >
              {faltan > 0 && <span>{faltan}</span>}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

// — La habitación ——————————————————————————————————————————————————————————————

/** Rellenas, las que han entrado y no se han contado. */
const Gente = ({ cuantas, contadas = cuantas }: { readonly cuantas: number; readonly contadas?: number }) =>
  Array.from({ length: cuantas }, (_, cual) => (
    <svg
      key={cual}
      className="donde__persona"
      viewBox="0 0 10 16"
      data-falta={cual >= contadas ? '' : undefined}
    >
      <path d="M1 15.4V10a4 4 0 0 1 8 0v5.4z" />
      <circle cx="5" cy="3.4" r="2.6" />
    </svg>
  ));

function Habitacion({
  estado,
  ahora,
  sucesos,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'sucesos' | 'pieza' | 'relacion'> & { readonly ahora: Instante }) {
  const { esperan, dentro, n } = ahora.variables;
  const antes = estado.vistos.at(-2)?.variables;
  const escribe =
    sucesos.some(({ tipo }) => tipo === 'llega') &&
    antes !== undefined &&
    (antes.esperan !== esperan || antes.dentro !== dentro || antes.n !== n);
  return (
    <div className="donde__habitacion" {...pieza('variables')}>
      <i
        className="donde__flecha"
        data-escribe={escribe ? '' : undefined}
        {...relacion('programa', 'variables')}
      />
      <span className="donde__cartel">
        <i>n</i> ={' '}
        <b data-vacia={n === null ? '' : undefined} data-valor>
          {n ?? '\u00a0'}
        </b>
      </span>
      <span className="donde__dentro" data-cerrada={estado.fin ? '' : undefined}>
        <Gente cuantas={dentro} contadas={n ?? 0} />
      </span>
      <span className="donde__fuera">
        <Gente cuantas={esperan} />
      </span>
    </div>
  );
}

function Vista({ estado, sucesos, paso, pieza, relacion }: Props) {
  const ahora = estado.vistos.at(-1);
  if (ahora === undefined) return null;
  return (
    <Dibujo paso={paso} mira="[data-actual]">
      <Contador estado={estado} ahora={ahora} pieza={pieza} />
      <Cede minimo={5}>
        <Programa estado={estado} pieza={pieza} relacion={relacion} />
      </Cede>
      <p className="donde__leyenda">
        <span>
          <span className="donde__ficha" data-faltan="0" /> un momento
        </span>
        <span>
          <span className="donde__ficha" data-faltan="1">
            <span>1</span>
          </span>{' '}
          con alguien sin contar
        </span>
      </p>
      <Habitacion estado={estado} ahora={ahora} sucesos={sucesos} pieza={pieza} relacion={relacion} />
    </Dibujo>
  );
}

export default registrarVista(mesaDeLasCoordenadas, {
  Vista,
  viajes,
  // En las otras dos hay una pregunta, y sus respuestas valen para la gente que tienen.
  ajustables: ['una-repeticion', 'desde-un-procedimiento'],
  ajustes: [
    {
      clase: 'numero',
      id: 'personas',
      rotulo: 'Personas en la puerta',
      minimo: 1,
      maximo: PERSONAS_MAXIMAS,
      leer: ({ personas }) => personas,
      poner: (configuracion, personas) => ({ ...configuracion, personas }),
    },
  ],
});
