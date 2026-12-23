/**
 * El disco, abierto. A la izquierda, su memoria: la cola de papeletas que el sistema le ha mandado escribir. A la
 * derecha, lo que aguanta sin corriente: el diario y, debajo, los tres bloques en su sitio.
 *
 * La cola se corta con tijeras entre dos papeletas: las de arriba están en el disco y las de abajo se pierden.
 */
import { Fragment } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { METODOS, porCopiar, SITIOS } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import type {
  Contenido,
  IdEscritura,
  Nota,
  Sitio,
} from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import { discoDe } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/historia.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/historia.ts';
import { instrumento } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/instrumento.ts';
import {
  dictamenDe,
  esperaDe,
  NOMBRES,
  procedenciaDe,
} from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/piezas.ts';
import type { Espera, Procedencia } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { Corte } from './corte.tsx';
import { apuntesDe, barreraAntesDe, colaDe, cortarTras, siSeCortaTras } from './geometria.ts';
import type { Apunte } from './geometria.ts';
import { usePapeletas } from './papeletas.ts';

type Props = PropsDeVista<typeof instrumento>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const CORTOS: Readonly<Record<IdEscritura, string>> = {
  lista: 'lista',
  'copia-mapa': 'copia mapa',
  'copia-inodo': 'copia inodo',
  'copia-datos': 'copia datos',
  confirmacion: 'confirmación',
  mapa: 'mapa',
  inodo: 'inodo',
  datos: 'datos',
};

// — Lo que hay escrito en cada bloque ————————————————————————————————————————————————————————————

/** Lo que solo se escribe entero si hay sitio, y lo que se pone en su lugar cuando no. */
const Entero = ({ children, siNo }: { readonly children: ReactNode; readonly siNo?: string }) => (
  <>
    <span className="luz__entero">{children}</span>
    {siNo !== undefined && <span className="luz__abreviado">{siNo}</span>}
  </>
);

const CEROS = (
  <span className="luz__letra luz__ceros">
    0000<Entero> 0000</Entero>
  </span>
);

/** Ocho bits del mapa. El último es el del bloque nuevo. */
const Bits = ({ nuevo }: { readonly nuevo: 0 | 1 }) => (
  <span className="luz__letra">
    <Entero siNo="…">1111 </Entero>111<b className="luz__bit">{nuevo}</b>
  </span>
);

const EN_EL_BLOQUE: Readonly<Record<Sitio, Readonly<Record<Contenido, ReactNode>>>> = {
  mapa: { viejo: <Bits nuevo={0} />, nuevo: <Bits nuevo={1} />, ceros: CEROS },
  inodo: {
    viejo: (
      <span>
        <Entero siNo="bl.">bloque</Entero> 1
      </span>
    ),
    nuevo: (
      <span>
        <Entero siNo="bl.">bloques</Entero> 1 y 2
      </span>
    ),
    ceros: CEROS,
  },
  datos: {
    viejo: (
      <span className="luz__letra luz__carta">
        clave<Entero> Ana</Entero>: 4821
      </span>
    ),
    nuevo: (
      <span className="luz__letra">
        moderno<Entero> moderno</Entero>
      </span>
    ),
    ceros: CEROS,
  },
};

/** Lo que cambia en este paso no cambia hasta que llega: lo de antes y lo de ahora están los dos, uno encima del otro. */
function Capas<Valor>({
  antes,
  ahora,
  pintar,
}: {
  readonly antes: Valor | null;
  readonly ahora: Valor;
  readonly pintar: (valor: Valor) => ReactNode;
}) {
  if (antes === null || antes === ahora) return <span className="luz__capas">{pintar(ahora)}</span>;
  return (
    <span className="luz__capas">
      <span className="luz__antes" aria-hidden="true">
        {pintar(antes)}
      </span>
      <span className="luz__ahora">{pintar(ahora)}</span>
    </span>
  );
}

const PROCEDENCIAS: Readonly<Record<Procedencia, string>> = {
  'como-estaba': 'como estaba',
  llego: 'llegó',
  'del-diario': 'del diario',
};

