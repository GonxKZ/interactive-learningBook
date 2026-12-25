/**
 * Un móvil. Cada grupo cuelga de la barra por su jefe, y cada elemento, de otro. Todos tienen su columna, así que juntar
 * dos grupos es descolgar a un jefe y engancharlo debajo del otro: lo suyo baja un piso sin moverse de lado. En la misma
 * columna, al pie, está la casilla del array que lo dice.
 */
import { alturaDe } from '#dominio/instrumentos/ins-union-find/conjuntos.ts';
import { mesaDelBosque } from '#dominio/instrumentos/ins-union-find/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-union-find/motor.ts';
import { enCifra } from '#dominio/instrumentos/ins-union-find/palabras.ts';
import { idDe } from '#dominio/instrumentos/ins-union-find/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { useUltimosTocados } from '../comun/tocado.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { enZigzag, hilo, loRecorrido, pisosDe, saltosDe, sitioDe } from './geometria.ts';
import type { Recorrido } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelBosque>;

const LIBRE = 'libre';
const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

// — La barra ————————————————————————————————————————————————————————————————————————————————————

/** De aquí cuelgan los jefes. Con el rango puesto, encima de cada uno va el suyo. */
function Barra({ estado: { padre, rango, porRango }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="movil__barra" {...(porRango ? pieza('rango') : {})}>
      {porRango && <small>rango</small>}
      {padre.map((de, quien) => {
        if (de !== quien) return null;
        const medidas: Medidas = { '--c': quien };
        return (
          <span key={quien} style={medidas}>
            {porRango ? rango[quien] : ''}
          </span>
        );
      })}
    </div>
  );
}

// — El bosque ———————————————————————————————————————————————————————————————————————————————————

/** Una cinta de medir que baja desde los jefes hasta el que cuelga más abajo. */
function Cinta({ altura, pieza }: Pick<Props, 'pieza'> & { readonly altura: number }) {
  const medidas: Medidas = { '--altura': altura };
  return (
    <div className="movil__cinta" style={medidas} {...pieza('altura')}>
      <span>
        <small>altura</small>
        <b data-valor>{altura}</b>
      </span>
    </div>
  );
}

