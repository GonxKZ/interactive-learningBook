/**
 * Las páginas de la memoria, en fila: la de la izquierda es la primera que se va. Cada política las ordena a su manera, y
 * al pedir una se ve cuáles corren sitio. Los puntos son las veces que se ha usado. Debajo está el archivo entero, con un
 * punto en cada página por cada vez que se ha leído, y al final, una barra por petición, alta si hubo que ir al disco.
 */
import { mesaDelReemplazo } from '#dominio/instrumentos/ins-reemplazo-de-paginas/instrumento.ts';
import { leerPeticiones, PAGINAS } from '#dominio/instrumentos/ins-reemplazo-de-paginas/peticiones.ts';
import type { Peticion } from '#dominio/instrumentos/ins-reemplazo-de-paginas/peticiones.ts';
import {
  idDePagina,
  idEnElDisco,
  NOMBRE,
  QUIEN,
} from '#dominio/instrumentos/ins-reemplazo-de-paginas/piezas.ts';
import {
  aguanta,
  dondeEsta,
  laCola,
  lecturasDe,
  lecturasDeLa,
  POLITICAS,
} from '#dominio/instrumentos/ins-reemplazo-de-paginas/reserva.ts';
import type { Pagina, Politica } from '#dominio/instrumentos/ins-reemplazo-de-paginas/reserva.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelReemplazo>;
type Con = Pick<Props, 'estado' | 'pieza'>;

const enSitio = (sitio: number): Medidas => ({ '--sitio': sitio });
const cuenta = (cuantas: number): readonly number[] => Array.from({ length: cuantas }, (_, i) => i);

/* — Lo que se pide —————————————————————————————————————————————————————————————————— */

function LaPeticion({ estado: { atendidas }, pieza }: Con) {
  const ultima = atendidas.at(-1);
  return (
    <p className="marcos__peticion" {...pieza('peticion')}>
      <b data-valor>
        {ultima === undefined
          ? 'Todavía ninguna'
          : `${atendidas.length}.ª: la ${ultima.pagina}, ${ultima.leida ? 'del disco' : 'que ya estaba'}`}
      </b>
      <span>{ultima !== undefined && QUIEN[ultima.de]}</span>
    </p>
  );
}

/* — Los marcos —————————————————————————————————————————————————————————————————————— */

/** Uno por vez. Más de cinco no caben, y con esos ya se ve que son muchas. */
const Puntos = ({ veces }: { readonly veces: number }) => (
  <span className="marcos__puntos" aria-hidden>
    {cuenta(Math.min(5, veces)).map((i) => (
      <i key={i} />
    ))}
  </span>
);

const Hoja = ({
  pagina,
  sitio,
  aguanta: seQueda,
  manecilla,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly pagina: Pagina;
  readonly sitio: number;
  readonly aguanta: boolean;
  readonly manecilla: boolean;
}) => (
  <span
    className="marcos__hoja"
    data-de={pagina.de}
    data-aguanta={seQueda ? '' : undefined}
    data-manecilla={manecilla ? '' : undefined}
    style={enSitio(sitio)}
    {...pieza(idDePagina(pagina.pagina))}
  >
    <b>{pagina.pagina}</b>
    <Puntos veces={pagina.veces} />
  </span>
);

/** Por ahí se van. */
const Salida = () => (
  <svg viewBox="0 0 14 8" aria-hidden="true" focusable="false">
    <path d="M13 4H1.5M4.75.75 1.5 4l3.25 3.25" />
  </svg>
);

/** Lo que hay a cada lado de la fila. Menos en LRU, que solo tiene una, entre las dos partes hay una raya. */
const LADOS: Readonly<Record<Politica, readonly [string, string]>> = {
  lru: ['usada hace más', 'recién usada'],
  clock: ['sin marca', 'con marca'],
  lru2: ['usadas una vez', 'dos o más'],
  'lru2-recuerda': ['usadas una vez', 'dos o más'],
  'dos-listas': ['de paso', 'se quedan'],
};

function Marcos({ estado, pieza }: Con) {
  const { politica, marcos, suyos, dentro, delInforme, manecilla } = estado;
  const cola = laCola(estado);
  const libres = marcos - dentro.length;
  const primeras = libres + cola.filter((pagina) => !aguanta(estado, pagina)).length;
  const [antes, despues] = LADOS[politica];
  const medidas: Medidas = { '--marcos': marcos, '--suyos': suyos };
  // Siempre en el mismo orden, para que cada hoja sea la misma y se la vea correr.
  const porNumero = cola
    .map((pagina, i) => ({ pagina, sitio: libres + i }))
    .toSorted((una, otra) => una.pagina.pagina - otra.pagina.pagina);
  return (
    <div className="marcos__todos" style={medidas}>
      <p className="marcos__politica">
        <strong>{NOMBRE[politica]}</strong>
        <span>{suyos > 0 && 'del informe'}</span>
      </p>
      <div className="marcos__fila" {...pieza('marcos')}>
        {cuenta(marcos).map((sitio) => (
          <i key={sitio} className="marcos__hueco" style={enSitio(sitio)} aria-hidden />
        ))}
        {porNumero.map(({ pagina, sitio }) => (
          <Hoja
            key={pagina.pagina}
            pagina={pagina}
            sitio={sitio}
            aguanta={aguanta(estado, pagina)}
            manecilla={politica === 'clock' && pagina.marco === manecilla}
            pieza={pieza}
          />
        ))}
        {politica !== 'lru' && primeras > 0 && primeras < marcos && (
          <i className="marcos__raya" style={enSitio(primeras)} aria-hidden />
        )}
      </div>
      {suyos > 0 && (
        <div className="marcos__suyos" {...pieza('suyos')}>
          {cuenta(suyos).map((sitio) => (
            <span key={sitio}>{delInforme[sitio] ?? ''}</span>
          ))}
        </div>
      )}
      <p>
        <span>
          <Salida /> {antes}
        </span>{' '}
        <span>{despues}</span>
      </p>
    </div>
  );
}

