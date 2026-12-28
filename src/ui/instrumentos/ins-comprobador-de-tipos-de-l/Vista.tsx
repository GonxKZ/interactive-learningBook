/**
 * Encima de cada línea del programa se levanta un muro. Cada ladrillo es un trozo con su tipo, y se apoya en los de los
 * trozos que lleva dentro. La forma dice el tipo, así que se ve si las dos de abajo son iguales. Debajo está la regla del
 * último ladrillo, con sus premisas, y arriba, los nombres de los que ya se sabe el tipo.
 */
import {
  cuantosTraeL,
  mesaDelComprobador,
} from '#dominio/instrumentos/ins-comprobador-de-tipos-de-l/instrumento.ts';
import { partirEnFichas, REGLAS_DE_TIPO } from '#dominio/lenguaje-l/index.ts';
import type { AccionDeGuion, JuicioEscrito } from '#dominio/lenguaje-l/index.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { useAsomar, useCentrar } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { formaDe, levantar } from './muro.ts';
import type { Hilera } from './muro.ts';

type Props = PropsDeVista<typeof mesaDelComprobador>;

/** Un tipo con su forma. El de una función no cabe en un ladrillo, y se lee entero al tocarlo. */
function Tipo({ tipo, corto = false }: { readonly tipo: string; readonly corto?: boolean }) {
  const forma = formaDe(tipo);
  const texto = corto && forma === 'funcion' ? 'fn' : tipo;
  return (
    <span className="tipos__tipo" data-forma={forma}>
      <i aria-hidden="true" />
      {texto}
    </span>
  );
}

/** Una sentencia no tiene tipo: está bien o está mal. */
const loQueSale = ({ tipo, seSostiene }: JuicioEscrito): string => tipo ?? (seSostiene ? 'bien' : 'mal');

/** Lo que se desliza por dentro se puede recorrer también con el teclado. */
const seDesliza = (medio: Props['medio'], nombre: string) =>
  medio === 'pantalla' ? { role: 'group', tabIndex: 0, 'aria-label': nombre } : {};

/** Los nombres de los que se sabe el tipo. Los de L solo se cuentan, hasta que se toca la lista. */
function Conocidos({
  estado: { vista, guion, hechos },
  pieza,
  medio,
}: Pick<Props, 'estado' | 'pieza' | 'medio'>) {
  const suya = pieza('conocidos');
  const abierta = suya['data-elegida'] !== undefined;
  const cuantos = vista.conocidos.length;
  const deL = Math.min(cuantosTraeL(guion), cuantos);
  const tira = useCentrar<HTMLDivElement>('[data-recien]', hechos);
  return (
    <div className="tipos__conocidos" {...suya}>
      <p>
        Se sabe el tipo de <b data-valor>{cuantos}</b> {cuantos === 1 ? 'nombre' : 'nombres'}
        {!abierta && deL > 0 && (
          <span className="tipos__de-l">
            {deL === cuantos ? ', los que ya trae L' : `, y ${deL} venían con L`}
          </span>
        )}
        .
      </p>
      <div
        ref={tira}
        className="tipos__nombres banco__desliza"
        {...seDesliza(medio, 'Los nombres y su tipo')}
      >
        {vista.conocidos.map(({ simbolo, nombre, tipo }, i) =>
          i < deL && !abierta ? null : (
            <span
              key={simbolo}
              className="tipos__conocido"
              data-recien={i === cuantos - 1 ? '' : undefined}
              {...pieza(`conocido-${simbolo}`)}
            >
              <code>{nombre}</code>
              <Tipo tipo={tipo} />
            </span>
          ),
        )}
      </div>
    </div>
  );
}

interface Obra extends Pick<Props, 'pieza'> {
  /** Los juicios ya hechos y los que esperan, por su nodo. */
  readonly hechos: ReadonlySet<number>;
  readonly esperan: ReadonlySet<number>;
  readonly ultimo: number | null;
  /** El último que se ha hecho, aunque después se haya apuntado un nombre o un error. */
  readonly aLaVista: number | null;
}

/** Cómo está un ladrillo, y lo que hace que se pueda tocar. Sin empezar, solo guarda su sitio. */
const comoEsta = ({ hechos, esperan, ultimo, pieza }: Obra, { nodo, seSostiene }: JuicioEscrito) => {
  const hecho = hechos.has(nodo);
  const espera = esperan.has(nodo);
  return {
    'data-estado': hecho ? (seSostiene ? 'puesto' : 'cae') : espera ? 'espera' : 'falta',
    'data-ultimo': nodo === ultimo ? '' : undefined,
    ...(hecho ? pieza(`juicio-${nodo}`) : espera ? pieza(`espera-${nodo}`) : {}),
  };
};

/** Lo que tiene que quedar a la vista. Un muro se ve entero, con la línea que lleva debajo. */
const siEsElUltimo = ({ aLaVista }: Obra, juicios: readonly JuicioEscrito[]) =>
  juicios.some(({ nodo }) => nodo === aLaVista) ? '' : undefined;

function Techo({ juicio, ...obra }: Obra & { readonly juicio: JuicioEscrito }) {
  return (
    <span className="tipos__techo" data-actual={siEsElUltimo(obra, [juicio])} {...comoEsta(obra, juicio)}>
      {obra.hechos.has(juicio.nodo) ? <Tipo tipo={loQueSale(juicio)} /> : REGLAS_DE_TIPO[juicio.regla].nombre}
    </span>
  );
}

