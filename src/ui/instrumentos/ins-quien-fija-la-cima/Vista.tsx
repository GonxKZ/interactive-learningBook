/**
 * El montón es una torre a escala, y su final, una tapa que solo puede bajar hasta el último trozo que no está libre. Lo
 * que la sujeta puede ser una raya de 768 bytes. De pie sobre ese trozo hay una vara, que es el umbral de recorte: si la
 * tapa queda por encima de su punta, baja.
 */
import { mesaDeLaCima } from '#dominio/instrumentos/ins-quien-fija-la-cima/instrumento.ts';
import { cimaEn } from '#dominio/instrumentos/ins-quien-fija-la-cima/motor.ts';
import type { Trozo } from '#dominio/instrumentos/ins-quien-fija-la-cima/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { useUltimoTocado } from '../comun/tocado.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { aEscala, banderinesDe, FINO, paginasEnMemoria, PAGINA } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeLaCima>;

/** El umbral de `mmap` con el que empieza todo programa. */
const UMBRAL = 128 * 1024;

/** Dónde empieza algo y cuánto mide, como partes de la altura del dibujo. */
const alto = (en: number, mide: number): Medidas => ({
  '--en': aEscala(en),
  '--mide': aEscala(en + mide) - aEscala(en),
});

const idDe = ({ en }: Trozo): string => `trozo-${en}`;

/** De quién es un trozo y cuánto mide, en dos renglones. */
const Rotulo = ({ trozo: { uso, mide } }: { readonly trozo: Trozo }) => (
  <span className="cima__rotulo">
    {uso.tipo === 'vivo' ? (
      <strong>{uso.nombre}</strong>
    ) : (
      <span>{{ hueco: 'hueco', tablas: 'las tablas', guardado: 'guardado' }[uso.tipo]}</span>
    )}
    <b data-valor>{numeroEscrito(mide)}</b>
  </span>
);

function Torre({ estado, anterior, pieza, relacion }: Props) {
  const { trozos, fin } = estado;
  const cima = cimaEn(estado);
  const ultimo = trozos.at(-1);
  const seHaMovido = anterior !== null && anterior.fin !== fin;
  return (
    <div className="cima__torre" {...pieza('monton')}>
      {trozos.map((trozo) =>
        trozo.mide < FINO ? (
          <i key={trozo.en} className="cima__raya" style={alto(trozo.en, trozo.mide)} />
        ) : (
          <div
            key={trozo.en}
            className="cima__trozo"
            data-uso={trozo.uso.tipo}
            style={alto(trozo.en, trozo.mide)}
            {...pieza(idDe(trozo))}
          >
            <Rotulo trozo={trozo} />
          </div>
        ),
      )}
      {seHaMovido && <i className="cima__antes" style={alto(anterior.fin, 0)} />}
      <div className="cima__cima" style={alto(cima, fin - cima)} {...pieza('cima')}>
        <span className="cima__tapa">
          <span>cima</span>
          <b data-valor>{numeroEscrito(fin - cima)}</b>
        </span>
        {ultimo !== undefined && <i className="cima__sujeta" {...relacion(idDe(ultimo), 'cima')} />}
      </div>
    </div>
  );
}

function Banderines({ estado, pieza, relacion }: Props) {
  const banderines = banderinesDe(estado.trozos);
  const tablas = banderines.find(({ trozo }) => trozo.uso.tipo === 'tablas');
  return (
    <>
      {banderines.map(({ trozo, encimaDe }) => {
        const suSitio: Medidas = { ...alto(trozo.en, trozo.mide), '--puesto': encimaDe };
        return (
          <div
            key={trozo.en}
            className="cima__banderin"
            data-uso={trozo.uso.tipo}
            style={suSitio}
            {...pieza(idDe(trozo))}
          >
            <i />
            <Rotulo trozo={trozo} />
          </div>
        );
      })}
      {tablas !== undefined &&
        banderines
          .filter(({ trozo }) => trozo.uso.tipo === 'guardado')
          .map((guardado) => {
            const [abajo, arriba] =
              guardado.trozo.en < tablas.trozo.en ? [guardado, tablas] : [tablas, guardado];
            const suSitio: Medidas = {
              ...alto(abajo.trozo.en, arriba.trozo.en - abajo.trozo.en),
              '--puesto': abajo.encimaDe,
              '--puestos': arriba.encimaDe - abajo.encimaDe,
            };
            return (
              <i
                key={guardado.trozo.en}
                className="cima__apunta"
                data-hacia-abajo={abajo === guardado ? '' : undefined}
                style={suSitio}
                {...relacion(idDe(tablas.trozo), idDe(guardado.trozo))}
              />
            );
          })}
    </>
  );
}

