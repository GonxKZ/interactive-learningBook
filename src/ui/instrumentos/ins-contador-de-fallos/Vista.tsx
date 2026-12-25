/**
 * En el centro, los marcos de la RAM. A cada lado, la tabla de un proceso, y de cada entrada sale un hilo al marco que
 * tiene apuntado: cuántos usan un marco es cuántos hilos llegan a él. Debajo de cada tabla, la cuenta de sus fallos y
 * de sus copias, hecha con palotes.
 */
import { useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { mesaDeFallos } from '#dominio/instrumentos/ins-contador-de-fallos/instrumento.ts';
import type { Accion, Configuracion, Quien } from '#dominio/instrumentos/ins-contador-de-fallos/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import {
  altoDe,
  alturaDeMarco,
  alturaDePagina,
  curva,
  deQuienEs,
  idDeMarco,
  idDePagina,
  loDeAhora,
  marcosOcupados,
  palotes,
  viajesDe,
} from './dibujo.ts';
import type { Ahora } from './dibujo.ts';

type Props = PropsDeVista<typeof mesaDeFallos>;
type Con = Pick<Props, 'estado' | 'pieza'> & { readonly ahora: Ahora };
type DeUno = Con & { readonly quien: Quien };
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
const con = (medidas: Medidas): Medidas => medidas;
/** Con «lee» o «escribe» en la mano, tocar una página la lee o la escribe. */
type AlTocar = ((quien: Quien, pagina: number, evento: MouseEvent) => void) | undefined;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

// — Las tablas ————————————————————————————————————————————————————————————————

/** Se puede escribir, o hay que pasar antes por el núcleo. */
const Lapiz = ({ puede }: { readonly puede: boolean }) => (
  <svg className="dos-tablas__lapiz" viewBox="0 0 16 16" data-puede={si(puede)} aria-hidden="true">
    <path d="M3 13l.7-3L11 2.7l2.3 2.3L6 12.3z" />
    {!puede && <path className="dos-tablas__tachon" d="M2 3l12 11" />}
  </svg>
);

/** Una cuenta de las que se llevan a mano. El último palote se marca si es de ahora mismo. */
function Palotes({ cuantos, nuevo = false }: { readonly cuantos: number; readonly nuevo?: boolean }) {
  const grupos = palotes(cuantos);
  return (
    <span
      className="dos-tablas__palotes"
      style={con({ '--por-renglon': Math.max(1, Math.ceil(grupos.length / 2)) })}
      aria-hidden="true"
    >
      {grupos.map((cuantosHay, grupo) => (
        <svg key={grupo} viewBox="0 0 24 16">
          {Array.from({ length: cuantosHay }, (_, palote) => (
            <path
              key={palote}
              data-nuevo={si(nuevo && grupo === grupos.length - 1 && palote === cuantosHay - 1)}
              d={palote === 4 ? 'M1 13 23 3' : `M${4 + palote * 5} 2.5l-.6 11`}
            />
          ))}
        </svg>
      ))}
    </span>
  );
}

const CUENTAS = ['fallos', 'copias'] as const;

