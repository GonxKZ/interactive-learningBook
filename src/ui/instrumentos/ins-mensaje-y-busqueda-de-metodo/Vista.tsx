/**
 * Las clases son las plantas de un edificio, y los métodos, sus ventanas. El objeto está en la calle. Un mensaje sale de
 * él, entra en la planta de su clase y va subiendo hasta que en alguna lo atienden. Lo que un método pide a `self` vuelve
 * a la calle y empieza de nuevo, y lo que pide a `super` entra por la planta de encima.
 */
import { mesaDeLosMensajes } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/instrumento.ts';
import type { Accion, Estado, Suceso } from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/motor.ts';
import {
  METODOS,
  cadenaDe,
  comoTexto,
  cuerpoDe,
  encima,
  principio,
} from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/mundo.ts';
import type {
  Manera,
  Mensaje,
  Metodo,
  Receptor,
  Sitio,
} from '#dominio/instrumentos/ins-mensaje-y-busqueda-de-metodo/mundo.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Elegir, Mando } from '../comun/Mando.tsx';
import type { Medidas } from '../formas/comun.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';
import { alturaDe, ALTO, busquedasDe, CALLE, CARRETERA, CARRILES, PLANTAS, trazoDe } from './recorrido.ts';
import type { Busqueda } from './recorrido.ts';
import { Vehiculo } from './Vehiculo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosMensajes>;

const RECEPTORES: readonly Receptor[] = ['coche', 'camion', 'frigorifico'];
const MENSAJES: readonly Mensaje[] = ['tarifa', 'recibo', 'nombre', 'vuela'];

const LETRERO: Readonly<Record<Manera, Readonly<Record<Sitio, string>>>> = {
  clases: {
    object: 'Object',
    vehiculo: 'Vehiculo',
    camion: 'Camion',
    frigorifico: 'Frigorifico',
    propio: 'el objeto',
  },
  prototipos: {
    object: 'Todos',
    vehiculo: 'Vehículos',
    camion: 'Camiones',
    frigorifico: 'Frigoríficos',
    propio: 'Él solo',
  },
};

const nombreDe = (metodo: Metodo): string => metodo.slice(metodo.indexOf('/') + 1);

/* — El edificio ————————————————————————————————————————————————————————————— */

/** Cómo está un método: el que se ejecuta ahora, uno que espera respuesta o uno que nadie ha escrito. */
function marcaDe(metodo: Metodo, { envios, escritos }: Estado): string | undefined {
  if (!escritos.includes(metodo)) return 'vacia';
  const cual = envios.findLastIndex((uno) => uno.metodo === metodo);
  if (cual === -1) return undefined;
  return cual === envios.length - 1 ? 'activa' : 'usada';
}

function Ventana({
  metodo,
  estado,
  da,
}: Pick<Props, 'estado'> & {
  readonly metodo: Metodo;
  /** Lo último que ha contestado. */
  readonly da: number | string | null;
}) {
  const cuerpo = cuerpoDe(metodo, estado.pide);
  return (
    <span className="formas-caja edificio__ventana" data-marca={marcaDe(metodo, estado)}>
      <b>{nombreDe(metodo)}</b>
      <span>{comoTexto(cuerpo)}</span>
      {cuerpo.tipo === 'pide' && da !== null && <i>{da}</i>}
    </span>
  );
}