function Muro({ hilera, ...obra }: Obra & { readonly hilera: Hilera }) {
  const { fichas, ladrillos, sangria, texto } = hilera;
  if (ladrillos.length === 0) return <code className="tipos__linea">{texto}</code>;
  const alto = 1 + Math.max(...ladrillos.map(({ altura }) => altura));
  const medidas: Medidas = { '--alto': alto, '--sangria': sangria };
  const actual = siEsElUltimo(
    obra,
    ladrillos.map(({ juicio }) => juicio),
  );
  return (
    <div className="tipos__muro" data-actual={actual} style={medidas}>
      {fichas.map((ficha, i) => (
        <code
          key={i}
          className="tipos__ficha"
          data-separada={ficha.separada ? '' : undefined}
          style={{ gridRow: alto + 1, gridColumn: i + 1 }}
        >
          {ficha.texto}
        </code>
      ))}
      {ladrillos.map(({ juicio, desde, hasta, altura }) => (
        <span
          key={juicio.nodo}
          className="tipos__ladrillo"
          style={{ gridRow: alto - altura, gridColumn: `${desde + 1} / ${hasta + 1}` }}
          {...comoEsta(obra, juicio)}
        >
          {/* Está desde el principio, sin verse, para que nada se corra al ponerlo. */}
          <Tipo tipo={loQueSale(juicio)} corto />
        </span>
      ))}
    </div>
  );
}

/** La regla del último juicio, con lo que pide y si se cumple. Lo que falla va primero, que es lo que hay que leer. */
function Regla({ juicio }: { readonly juicio: JuicioEscrito | undefined }) {
  if (juicio === undefined) return <p>Todavía no se ha juzgado nada.</p>;
  const { nombre, enunciado } = REGLAS_DE_TIPO[juicio.regla];
  return (
    <>
      <p>
        Regla de {nombre}. {enunciado.replaceAll('`', '')}
      </p>
      {juicio.premisas.length > 0 && (
        <ul>
          {juicio.premisas
            .toSorted((una, otra) => Number(una.seCumple) - Number(otra.seCumple))
            .map(({ texto, seCumple }, i) => (
              <li key={i} data-falla={seCumple ? undefined : ''}>
                <b>{seCumple ? 'sí' : 'no'}</b> {texto.replaceAll('`', '')}
              </li>
            ))}
        </ul>
      )}
    </>
  );
}

function Vista({ estado, pieza, paso, medio }: Props) {
  const { guion, vista, hechos } = estado;
  const { texto, esperan, juicios, errores } = vista;
  const programa = useAsomar<HTMLDivElement>('[data-actual]', paso);
  const todos = guion.flatMap((suceso) => (suceso.tipo === 'juicio' ? [suceso.juicio] : []));
  const aLaVista = juicios.at(-1)?.nodo ?? null;
  const obra: Obra = {
    pieza,
    hechos: new Set(juicios.map(({ nodo }) => nodo)),
    esperan: new Set(esperan.map(({ nodo }) => nodo)),
    ultimo: guion[hechos - 1]?.tipo === 'juicio' ? aLaVista : null,
    aLaVista,
  };
  return (
    <div className="tipos" data-en-papel={medio === 'papel' ? '' : undefined}>
      <Conocidos estado={estado} pieza={pieza} medio={medio} />
      <div
        ref={programa}
        className="tipos__obra banco__desliza"
        {...seDesliza(medio, 'El programa y sus muros')}
      >
        {levantar(texto, partirEnFichas(texto).fichas, todos).map((hilera) => (
          <div key={hilera.numero} className="tipos__hilera">
            {hilera.techos.map((juicio) => (
              <Techo key={juicio.nodo} juicio={juicio} {...obra} />
            ))}
            <Muro hilera={hilera} {...obra} />
          </div>
        ))}
      </div>
      <div className="tipos__regla">
        <div className="banco__desliza" {...seDesliza(medio, 'La última regla que se ha usado')}>
          <Regla juicio={juicios.at(-1)} />
        </div>
      </div>
      {errores.length > 0 && (
        <div className="tipos__errores">
          {errores.map(({ mensaje, tramo }, i) => (
            <p key={i} {...pieza(`error-${i}`)}>
              Línea {tramo.inicio.linea}. {mensaje.replaceAll('`', '')}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

const AJUSTES: readonly Ajuste<Props['configuracion']>[] = [
  {
    id: 'programa',
    clase: 'texto',
    rotulo: 'El programa',
    ayuda: 'Escribe `num(doble)` donde pone `doble`, y vuelve a comprobarlo.',
    renglones: 6,
    leer: ({ fuente }) => fuente,
    poner: (con, fuente) => {
      const { vista, guion } = mesaDelComprobador.motor.iniciar({ fuente });
      const [error] = vista.errores;
      if (error !== undefined) return { error: `Línea ${error.tramo.inicio.linea}. ${error.mensaje}` };
      return guion.some(({ tipo }) => tipo === 'juicio')
        ? { ...con, fuente }
        : { error: 'Escribe algo que comprobar.' };
    },
  },
];

export default registrarVista(mesaDelComprobador, {
  Vista,
  ajustes: AJUSTES,
  ajustables: ['entero-mas-real'],
  acciones: ({ vista }): readonly AccionDeGuion[] => (vista.esperan.length > 0 ? ['salir'] : []),
  guardadaEn: (id, { vista, guion }) =>
    vista.conocidos.slice(0, cuantosTraeL(guion)).some(({ simbolo }) => id === `conocido-${simbolo}`)
      ? 'conocidos'
      : null,
});