function Hilos({
  padre,
  pisos,
  recorrido: { pisados, recolgados, antiguos },
  relacion,
}: Pick<Props, 'relacion'> & {
  readonly padre: Estado['padre'];
  readonly pisos: number;
  readonly recorrido: Recorrido;
}) {
  return (
    <svg
      className="movil__hilos"
      viewBox={`0 0 ${padre.length} ${pisos}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {antiguos.map((traza) => (
        <path key={traza} className="movil__antes" d={traza} />
      ))}
      {padre.map((de, quien) => {
        const suyo = sitioDe(padre, quien);
        if (de === quien) return <path key={quien} className="movil__gancho" d={`M${suyo.x} 0V${suyo.y}`} />;
        return (
          <path
            key={quien}
            data-pisado={si(pisados.has(quien))}
            data-nuevo={si(recolgados.has(quien))}
            d={hilo(suyo, sitioDe(padre, de))}
            {...relacion(idDe(quien), idDe(de))}
          />
        );
      })}
    </svg>
  );
}

// — El array ————————————————————————————————————————————————————————————————————————————————————

const ElArray = ({
  padre,
  recolgados,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly padre: Estado['padre'];
  readonly recolgados: ReadonlySet<number>;
}) => (
  <div className="movil__padre" {...pieza('padre')}>
    <small>padre</small>
    {padre.map((de, quien) => {
      const medidas: Medidas = { '--c': quien };
      return (
        <span
          key={quien}
          data-propio={si(de === quien)}
          data-cambia={si(recolgados.has(quien))}
          data-mirada={pieza(idDe(quien))['data-elegida']}
          style={medidas}
        >
          <i>{quien}</i>
          <b>{de}</b>
        </span>
      );
    })}
  </div>
);

// — Los mandos ——————————————————————————————————————————————————————————————————————————————————

function Mandos({
  uno,
  otro,
  actuar,
}: Pick<Props, 'actuar'> & { readonly uno: number; readonly otro: number }) {
  return (
    <>
      <button
        type="button"
        disabled={actuar === null}
        onClick={() => {
          actuar?.({ tipo: 'unir', uno, otro });
        }}
      >
        Une {uno} y {otro}
      </button>
      <button
        type="button"
        disabled={actuar === null}
        onClick={() => {
          actuar?.({ tipo: 'buscar', quien: otro });
        }}
      >
        Busca {otro}
      </button>
    </>
  );
}

// — Todo junto ——————————————————————————————————————————————————————————————————————————————————

/** Para que lo primero que se ofrezca, sin haber tocado nada, sea unir el 0 con el 1. */
const elSegundoDelante = (padre: Estado['padre']) =>
  padre
    .map((_, quien) => ({ nombre: String(quien), piezas: [idDe(quien)] }))
    .toSorted((una, otra) => Number(una.nombre !== '1') - Number(otra.nombre !== '1'));

function Vista({ estado, anterior, sucesos, escena, paso, medio, pieza, relacion, actuar }: Props) {
  const { padre, enlaces, busquedas } = estado;
  const conMandos = escena === LIBRE && medio === 'pantalla';
  const [otro, uno] = useUltimosTocados(elSegundoDelante(padre), pieza, 2).map(Number);
  const recorrido = loRecorrido(estado, anterior, sucesos);
  const pisos = pisosDe(padre);
  const medidas: Medidas = { '--columnas': padre.length, '--pisos': pisos };
  return (
    <Dibujo paso={paso} mira="[data-pisado]">
      <div className="movil" data-zigzag={si(enZigzag(padre.length))} style={medidas}>
        <Barra estado={estado} pieza={pieza} />
        <div className="movil__bosque">
          <Cinta altura={alturaDe(padre)} pieza={pieza} />
          <div className="movil__cuelgan">
            <Hilos padre={padre} pisos={pisos} recorrido={recorrido} relacion={relacion} />
            {padre.map((de, quien) => {
              const { x, y } = sitioDe(padre, quien);
              const suSitio: Medidas = { '--x': x, '--y': y };
              return (
                <span
                  key={quien}
                  className="movil__elemento"
                  data-de={de}
                  data-jefe={si(de === quien)}
                  data-pisado={si(recorrido.pisados.has(quien))}
                  data-elegible={si(conMandos && (quien === uno || quien === otro))}
                  style={suSitio}
                  {...pieza(idDe(quien))}
                >
                  <b>{quien}</b>
                </span>
              );
            })}
          </div>
        </div>
        <ElArray padre={padre} recolgados={recorrido.recolgados} pieza={pieza} />
        <div className="movil__pie">
          <span {...pieza('enlaces')}>
            <b data-valor>{enCifra(enlaces, 'enlace')}</b> en {enCifra(busquedas, 'búsqueda')}
          </span>
          {conMandos && uno !== undefined && otro !== undefined && (
            <Mandos uno={uno} otro={otro} actuar={actuar} />
          )}
        </div>
      </div>
    </Dibujo>
  );
}

// — Lo que viaja ————————————————————————————————————————————————————————————————————————————————

/** Cada búsqueda sube de uno en uno preguntando por el jefe, y lo que cambia al final es una casilla del array. */
function viajes({ sucesos }: { readonly sucesos: Props['sucesos'] }): readonly Viaje[] {
  const parte = 1 / Math.max(1, sucesos.length);
  return sucesos.flatMap((suceso, cual): readonly Viaje[] => {
    const empieza = cual * parte;
    switch (suceso.tipo) {
      case 'sube': {
        const saltos = saltosDe(suceso.camino);
        return saltos.map(([desde, hacia], lugar) => ({
          ...{ desde: idDe(desde), hacia: idDe(hacia), que: '¿jefe?' },
          tramo: [
            empieza + (parte * lugar) / saltos.length,
            empieza + (parte * (lugar + 1)) / saltos.length,
          ] as const,
        }));
      }
      case 'cuelga':
        return [{ desde: idDe(suceso.de), hacia: 'padre', que: String(suceso.de), tramo: [empieza, 1] }];
      case 'ya-juntos':
      case 'no-existe':
        return [];
    }
  });
}

export default registrarVista(mesaDelBosque, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'activar',
      id: 'por-rango',
      rotulo: 'Mirar el rango al unir',
      ayuda: 'Cuelga el jefe que tiene menos rango.',
      leer: ({ porRango }) => porRango,
      poner: (configuracion, porRango) => ({ ...configuracion, porRango }),
    },
    {
      clase: 'activar',
      id: 'aplanando',
      rotulo: 'Aplanar al buscar',
      ayuda: 'Los que están en el camino se quedan colgando del jefe.',
      leer: ({ aplanando }) => aplanando,
      poner: (configuracion, aplanando) => ({ ...configuracion, aplanando }),
    },
  ],
});