function Planta({
  sitio,
  busquedas,
  estado,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'pieza' | 'relacion'> & {
  readonly sitio: Sitio;
  readonly busquedas: readonly Busqueda[];
}) {
  const { manera, receptor } = estado;
  const cadena = cadenaDe(receptor, manera);
  const dentro = cadena.includes(sitio);
  const deEncima = dentro && sitio !== 'propio' ? encima(sitio, receptor) : null;
  const metodos = METODOS.filter((uno) => uno.startsWith(`${sitio}/`));
  const contesta = (metodo: Metodo): number | string | null =>
    busquedas.findLast(
      ({ mensaje, miradas, encontrado }) =>
        encontrado && miradas.at(-1) === sitio && mensaje === nombreDe(metodo),
    )?.da ?? null;
  return (
    <div
      className="edificio__planta"
      data-sitio={sitio}
      data-fuera={dentro ? undefined : ''}
      data-mira={busquedas.at(-1)?.va === sitio ? '' : undefined}
    >
      {deEncima !== null && (
        <i className="edificio__sube" {...relacion(`cadena/${sitio}`, `cadena/${deEncima}`)} />
      )}
      <span className="edificio__letrero" {...(dentro ? pieza(`cadena/${sitio}`) : {})}>
        {LETRERO[manera][sitio]}
      </span>
      {sitio === 'propio' && manera === 'clases' ? (
        <small>sin métodos</small>
      ) : (
        metodos.map((metodo) => (
          <Ventana key={metodo} metodo={metodo} da={contesta(metodo)} estado={estado} />
        ))
      )}
    </div>
  );
}

function Calle({ estado, pieza, relacion, actuar }: Pick<Props, 'estado' | 'pieza' | 'relacion' | 'actuar'>) {
  const { receptor, mensaje, manera } = estado;
  const medidas: Medidas = { '--cual': RECEPTORES.indexOf(receptor) };
  return (
    <div className="edificio__calle" style={medidas}>
      <i className="edificio__carretera" {...relacion('receptor', `cadena/${principio(receptor, manera)}`)} />
      {RECEPTORES.map((uno) =>
        uno === receptor ? (
          <span key={uno} className="edificio__vehiculo" data-recibe {...pieza('receptor')}>
            <Vehiculo cual={uno} />
          </span>
        ) : (
          <Mando
            key={uno}
            clase="edificio__vehiculo"
            dice={`Manda ${mensaje} a ${uno === 'coche' ? 'un coche' : uno === 'camion' ? 'un camión' : 'un camión frigorífico'}`}
            haz={
              actuar === null
                ? null
                : () => {
                    actuar({ tipo: 'manda', receptor: uno, mensaje });
                  }
            }
          >
            <Vehiculo cual={uno} />
          </Mando>
        ),
      )}
    </div>
  );
}

/** Por fuera del edificio, la raya de cada mensaje y lo que ha encontrado en cada planta. */
function Subida({
  busquedas,
  cuantas,
  pieza,
}: Pick<Props, 'pieza'> & { readonly busquedas: readonly Busqueda[]; readonly cuantas: number }) {
  const sitioDe = (cual: number, sitio: Sitio): Medidas => ({
    '--x': (cual + 0.5) / CARRILES,
    '--y': alturaDe(sitio) / ALTO,
  });
  return (
    <div className="edificio__subida" {...pieza('miradas')}>
      <svg viewBox={`0 0 ${CARRILES} ${ALTO}`} preserveAspectRatio="none" aria-hidden="true">
        {busquedas.map((una, cual) => (
          <polyline
            key={cual}
            data-espera={una.da === null ? '' : undefined}
            points={trazoDe(una, cual, busquedas[cual - 1])
              .map((punto) => punto.join())
              .join(' ')}
          />
        ))}
      </svg>
      {busquedas.flatMap(({ miradas, encontrado, da }, cual) =>
        miradas.map((sitio, vez) => (
          <i
            key={`${cual}/${sitio}`}
            className="edificio__mirada"
            data-esta={
              encontrado && vez === miradas.length - 1 ? (da === null ? 'espera' : 'contesta') : undefined
            }
            style={sitioDe(cual, sitio)}
          />
        )),
      )}
      {busquedas.map(({ mensaje, va }, cual) =>
        va === null ? null : (
          <b
            key={cual}
            className="edificio__sobre"
            data-arriba={cual >= CARRILES / 2 ? '' : undefined}
            style={sitioDe(cual, va)}
          >
            {mensaje}
          </b>
        ),
      )}
      <small data-valor>
        {cuantas} {cuantas === 1 ? 'mirada' : 'miradas'}
      </small>
    </div>
  );
}

/* — Los mensajes ———————————————————————————————————————————————————————————— */

function Mensajes({ estado: { mensaje, receptor }, actuar }: Pick<Props, 'estado' | 'actuar'>) {
  return (
    <Elegir
      rotulo="Le llega"
      opciones={MENSAJES.map((valor) => ({ valor, texto: valor }))}
      puesta={mensaje}
      dice={(uno) => `Manda ${uno}`}
      elige={
        actuar === null
          ? null
          : (uno) => {
              actuar({ tipo: 'manda', receptor, mensaje: uno });
            }
      }
    />
  );
}

/** Los que esperan respuesta, de fuera adentro. Los iguales seguidos se cuentan. */
function losQueEsperan({ envios, vuelve }: Estado): string {
  const grupos = envios.reduce<readonly { readonly mensaje: Mensaje; readonly veces: number }[]>(
    (juntos, { mensaje }) => {
      const ultimo = juntos.at(-1);
      return ultimo?.mensaje === mensaje
        ? [...juntos.slice(0, -1), { mensaje, veces: ultimo.veces + 1 }]
        : [...juntos, { mensaje, veces: 1 }];
    },
    [],
  );
  if (grupos.length === 0) return 'ninguno';
  const dichos = grupos.map(({ mensaje, veces }) => (veces === 1 ? mensaje : `${mensaje} ×${veces}`));
  return `${dichos.join(', ')}${vuelve === null ? '' : ` ← ${vuelve}`}`;
}

const loQueContesta = ({ resultado }: Estado): string => {
  if (resultado === null) return 'todavía nada';
  if (resultado.tipo === 'da') return String(resultado.valor);
  return resultado.tipo === 'no-acaba' ? 'no acaba nunca' : `no entiende ${resultado.mensaje}`;
};

function Vista({ estado, paso, escena, pieza, relacion, actuar }: Props) {
  const busquedas = busquedasDe(estado);
  const medidas: Medidas = {
    '--alto': ALTO,
    '--carretera': CARRETERA,
    gridTemplateRows: [...PLANTAS.map(({ alto }) => alto), CALLE]
      .map((alto) => `calc(${alto} * var(--renglon))`)
      .join(' '),
  };
  return (
    <Dibujo paso={paso} mira=".edificio__sobre">
      <Cede minimo={6}>
        <div className="edificio" data-manera={estado.manera} style={medidas}>
          <div className="edificio__plantas" {...pieza('cadena')}>
            {PLANTAS.map(({ sitio }) => (
              <Planta
                key={sitio}
                sitio={sitio}
                busquedas={busquedas}
                estado={estado}
                pieza={pieza}
                relacion={relacion}
              />
            ))}
          </div>
          <Calle estado={estado} pieza={pieza} relacion={relacion} actuar={actuar} />
          <Subida busquedas={busquedas} cuantas={estado.miradas.length} pieza={pieza} />
        </div>
      </Cede>
      {/* Con dos historias a la vez se compara lo que hace el mismo mensaje. */}
      {escena !== 'self-y-super' && <Mensajes estado={estado} actuar={actuar} />}
      <Valores
        valores={[
          { id: 'envios', nombre: 'Esperan', valor: losQueEsperan(estado) },
          { id: 'resultado', nombre: 'Contesta', valor: loQueContesta(estado) },
        ]}
        letras={26}
        pieza={pieza}
      />
    </Dibujo>
  );
}

function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const antes = anterior.envios.at(-1);
  if (antes === undefined) return [];
  const aqui = `cadena/${antes.aqui}` as const;
  const espera = anterior.envios.at(-2);
  const sigue = estado.envios.at(-1);
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    switch (suceso.tipo) {
      case 'mira':
        return suceso.luego === null || sigue === undefined
          ? []
          : [{ desde: aqui, hacia: `cadena/${sigue.aqui}`, que: suceso.mensaje }];
      case 'ejecuta':
      case 'contesta': {
        if (suceso.tipo === 'ejecuta' && suceso.cuerpo.tipo === 'pide')
          return sigue === undefined
            ? []
            : [{ desde: aqui, hacia: `cadena/${sigue.aqui}`, que: suceso.cuerpo.mensaje }];
        const valor = suceso.tipo === 'contesta' ? suceso.valor : (estado.vuelve ?? '');
        const hacia = espera === undefined ? 'resultado' : (`cadena/${espera.aqui}` as const);
        return [{ desde: aqui, hacia, que: String(valor) }];
      }
      case 'no-acaba':
      case 'vuelve-a-empezar':
      case 'ya-esta':
        return [];
    }
  });
}