/** Los dos umbrales, cada uno una vara de su medida: la de recorte, de pie sobre lo último ocupado, y la de `mmap`. */
function Varas({ estado, pieza, relacion }: Props) {
  const { umbralDeMmap, umbralDeRecorte } = estado;
  return (
    <div className="cima__umbrales" {...pieza('umbrales')}>
      <div
        className="cima__vara"
        data-cual="recorte"
        style={alto(cimaEn(estado), umbralDeRecorte)}
        {...pieza('umbrales/recorte')}
      >
        <i {...relacion('umbrales/recorte', 'cima')} />
        <span className="cima__rotulo">
          <span>recorta desde</span>
          <b data-valor>{numeroEscrito(umbralDeRecorte)}</b>
        </span>
      </div>
      <div className="cima__vara" data-cual="mmap" style={alto(0, umbralDeMmap)} {...pieza('umbrales/mmap')}>
        <i {...relacion('umbrales/mmap', 'monton')} />
        <span className="cima__rotulo">
          <span>mmap</span>
          <b data-valor>{numeroEscrito(umbralDeMmap)}</b>
        </span>
      </div>
    </div>
  );
}

function Campo(props: Props) {
  const { estado, pieza } = props;
  const { enCurso, aparte, presentes, fin } = estado;
  return (
    <div className="cima__campo">
      <div className="cima__paginas" style={alto(0, fin)}>
        {presentes.map(({ desde, hasta }) => (
          <i
            key={desde}
            style={{ ...alto(desde * PAGINA, (hasta - desde) * PAGINA), ...{ '--fin': aEscala(fin) } }}
          />
        ))}
      </div>
      <Torre {...props} />
      <Banderines {...props} />
      <Varas {...props} />
      {enCurso?.fase === 'ampliar' && (
        <span className="cima__pedido" style={alto(0, enCurso.mide)}>
          <strong>{enCurso.nombre}</strong>
        </span>
      )}
      {aparte.map(({ nombre, mide }) => (
        <div key={nombre} className="cima__aparte" style={alto(0, mide)} {...pieza(`aparte-${nombre}`)}>
          <span className="cima__rotulo">
            <strong>{nombre}</strong>
            <b data-valor>{numeroEscrito(mide)}</b>
          </span>
        </div>
      ))}
    </div>
  );
}

const QUE_FALTA = {
  ampliar: 'Hay que pedir más al sistema',
  guardar: 'Falta apuntarlo en las tablas',
  comparar: '¿Llega la cima a la vara?',
  recortar: 'Falta bajar la tapa',
} as const;

function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { trozos, aparte, fin, llamadas } = estado;
  const pedidos = [
    ...trozos.flatMap(({ uso }) => (uso.tipo === 'vivo' ? [uso.pidio] : [])),
    ...aparte.map(({ pidio }) => pidio),
  ];
  const cuentas = [
    ['presente', 'ocupa', `${numeroEscrito(paginasEnMemoria(estado) * 4)} KiB`],
    ['pedida', 'en uso', numeroEscrito(pedidos.reduce((total, bytes) => total + bytes, 0))],
    ['monton', 'el montón', numeroEscrito(fin)],
    ['llamadas', 'llamadas', numeroEscrito(llamadas)],
  ] as const;
  return (
    <div className="cima__cuentas" {...pieza('memoria')}>
      {cuentas.map(([cual, nombre, valor]) => (
        <span key={cual} data-cual={cual} {...pieza(`memoria/${cual}`)}>
          <small>{nombre}</small>
          <b data-valor>{valor}</b>
        </span>
      ))}
    </div>
  );
}

/** Lo que falta para acabar la llamada y, si no falta nada, con qué liberar el bloque que se quiera. */
function AMedias({ estado: { enCurso, trozos, aparte }, medio, actuar, pieza }: Props) {
  const vivos = [
    ...trozos.flatMap((trozo) =>
      trozo.uso.tipo === 'vivo' ? [{ nombre: trozo.uso.nombre, piezas: [idDe(trozo)] }] : [],
    ),
    ...aparte.map(({ nombre }) => ({ nombre, piezas: [`aparte-${nombre}`] })),
  ];
  const nombre = useUltimoTocado(vivos, pieza);
  const manda = enCurso === null ? actuar : null;
  return (
    <div className="cima__a-medias">
      {enCurso !== null && (
        <span {...pieza('a-medias')}>
          <b data-valor>{QUE_FALTA[enCurso.fase]}</b>
        </span>
      )}
      {medio === 'pantalla' && (
        <button
          type="button"
          disabled={manda === null || nombre === undefined}
          onClick={() => {
            if (nombre !== undefined) manda?.({ tipo: 'liberar', nombre });
          }}
        >
          Libera {nombre}
        </button>
      )}
    </div>
  );
}

function Vista(props: Props) {
  const { estado, configuracion, paso, pieza } = props;
  // Con un bloque que llega a la vara de `mmap`, la zona aparte necesita más sitio, y lo tiene toda la historia.
  const conAparte = configuracion.programa.some((una) => una.tipo === 'pedir' && una.bytes >= UMBRAL);
  return (
    <Dibujo paso={paso}>
      <div className="cima" data-con-aparte={conAparte ? '' : undefined}>
        <Campo {...props} />
        <Cuentas estado={estado} pieza={pieza} />
        <AMedias {...props} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDeLaCima, { Vista, altoFijo: true });