function Tabla({ estado, pieza, ahora, quien, alTocar }: DeUno & { readonly alTocar: AlTocar }) {
  const proceso = estado[quien];
  if (proceso === null) {
    return (
      <div className="dos-tablas__proceso" data-quien={quien} data-aun-no="">
        <p>
          <b>{quien}</b>
          <span>aún no hay</span>
        </p>
      </div>
    );
  }
  const { entradas, vivo } = proceso;
  const esDeEste = ahora.pagina?.startsWith(`${quien}/`) === true;
  return (
    <div className="dos-tablas__proceso" data-quien={quien} data-acabado={si(!vivo)} {...pieza(quien)}>
      <p>
        <b>{quien}</b>
        {vivo ? (
          <span className="dos-tablas__columnas">
            <i>página</i>
            <i>marco</i>
          </span>
        ) : (
          <span>ha acabado</span>
        )}
      </p>
      <div className="dos-tablas__tabla">
        {entradas.map((entrada, pagina) => {
          const id = idDePagina(quien, pagina);
          const ahoraEsta = ahora.pagina === id;
          return (
            <span
              key={pagina}
              className="dos-tablas__entrada"
              data-ahora={ahoraEsta ? (ahora.conFallo ? 'fallo' : 'bien') : undefined}
              data-vacia={si(entrada === null)}
              onClick={
                alTocar === undefined
                  ? undefined
                  : (evento) => {
                      alTocar(quien, pagina, evento);
                    }
              }
              {...pieza(id)}
            >
              <i>{pagina}</i>
              <b data-valor>{entrada === null ? '–' : entrada.marco}</b>
              {entrada !== null && <Lapiz puede={entrada.escribe} />}
            </span>
          );
        })}
      </div>
      <div className="dos-tablas__cuentas">
        {CUENTAS.map((cual) => (
          <span key={cual} className="dos-tablas__cuenta" {...pieza(`${quien}/${cual}`)}>
            <b data-valor>{proceso[cual]}</b>
            <span>{proceso[cual] === 1 ? cual.replace(/s$/u, '') : cual}</span>
            <Palotes
              cuantos={proceso[cual]}
              nuevo={esDeEste && (cual === 'fallos' ? ahora.conFallo : ahora.copia !== null)}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

// — Los hilos —————————————————————————————————————————————————————————————————

const ANCHO = 100;

function Hilos({
  estado,
  relacion,
  ahora,
  quien,
}: Pick<Props, 'estado' | 'relacion'> & Omit<DeUno, 'pieza'>) {
  const cuantos = estado.marcos.length;
  const { copia } = ahora;
  return (
    <svg
      className="dos-tablas__hilos"
      data-quien={quien}
      viewBox={`0 0 ${ANCHO} ${altoDe(cuantos)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {copia?.quien === quien && (
        <path
          className="dos-tablas__copia"
          d={`M${ANCHO} ${alturaDeMarco(copia.de, cuantos) + 0.2}C${ANCHO / 3} ${alturaDeMarco(copia.de, cuantos) + 0.2} ${ANCHO / 3} ${alturaDeMarco(copia.a, cuantos) - 0.2} ${ANCHO} ${alturaDeMarco(copia.a, cuantos) - 0.2}`}
        />
      )}
      {estado[quien]?.entradas.map(
        (entrada, pagina) =>
          entrada !== null && (
            <path
              key={pagina}
              className="dos-tablas__hilo"
              data-ahora={si(ahora.pagina === idDePagina(quien, pagina))}
              data-escribe={si(entrada.escribe)}
              d={curva(alturaDePagina(pagina), alturaDeMarco(entrada.marco, cuantos), ANCHO)}
              {...relacion(idDePagina(quien, pagina), idDeMarco(entrada.marco))}
            />
          ),
      )}
    </svg>
  );
}

// — La RAM ————————————————————————————————————————————————————————————————————

function Ram({ estado, pieza, ahora: { copia } }: Con) {
  const { marcos } = estado;
  const ocupados = marcosOcupados(estado);
  return (
    <div className="dos-tablas__ram" {...pieza('ram')}>
      <p>
        <b data-valor>{`${ocupados} de ${marcos.length - 1}`}</b>
        <span>marcos usados</span>
      </p>
      <div className="dos-tablas__marcos">
        {marcos.map(({ usos, valor }, marco) => (
          <span
            key={marco}
            className="dos-tablas__marco"
            data-de={usos === 0 && marco > 0 ? 'nadie' : (deQuienEs(valor) ?? 'ceros')}
            data-copia-de={copia?.a === marco ? copia.quien : undefined}
            style={con({ '--altura': alturaDeMarco(marco, marcos.length) - 0.5 })}
            {...pieza(idDeMarco(marco))}
          >
            <i>{marco}</i>
            {(marco === 0 || usos > 0) && <b data-valor>{marco === 0 ? 'ceros' : valor}</b>}
            <Palotes cuantos={usos} />
          </span>
        ))}
      </div>
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————

const MANOS = { leer: 'la lee', escribir: 'escribe en ella' } as const;
type Mano = keyof typeof MANOS;
const esMano = (valor: string): valor is Mano => valor in MANOS;

function Mandos({
  mano,
  cerrados,
  alCoger,
}: {
  readonly mano: Mano | null;
  readonly cerrados: boolean;
  readonly alCoger: (mano: Mano | null) => void;
}) {
  return (
    <div className="dos-tablas__mandos" role="group" aria-label="Al tocar una página">
      <span>al tocar una página, su proceso</span>
      {Object.entries(MANOS).map(([valor, rotulo]) => (
        <button
          key={valor}
          type="button"
          disabled={cerrados}
          aria-pressed={mano === valor}
          onClick={() => {
            alCoger(esMano(valor) && valor !== mano ? valor : null);
          }}
        >
          {rotulo}
        </button>
      ))}
    </div>
  );
}

function Vista({ estado, sucesos, escena, medio, pieza, relacion, actuar }: Props) {
  const [mano, coger] = useState<Mano | null>(null);
  const ahora = loDeAhora(sucesos);
  const conMandos = escena === 'libre' && medio === 'pantalla';
  const alTocar: AlTocar =
    !conMandos || actuar === null || mano === null
      ? undefined
      : (proceso, pagina, evento) => {
          // Aquí tocar la página es usarla, y no preguntar por ella.
          evento.preventDefault();
          actuar({ tipo: mano, proceso, pagina });
        };
  const comun = { estado, pieza, ahora };
  return (
    <div className="dos-tablas__hoja banco__desliza">
      <div
        className="dos-tablas"
        data-con-mandos={si(conMandos)}
        style={con({ '--renglones': altoDe(estado.marcos.length) })}
      >
        <Tabla {...comun} quien="padre" alTocar={alTocar} />
        <Hilos estado={estado} relacion={relacion} ahora={ahora} quien="padre" />
        <Ram {...comun} />
        <Hilos estado={estado} relacion={relacion} ahora={ahora} quien="hijo" />
        <Tabla {...comun} quien="hijo" alTocar={alTocar} />
        {conMandos && <Mandos mano={mano} cerrados={actuar === null} alCoger={coger} />}
      </div>
    </div>
  );
}

const AL_DIVIDIRSE = {
  compartir: 'promete la copia',
  'copiar-todo': 'copia todo',
} as const satisfies Readonly<Record<Configuracion['alDividirse'], string>>;
const esManera = (valor: string): valor is Configuracion['alDividirse'] => valor in AL_DIVIDIRSE;

export default registrarVista(mesaDeFallos, {
  Vista,
  viajes: viajesDe,
  acciones: ({ hijo }): readonly Accion[] => [{ tipo: hijo?.vivo === true ? 'acabar' : 'fork' }],
  ajustes: [
    {
      clase: 'elegir',
      id: 'al-dividirse',
      rotulo: 'Al hacer fork, el núcleo',
      opciones: Object.entries(AL_DIVIDIRSE).map(([valor, rotulo]) => ({ valor, rotulo })),
      leer: ({ alDividirse }) => alDividirse,
      poner: (configuracion, valor): Configuracion =>
        esManera(valor) ? { ...configuracion, alDividirse: valor } : configuracion,
    },
  ],
});