const DEL_OBJETO = { sitio: 'propio', metodo: 'propio/tarifa' } as const;
const DEL_CAMION = { sitio: 'camion', metodo: 'camion/tarifa' } as const;
/** Las que se pueden escribir y borrar con cada uno. Al frigorífico le cambia el resultado la del camión, por `super`. */
const TARIFAS: Readonly<Record<Receptor, readonly { readonly sitio: Sitio; readonly metodo: Metodo }[]>> = {
  coche: [DEL_OBJETO],
  camion: [DEL_OBJETO, DEL_CAMION],
  frigorifico: [DEL_CAMION],
};

export default registrarVista(mesaDeLosMensajes, {
  Vista,
  viajes,
  acciones: ({ manera, pide, receptor, escritos }): readonly Accion[] => [
    { tipo: 'cambia-la-manera', manera: manera === 'clases' ? 'prototipos' : 'clases' },
    // A los demás no les llega nunca un mensaje que atienda el frigorífico.
    ...(receptor === 'frigorifico' && escritos.includes('frigorifico/tarifa')
      ? [{ tipo: 'cambia-a-quien-pide', pide: pide === 'self' ? 'super' : 'self' } as const]
      : []),
    // Las tarifas que cambian la de `Vehiculo`, que es la que vale para todos.
    ...TARIFAS[receptor]
      .filter(({ sitio }) => cadenaDe(receptor, manera).includes(sitio))
      .map(({ metodo }): Accion => ({ tipo: 'escribe-o-borra', metodo })),
  ],
});