/* — El archivo —————————————————————————————————————————————————————————————————————— */

/** Todas están siempre en el disco. Se señalan las que además están en la memoria, y las que se recuerdan. */
function Disco({ estado, pieza }: Con) {
  const ultima = estado.atendidas.at(-1);
  return (
    <div className="marcos__disco" {...pieza('disco')}>
      <p>el archivo, y un punto por lectura</p>
      {cuenta(PAGINAS).map((i) => {
        const pagina = i + 1;
        return (
          <span
            key={pagina}
            data-donde={dondeEsta(estado, pagina)}
            data-leida={ultima?.leida === true && ultima.pagina === pagina ? '' : undefined}
            {...pieza(idEnElDisco(pagina))}
          >
            {pagina}
            <Puntos veces={lecturasDeLa(estado, pagina)} />
          </span>
        );
      })}
    </div>
  );
}

/** Se pide la última del disco que se haya tocado. Si no se ha tocado ninguna, la primera. */
function Mando({ pieza, actuar }: Pick<Props, 'pieza' | 'actuar'>) {
  const tocada = cuenta(PAGINAS).find((i) => pieza(idEnElDisco(i + 1))['data-elegida'] === '') ?? 0;
  return (
    <button
      type="button"
      className="marcos__mando"
      disabled={actuar === null}
      onClick={() => actuar?.({ tipo: 'pide', pagina: tocada + 1 })}
    >
      Pedir la {tocada + 1}
    </button>
  );
}

/* — Las cuentas ————————————————————————————————————————————————————————————————————— */

function Cuentas({ estado, pieza }: Con) {
  const { atendidas, pendientes } = estado;
  const hayInforme = [...atendidas, ...pendientes].some(({ de }) => de === 'informe');
  const suyas = (de: Peticion['de']): string => {
    const { leidas, pedidas } = lecturasDe(estado, de);
    return `${leidas} de ${pedidas}`;
  };
  const medidas: Medidas = { '--peticiones': atendidas.length + pendientes.length };
  return (
    <div className="marcos__cuentas" {...pieza('cuentas')}>
      <div style={medidas} aria-hidden>
        {atendidas.map(({ de, leida }, i) => (
          <i key={i} data-de={de} data-leida={leida ? '' : undefined} />
        ))}
        {pendientes.map((_, i) => (
          <i key={atendidas.length + i} data-falta="" />
        ))}
      </div>
      <p>
        <span>
          del disco, listas <b>{suyas('listas')}</b>
        </span>
        {hayInforme && (
          <span>
            informe <b>{suyas('informe')}</b>
          </span>
        )}
      </p>
    </div>
  );
}

const Vista = ({ estado, escena, medio, paso, pieza, actuar }: Props) => (
  <Dibujo paso={paso}>
    <div className="marcos">
      <LaPeticion estado={estado} pieza={pieza} />
      <Marcos estado={estado} pieza={pieza} />
      <Disco estado={estado} pieza={pieza} />
      {escena === 'libre' && medio === 'pantalla' && <Mando pieza={pieza} actuar={actuar} />}
      <Cuentas estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const esPolitica = (valor: string): valor is Politica => POLITICAS.some((una) => una === valor);
const APARTE = 2;

export default registrarVista(mesaDelReemplazo, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'texto',
      id: 'peticiones',
      rotulo: 'Las páginas que se piden',
      ayuda: 'Van separadas por espacios. `11-20` es un informe que lee esas seguidas.',
      renglones: 2,
      leer: ({ texto }) => texto,
      poner: (configuracion, texto) => {
        const peticiones = leerPeticiones(texto);
        return 'error' in peticiones ? peticiones : { ...configuracion, texto, peticiones };
      },
    },
    {
      clase: 'elegir',
      id: 'politica',
      rotulo: 'A cuál se echa',
      opciones: POLITICAS.map((valor) => ({ valor, rotulo: NOMBRE[valor] })),
      leer: ({ politica }) => politica,
      poner: (configuracion, valor) =>
        esPolitica(valor) ? { ...configuracion, politica: valor } : configuracion,
    },
    {
      clase: 'numero',
      id: 'marcos',
      rotulo: 'Marcos',
      minimo: 3,
      maximo: 8,
      leer: ({ marcos }) => marcos,
      poner: (configuracion, marcos) => ({ ...configuracion, marcos }),
    },
    {
      clase: 'activar',
      id: 'aparte',
      rotulo: 'Y dos más, solo para el informe',
      leer: ({ suyos }) => suyos > 0,
      poner: (configuracion, aparte) => ({ ...configuracion, suyos: aparte ? APARTE : 0 }),
    },
  ],
});