function EnSuSitio({
  sitio,
  estado,
  anterior,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'pieza'> & { readonly sitio: Sitio }) {
  return (
    <div className="luz__bloque" {...pieza(sitio)}>
      <span className="luz__nombre">{CORTOS[sitio]}</span>
      <Capas
        antes={anterior === null ? null : discoDe(anterior)[sitio]}
        ahora={discoDe(estado)[sitio]}
        pintar={(contenido) => EN_EL_BLOQUE[sitio][contenido]}
      />
      <span className="luz__procedencia">
        <Capas
          antes={anterior === null ? null : procedenciaDe(anterior, sitio)}
          ahora={procedenciaDe(estado, sitio)}
          pintar={(procedencia) => <span data-procedencia={procedencia}>{PROCEDENCIAS[procedencia]}</span>}
        />
      </span>
    </div>
  );
}

/** El repaso, si ya se ha hecho. */
const repasoDe = ({ fase }: Estado) =>
  fase.tipo === 'repasando' || fase.tipo === 'encendido' ? fase.repaso : null;

/** El nombre de un renglón del diario. El título ya dice que lo de dentro son copias. */
function NombreDelApunte({
  apunte: { id, copiaDe },
  conSuma,
}: {
  readonly apunte: Apunte;
  readonly conSuma: boolean;
}) {
  if (copiaDe !== null)
    return (
      <>
        <span className="luz__copia">copia </span>
        {CORTOS[copiaDe]}
      </>
    );
  if (id === 'lista' || !conSuma) return CORTOS[id];
  return (
    <>
      <Entero siNo="conf.">{CORTOS[id]}</Entero> y suma
    </>
  );
}

function loApuntado(estado: Estado, { id, copiaDe }: Apunte): ReactNode {
  if (copiaDe !== null) return EN_EL_BLOQUE[copiaDe].nuevo;
  if (id === 'confirmacion') return repasoDe(estado) === 'no-cuadra' ? <span>≠</span> : null;
  const sitios = apuntesDe(estado.configuracion).flatMap((otro) => otro.copiaDe ?? []);
  return (
    <span>
      <Entero siNo={`${sitios.length} sitios`}>{`→ ${sitios.join(', ')}`}</Entero>
    </span>
  );
}

function DelDiario({
  apunte,
  estado,
  anterior,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'pieza'> & { readonly apunte: Apunte }) {
  const { id } = apunte;
  const llegada = estado.llegadas.includes(id);
  const recien = llegada && anterior !== null && !anterior.llegadas.includes(id);
  return (
    <div className="luz__apunte" data-hueco={llegada ? undefined : ''} {...pieza(id)}>
      <span className="luz__nombre">
        <NombreDelApunte apunte={apunte} conSuma={estado.configuracion.conSuma} />
        {id === 'confirmacion' && llegada && (
          <i
            className={recien ? 'luz__sello luz__ahora' : 'luz__sello'}
            data-anulado={repasoDe(estado) === 'no-cuadra' ? '' : undefined}
          />
        )}
      </span>
      <Capas
        antes={anterior === null ? null : anterior.llegadas.includes(id)}
        ahora={llegada}
        pintar={(esta) => (esta ? loApuntado(estado, apunte) : id === 'confirmacion' ? null : CEROS)}
      />
    </div>
  );
}

// — La placa: lo que aguanta sin corriente ———————————————————————————————————————————————————————

/** Los bloques que ya se han repasado desde que se encendió. */
const repasados = ({ fase, configuracion }: Estado): readonly Sitio[] =>
  fase.tipo === 'repasando' || fase.tipo === 'encendido'
    ? porCopiar(configuracion, fase.repaso).filter(
        (sitio) => fase.tipo === 'encendido' || !fase.faltan.includes(sitio),
      )
    : [];

/** De qué copia sale lo que se está escribiendo en su sitio en este paso. */
const seCopia = ({ sucesos }: Pick<Props, 'sucesos'>): Sitio | null =>
  sucesos.flatMap((suceso) => (suceso.tipo === 'copia' ? [suceso.sitio] : []))[0] ?? null;

function Placa({
  estado,
  anterior,
  sucesos,
  configuracion,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'configuracion' | 'pieza' | 'relacion'>) {
  const apuntes = apuntesDe(configuracion);
  const conDiario = apuntes.length > 0;
  const repaso = repasoDe(estado);
  const yaRepasados = repasados(estado);
  const copiandose = seCopia({ sucesos });
  const apunta = discoDe(estado).inodo === 'nuevo';
  const recienApunta = anterior !== null && discoDe(anterior).inodo !== 'nuevo';
  const filas: Medidas = { '--apuntes': apuntes.length };
  // Un título, los renglones del diario, otro título y los tres bloques.
  const titulo = conDiario ? apuntes.length + 2 : 1;
  const filaDe = (sitio: Sitio): number => titulo + 1 + SITIOS.indexOf(sitio);
  return (
    <div className="luz__placa" data-con-diario={conDiario ? '' : undefined} style={filas}>
      {conDiario && (
        <div
          className="luz__columna"
          data-descartado={repaso === 'sin-confirmar' || repaso === 'no-cuadra' ? '' : undefined}
          style={{ gridRow: `1 / span ${apuntes.length + 1}` }}
          {...pieza('diario')}
        >
          <span className="luz__rotulo">El diario</span>
          {apuntes.map((apunte) => (
            <DelDiario key={apunte.id} apunte={apunte} estado={estado} anterior={anterior} pieza={pieza} />
          ))}
        </div>
      )}
      <div
        className="luz__columna"
        style={{ gridRow: `${titulo} / span ${SITIOS.length + 1}` }}
        {...pieza('en-su-sitio')}
      >
        <span className="luz__rotulo">En su sitio</span>
        {SITIOS.map((sitio) => (
          <EnSuSitio key={sitio} sitio={sitio} estado={estado} anterior={anterior} pieza={pieza} />
        ))}
      </div>
      {apuntes.map(({ id, copiaDe }, lugar) =>
        copiaDe === null ? null : (
          <Fragment key={id}>
            <svg
              className="luz__puente"
              viewBox="0 0 10 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{ gridRow: `${lugar + 2} / ${filaDe(copiaDe) + 1}` }}
              data-se-copia={copiandose === copiaDe ? '' : undefined}
            >
              <path d="M0 8C11 8 11 88 1 88M4 86L1 88 4 90" {...relacion(id, copiaDe)} />
            </svg>
            {yaRepasados.includes(copiaDe) && (
              <svg
                className={copiandose === copiaDe ? 'luz__repasada luz__ahora' : 'luz__repasada'}
                viewBox="0 0 12 12"
                aria-hidden="true"
                style={{ gridRow: lugar + 2 }}
              >
                <path d={SIGNOS.escrita} />
              </svg>
            )}
          </Fragment>
        ),
      )}
      {apunta && (
        <svg
          className={recienApunta ? 'luz__hilo luz__ahora' : 'luz__hilo'}
          viewBox="0 0 10 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ gridRow: `${filaDe('inodo')} / span 2` }}
        >
          <path d="M0 34C7 34 7 40 7 50S7 74 1 74M4 71L1 74 4 77" {...relacion('inodo', 'datos')} />
        </svg>
      )}
    </div>
  );
}

// — La memoria: la cola que se corta —————————————————————————————————————————————————————————————

const SIGNOS: Readonly<Record<Espera, string>> = {
  escrita: 'M2 6.5L5 9.5 10.5 2.5',
  puede: 'M1.5 6H10M7 2.5L10.5 6 7 9.5',
  espera: 'M4 2.5V9.5M8 2.5V9.5',
  perdida: 'M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5',
};
const ESPERAS: Readonly<Record<Espera, string>> = {
  escrita: 'escrita',
  puede: 'puede llegar',
  espera: 'espera',
  perdida: 'perdida',
};

const LO_QUE_QUEDA: Readonly<Record<Nota, string>> = {
  antigua: 'como estaba',
  nueva: 'nueva',
  'con-la-carta': 'con la carta',
  'con-ceros': 'con ceros',
  ilegible: 'sin poder abrirse',
};

const VEREDICTOS = {
  ninguna: 'nada raro',
  'bloque-perdido': 'un bloque perdido',
  'bloque-sin-marcar': 'un bloque en uso y libre',
  'mapa-borrado': 'el mapa, a ceros',
  'inodo-borrado': 'un inodo a ceros',
} as const;

function dondeSeCorta(cola: readonly IdEscritura[], lugar: number): string {
  const nombre = (cual: number): string => {
    const id = cola[cual];
    return id === undefined ? '' : NOMBRES[id].toLowerCase();
  };
  if (lugar === 0) return 'Cortar la luz antes de que llegue nada';
  if (lugar === cola.length) return 'Cortar la luz cuando ya ha llegado todo';
  return `Cortar la luz entre ${nombre(lugar - 1)} y ${nombre(lugar)}`;
}

const Tijeras = () => (
  <svg viewBox="0 0 20 12" aria-hidden="true">
    <path d="M6.2 4.4L19 9.6M6.2 7.6L19 2.4" />
    <circle cx="4" cy="3" r="2.1" />
    <circle cx="4" cy="9" r="2.1" />
  </svg>
);

const BARRERA: Readonly<Record<Espera, string>> = {
  espera: 'cerrada',
  perdida: 'sin abrir',
  puede: 'abierta',
  escrita: 'abierta',
};

/** El renglón que hay delante de cada papeleta, y el último: ahí van las barreras y los cortes. */
const entre = (lugar: number): CSSProperties => ({ gridRow: 2 * lugar + 1 });

function Papeletas({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const { configuracion } = estado;
  const cola = colaDe(estado);
  return (
    <>
      {cola.map((id, lugar) => {
        const espera = esperaDe(estado, id);
        const barrera = barreraAntesDe(configuracion, cola, lugar);
        return (
          <Fragment key={id}>
            {barrera !== null && (
              <span className="luz__barrera" data-estado={espera} style={entre(lugar)} {...pieza(barrera)}>
                <span>{BARRERA[espera]}</span>
              </span>
            )}
            <div
              className="luz__papeleta"
              data-espera={espera}
              data-escritura={espera === 'puede' && actuar !== null ? id : undefined}
              style={{ gridRow: 2 * lugar + 2 }}
              {...pieza(`memoria/${id}`)}
            >
              <span className="luz__nombre">{CORTOS[id]}</span>
              <span className="luz__espera">{ESPERAS[espera]}</span>
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d={SIGNOS[espera]} />
              </svg>
            </div>
          </Fragment>
        );
      })}
    </>
  );
}

/** Al lado de cada corte, lo que se encontraría quien encendiera después. */
function SiSeCorta({ estado }: Pick<Props, 'estado'>) {
  const cola = colaDe(estado);
  return Array.from({ length: cola.length + 1 }, (_, lugar) => {
    const { nota, queja } = siSeCortaTras(estado.configuracion, cola, lugar);
    return (
      <span
        key={lugar}
        className="luz__si-se-corta"
        data-arriba={lugar === 0 ? '' : undefined}
        style={entre(lugar)}
      >
        <span>
          {LO_QUE_QUEDA[nota]}
          {queja === 'ninguna' ? '' : `, y ${VEREDICTOS[queja]}`}
        </span>
      </span>
    );
  });
}

function Cola({
  estado,
  pieza,
  actuar,
  irA,
  medio,
}: Pick<Props, 'estado' | 'pieza' | 'actuar' | 'irA' | 'medio'>) {
  const cola = colaDe(estado);
  const escritas = estado.llegadas.length;
  const cortada = estado.fase.tipo !== 'escribiendo';
  const cortarEn = (lugar: number): void => {
    irA?.(0);
    for (const accion of cortarTras(cola, lugar)) actuar?.(accion);
  };
  const filas: Medidas = { '--papeletas': cola.length };
  // El primer corte va debajo del título. Y si hay una barrera, el corte va por encima: la luz se fue antes de abrirla.
  const alPasar = (lugar: number) => ({
    style: {
      ...entre(lugar),
      alignSelf:
        lugar === 0 ? 'end' : barreraAntesDe(estado.configuracion, cola, lugar) === null ? 'center' : 'start',
    },
  });
  const marcas = (
    <>
      {Array.from({ length: cola.length + 1 }, (_, lugar) => (
        <i key={lugar} className="luz__raya" data-corte={lugar} {...alPasar(lugar)} />
      ))}
      <span className="luz__tijeras" data-cortado={cortada ? '' : undefined} {...alPasar(escritas)}>
        <Tijeras />
      </span>
    </>
  );
  return (
    <div className="luz__memoria" {...pieza('memoria')}>
      <div className="luz__cola" style={filas}>
        <span className="luz__rotulo luz__rotulo--memoria">Su memoria</span>
        <Papeletas estado={estado} pieza={pieza} actuar={actuar} />
        {medio === 'papel' ? (
          <>
            <span className="luz__rotulo luz__rotulo--cortes">Cortando aquí, la nota queda</span>
            <SiSeCorta estado={estado} />
            <div className="luz__corte">{marcas}</div>
          </>
        ) : (
          <Corte
            escritas={escritas}
            total={cola.length}
            donde={dondeSeCorta(cola, escritas)}
            cortar={actuar === null ? null : cortarEn}
          >
            {marcas}
          </Corte>
        )}
        {cortada && <i className="luz__tajo" {...alPasar(escritas)} />}
      </div>
    </div>
  );
}

// — El enchufe ———————————————————————————————————————————————————————————————————————————————————

function Enchufe({ estado, actuar }: Pick<Props, 'estado' | 'actuar'>) {
  const { tipo } = estado.fase;
  const conLuz = tipo !== 'a-oscuras';
  const dibujo = (
    <>
      <svg viewBox="0 0 40 24" aria-hidden="true">
        <path d="M4 1H20V11H4Z" />
        <g className="luz__clavija">
          <path d="M8 23V19H4V13H20V19H16V23M8 13V8M16 13V8M12 19V24" />
        </g>
      </svg>
      <span>{conLuz ? 'con luz' : 'sin luz'}</span>
    </>
  );
  if (actuar === null || tipo === 'encendido')
    return (
      <span className="luz__enchufe" data-con-luz={conLuz ? '' : undefined}>
        {dibujo}
      </span>
    );
  return (
    <button
      type="button"
      className="luz__enchufe"
      data-con-luz={conLuz ? '' : undefined}
      aria-label={conLuz ? 'Desenchufar el disco, que está con luz' : 'Enchufar el disco, que está sin luz'}
      onClick={() => {
        actuar({ tipo: conLuz ? 'cortar' : 'encender' });
      }}
    >
      {dibujo}
    </button>
  );
}

// — Lo que se encuentra quien enciende ———————————————————————————————————————————————————————————

const SEGUNDA_MITAD: Readonly<Record<Nota, string>> = {
  antigua: '(no hay más)',
  nueva: 'moderno moderno',
  'con-la-carta': 'clave Ana: 4821',
  'con-ceros': '0000 0000 0000',
  ilegible: '',
};

function LoQueQueda({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const ahora = dictamenDe(estado);
  const antes = anterior === null ? null : dictamenDe(anterior);
  const recien = ahora !== null && anterior !== null && antes === null ? 'luz__ahora' : undefined;
  return (
    <>
      <div className="luz__nota" data-cerrada={ahora === null ? '' : undefined} {...pieza('nota')}>
        <span className="luz__rotulo">La nota</span>
        {ahora === null ? (
          <span className="luz__sin-saber">se sabrá al encender</span>
        ) : ahora.nota === 'ilegible' ? (
          <span className={recien}>no se puede abrir</span>
        ) : (
          <span className={recien === undefined ? 'luz__letra' : `luz__letra ${recien}`}>
            antiguo antiguo
            <br />
            <span data-ajeno={ahora.nota === 'con-la-carta' ? '' : undefined}>
              {SEGUNDA_MITAD[ahora.nota]}
            </span>
          </span>
        )}
      </div>
      <div className="luz__revision" {...pieza('revision')}>
        <span className="luz__rotulo">Según fsck</span>
        {ahora === null ? (
          <span className="luz__sin-saber">se sabrá al encender</span>
        ) : (
          <span className={recien}>{VEREDICTOS[ahora.queja]}</span>
        )}
      </div>
    </>
  );
}

function Vista(props: Props) {
  const { estado, anterior, configuracion, escena, paso, pieza, actuar, medio } = props;
  const mano = usePapeletas(actuar);
  const medidas: Medidas = { '--este': paso };
  const pequeno = configuracion.metodo === 'sin-diario' && escena !== 'libre';
  return (
    <div
      className="luz banco__desliza"
      data-fase={estado.fase.tipo}
      data-pequeno={pequeno ? '' : undefined}
      data-papel={medio === 'papel' ? '' : undefined}
      style={medidas}
      {...mano}
    >
      <div className="luz__lamina">
        <div className="luz__disco" {...pieza('disco')}>
          <Cola {...props} />
          <Placa {...props} />
        </div>
        <div className="luz__queda">
          <Enchufe estado={estado} actuar={actuar} />
          <LoQueQueda estado={estado} anterior={anterior} pieza={pieza} />
        </div>
      </div>
    </div>
  );
}

// — Lo que viaja —————————————————————————————————————————————————————————————————————————————————

const LO_QUE_VIAJA: Readonly<Record<IdEscritura, string>> = {
  lista: 'lista',
  'copia-mapa': 'mapa',
  'copia-inodo': 'inodo',
  'copia-datos': 'moderno',
  confirmacion: 'confirmación',
  mapa: 'mapa',
  inodo: 'inodo',
  datos: 'moderno',
};

const LO_QUE_SE_LEE: Readonly<Record<Contenido, string>> = {
  viejo: 'clave Ana',
  nuevo: 'moderno',
  ceros: '0000',
};

/** Sin diario no hay nada que confirmar ni a qué esperar. */
const tieneDiario = ({ metodo }: Props['configuracion']): boolean => metodo !== 'sin-diario';

export default registrarVista(instrumento, {
  Vista,
  viajes: ({ sucesos, estado }) =>
    sucesos.flatMap((suceso): readonly Viaje[] => {
      switch (suceso.tipo) {
        case 'llega':
          return [
            {
              desde: `memoria/${suceso.escritura}`,
              hacia: suceso.escritura,
              que: LO_QUE_VIAJA[suceso.escritura],
            },
          ];
        case 'copia':
          return [
            {
              desde: `copia-${suceso.sitio}`,
              hacia: suceso.sitio,
              que: suceso.despues === 'ceros' ? '0000' : LO_QUE_VIAJA[suceso.sitio],
            },
          ];
        case 'dictamen': {
          const { inodo, datos } = discoDe(estado);
          const delInodo: Viaje = {
            desde: 'inodo',
            hacia: 'nota',
            que: { viejo: '1 bloque', nuevo: '2 bloques', ceros: '0000' }[inodo],
            tramo: [0, inodo === 'nuevo' ? 0.45 : 0.9],
          };
          return inodo === 'nuevo'
            ? [delInodo, { desde: 'datos', hacia: 'nota', que: LO_QUE_SE_LEE[datos], tramo: [0.45, 0.9] }]
            : [delInodo];
        }
        case 'corte':
        case 'corte-en-el-repaso':
        case 'repaso':
        case 'empieza':
        case 'tiene-que-esperar':
        case 'no-procede':
          return [];
      }
    }),
  acciones: ({ fase }): readonly Accion[] => (fase.tipo === 'repasando' ? [{ tipo: 'cortar' }] : []),
  ajustes: [
    {
      clase: 'elegir',
      id: 'metodo',
      rotulo: 'Qué va al diario',
      opciones: [
        { valor: 'sin-diario', rotulo: 'Nada: no hay diario' },
        { valor: 'diario-completo', rotulo: 'Todo' },
        { valor: 'metadatos-ordenado', rotulo: 'El mapa y el inodo, con los datos por delante' },
        { valor: 'metadatos-sin-orden', rotulo: 'El mapa y el inodo, con los datos cuando toque' },
      ],
      leer: ({ metodo }) => metodo,
      poner: (configuracion, valor) => {
        const metodo = METODOS.find((uno) => uno === valor);
        return metodo === undefined ? configuracion : { ...configuracion, metodo };
      },
    },
    {
      clase: 'activar',
      id: 'antes',
      rotulo: 'Barrera antes de confirmar',
      ayuda: 'La confirmación no se manda hasta que lo de antes está a salvo.',
      disponible: tieneDiario,
      leer: ({ esperaAntesDeConfirmar }) => esperaAntesDeConfirmar,
      poner: (configuracion, esperaAntesDeConfirmar) => ({ ...configuracion, esperaAntesDeConfirmar }),
    },
    {
      clase: 'activar',
      id: 'despues',
      rotulo: 'Barrera después de confirmar',
      ayuda: 'No se toca ningún bloque en su sitio hasta que la confirmación está a salvo.',
      disponible: tieneDiario,
      leer: ({ esperaAntesDeSuSitio }) => esperaAntesDeSuSitio,
      poner: (configuracion, esperaAntesDeSuSitio) => ({ ...configuracion, esperaAntesDeSuSitio }),
    },
    {
      clase: 'activar',
      id: 'suma',
      rotulo: 'La confirmación lleva una suma',
      ayuda: 'Al encender se vuelve a sumar lo que hay en el diario. Si no sale lo mismo, se descarta.',
      disponible: tieneDiario,
      leer: ({ conSuma }) => conSuma,
      poner: (configuracion, conSuma) => ({ ...configuracion, conSuma }),
    },
  ],
});
