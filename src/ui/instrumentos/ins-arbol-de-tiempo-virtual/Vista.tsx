import { pisosComoMucho } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/arbol.ts';
import { mesaDelTiempoVirtual } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/instrumento.ts';
import {
  leToca,
  listas,
  PESO_DE_CERO,
  puedeElegirse,
} from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/maquina.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Tarea,
} from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/maquina.ts';
import {
  idDe,
  idDeRato,
  idDeReloj,
  piezas,
} from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/piezas.ts';
import {
  COMO_MUCHO,
  escribirTareas,
  leerTareas,
} from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/tareas-escritas.ts';
import { conSigno, conUno, deNice, enMs } from '#dominio/instrumentos/ins-arbol-de-tiempo-virtual/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Eje, enElInstante, enElTiempo, Rollo } from '../linea-de-tiempo/Rollo.tsx';
import type { Medidas } from '../linea-de-tiempo/Rollo.tsx';
import { saltoEnPapel } from '../linea-de-tiempo/renglones.ts';
import { DEDO, escalaEntera, numerosDelEje, zonasDe } from '../linea-de-tiempo/tiempo.ts';
import type { Escala } from '../linea-de-tiempo/tiempo.ts';
import {
  alPasar,
  cadaCuantos,
  CORRE_HASTA,
  cuandoEntra,
  escalaDeAhora,
  escalasDe,
  loMasLejos,
  mediaEnMs,
  momentosDe,
  rellenar,
  SALE,
  tramosDe,
  trozosDe,
} from './geometria.ts';
import type { Escalas, Momento, Sitio } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelTiempoVirtual>;
type Tocables = Pick<Props, 'estado' | 'pieza' | 'relacion'>;

const EN_MS = 1000;

/* — Las escalas, una vez por configuración ————————————————————————————————— */

const escalas = new WeakMap<Configuracion, Escalas>();

/** La del procesador, y la de los relojes de esta historia. */
function lasEscalas(escena: string, configuracion: Configuracion): { real: Escala; virtual: Escala } {
  const suya = mesaDelTiempoVirtual.escenarios.find(({ id }) => id === escena);
  const historias =
    suya?.comparar === undefined ? [configuracion] : [suya.configuracion, suya.comparar.configuracion];
  const lugar = Math.max(0, historias.indexOf(configuracion));
  const sabidas = escalas.get(configuracion) ?? escalasDe(historias, suya?.horizonte ?? 0);
  escalas.set(configuracion, sabidas);
  const { real, virtuales } = sabidas;
  return { real, virtual: virtuales[lugar] ?? real };
}

const TINTES = 4;
const tinteDe = ({ tareas }: Estado, quien: string | null): number =>
  tareas.findIndex(({ nombre }) => nombre === quien) % TINTES;

/* — El árbol ——————————————————————————————————————————————————————————————— */

const losSitios = (momentos: readonly Momento[], nombre: string): readonly (Sitio | undefined)[] =>
  momentos.map(({ sitios }) => sitios.get(nombre));
const siEsta = (sitio: Sitio | undefined, donde: Sitio['donde']): number => (sitio?.donde === donde ? 1 : 0);

/** El papel redondo de una tarea. Va por donde dicen sus momentos, y al acabar el paso se puede tocar. */
function Nodo({
  tarea,
  momentos,
  carril,
  toca,
  espera,
  pieza,
  relacion,
}: Pick<Tocables, 'pieza' | 'relacion'> & {
  readonly tarea: Tarea;
  readonly momentos: readonly Momento[];
  readonly carril: number;
  readonly toca: boolean;
  /** Va por delante de la media, y no puede elegirse. */
  readonly espera: boolean;
}) {
  const sitios = losSitios(momentos, tarea.nombre);
  const estilo: Medidas = {
    '--tiempo': alPasar(sitios.map((sitio) => (sitio?.donde === 'procesador' ? 0 : (sitio?.tiempo ?? 0)))),
    '--corriendo': alPasar(sitios.map((sitio) => siEsta(sitio, 'procesador'))),
    '--en-el-arbol': alPasar(sitios.map((sitio) => siEsta(sitio, 'arbol'))),
    '--nivel': alPasar(sitios.map((sitio) => (sitio?.donde === 'arbol' ? sitio.piso : 0))),
    '--dormida': alPasar(sitios.map((sitio) => siEsta(sitio, 'duerme'))),
    '--carril-suyo': alPasar(sitios.map((sitio) => siEsta(sitio, 'duerme') * carril)),
    '--rojo': alPasar(
      rellenar(sitios.map((sitio) => (sitio?.donde === 'arbol' ? Number(sitio.rojo) : null))),
    ),
  };
  return (
    <span
      className="arb-nodo"
      data-duerme={tarea.despierta === null ? undefined : ''}
      data-espera={espera ? '' : undefined}
      data-auditoria={
        tarea.despierta === null
          ? undefined
          : 'permite-solape: la que duerme se acuesta en la fila de su propio reloj'
      }
      style={estilo}
      {...pieza(idDe(tarea))}
    >
      <b>{tarea.nombre}</b>
      {toca && (
        <svg className="arb-toca" viewBox="0 0 8 10" aria-hidden>
          <path d="M7 5H1M4 1.5 1 5 4 8.5" {...relacion('procesador', idDe(tarea))} />
        </svg>
      )}
    </span>
  );
}

/** La rama de la que cuelga un nodo. Al girar el árbol no se corta: se desengancha de un padre y se engancha en otro. */
function Rama({
  tarea,
  momentos,
  relacion,
}: Pick<Tocables, 'relacion'> & { readonly tarea: Tarea; readonly momentos: readonly Momento[] }) {
  const puntas = momentos.map(({ sitios }) => {
    const hija = sitios.get(tarea.nombre);
    const padre = hija?.padre === undefined || hija.padre === null ? undefined : sitios.get(hija.padre);
    return hija?.donde === 'arbol' && padre?.donde === 'arbol' ? { hija, padre } : null;
  });
  const ultima = momentos.at(-1)?.sitios.get(tarea.nombre)?.padre ?? null;
  if (puntas.every((una) => una === null)) return null;
  const medida = (de: (puntas: { readonly hija: Sitio; readonly padre: Sitio }) => number): string =>
    alPasar(rellenar(puntas.map((una) => (una === null ? null : de(una)))));
  const estilo: Medidas = {
    '--tiempo': medida(({ padre }) => padre.tiempo),
    '--nivel': medida(({ padre }) => padre.piso),
    '--hasta-tiempo': medida(({ hija }) => hija.tiempo),
    '--hasta-nivel': medida(({ hija }) => hija.piso),
    '--se-ve': alPasar(puntas.map((una) => (una === null ? 0 : 1))),
  };
  return (
    <i
      className="arb-rama"
      style={estilo}
      {...(ultima === null ? {} : relacion(idDe({ nombre: ultima }), idDe(tarea)))}
    />
  );
}

/* — Los relojes ————————————————————————————————————————————————————————————— */

/** Cuándo cambia el reloj de una tarea en este paso: mientras corre, o de golpe al despertar. */
function comoAvanza(momentos: readonly Momento[], nombre: string): string {
  if (losSitios(momentos, nombre).some((sitio) => sitio?.donde === 'procesador')) return 'var(--corre)';
  const entra = cuandoEntra(momentos, nombre);
  return entra < 1 ? '1' : `var(--t${String(entra)})`;
}

function Reloj({
  tarea,
  antes,
  momentos,
  estado,
  cada,
  pieza,
}: Pick<Tocables, 'estado' | 'pieza'> & {
  readonly tarea: Tarea;
  readonly antes: Tarea | undefined;
  readonly momentos: readonly Momento[];
  readonly cada: number;
}) {
  const { nombre, nice, virtual, plazo, reloj } = tarea;
  const conPlazo = estado.reglas.reparto === 'eevdf' && tarea.despierta === null;
  const estilo: Medidas = {
    '--avanza': comoAvanza(momentos, nombre),
    '--marcaba': (antes ?? tarea).virtual / EN_MS,
    '--marca': virtual / EN_MS,
    '--pedia': (antes ?? tarea).plazo / EN_MS,
    '--pide': plazo / EN_MS,
  };
  return (
    <div
      className="arb-reloj"
      data-tinte={tinteDe(estado, nombre)}
      style={estilo}
      {...pieza(idDeReloj(tarea))}
    >
      <span className="arb-cuenta">
        <b>{nombre}</b> <span data-valor>{conUno(virtual / EN_MS)}</span>
        <small>{deNice(nice)}</small>
      </span>
      <span className="arb-barra">
        {reloj.map(({ desde, hasta, peso }) => {
          const tramo: Medidas = {
            ...enElTiempo({ desde: desde / EN_MS, hasta: hasta / EN_MS }),
            '--raya': peso === null ? 0 : (cada * PESO_DE_CERO) / peso,
          };
          return (
            <i key={desde} className="arb-tramo" data-puesto={peso === null ? '' : undefined} style={tramo} />
          );
        })}
      </span>
      {conPlazo && <i className="arb-pedido" />}
      <i className="arb-marca" />
    </div>
  );
}

/* — El procesador ————————————————————————————————————————————————————————— */

function Procesador({
  estado,
  pieza,
  escala,
  enPapel,
}: Pick<Tocables, 'estado' | 'pieza'> & { readonly escala: Escala; readonly enPapel: boolean }) {
  const ahora = estado.ahora / EN_MS;
  const ancho = Math.max(escala.ventana, ahora);
  const trozos = trozosDe(estado);
  const zonas = zonasDe(trozos, DEDO / escala.minima);
  return (
    <div className="arb-procesador" {...pieza('procesador')}>
      <p className="arb-titulo">
        <b>Procesador</b> <span>{ahora === 0 ? 'libre' : `van ${enMs(estado.ahora)}`}</span>
      </p>
      <Rollo ancho={ancho}>
        <span className="tiempo-tira">
          {estado.ratos.map((rato, lugar) => {
            const trozo = trozos[lugar] ?? { desde: 0, hasta: 0 };
            const zona = zonas[lugar] ?? trozo;
            const dentro = enElTiempo({ desde: trozo.desde - zona.desde, hasta: trozo.hasta - zona.desde });
            return (
              <span
                key={rato.desde}
                className="tiempo-trozo"
                data-clase={rato.quien === null ? 'parado' : 'corre'}
                data-tinte={tinteDe(estado, rato.quien)}
                style={enElTiempo(zona)}
                {...pieza(idDeRato(rato))}
              >
                <i className="tiempo-bloque" style={dentro} />
                {rato.quien !== null && (
                  <b style={dentro}>
                    <span>{rato.quien}</span>
                  </b>
                )}
              </span>
            );
          })}
        </span>
        <Eje hasta={ancho} salto={enPapel ? saltoEnPapel(ancho) : escala.salto} />
        <i className="tiempo-ahora" />
      </Rollo>
    </div>
  );
}

/* — Todo junto ————————————————————————————————————————————————————————————— */

function Vista(props: Props) {
  const { estado, anterior, sucesos, escena, configuracion, paso, medio, pieza, relacion } = props;
  const { tareas, reglas, ahora } = estado;
  const { real: prevista, virtual } = lasEscalas(escena, configuracion);
  const real = escalaDeAhora(estado, prevista);
  const antes = anterior === null ? real : escalaDeAhora(anterior, prevista);
  const lejos = loMasLejos(estado);
  // Si alguien cambia un nice puede llegar más allá de lo previsto: entonces la línea se encoge.
  const linea = lejos > virtual.ventana ? escalaEntera(lejos) : virtual;
  const momentos = momentosDe(estado, anterior, sucesos, linea.ventana);
  const cada = cadaCuantos(linea.ventana, tareas);
  const enPapel = medio === 'papel';
  const sigue = leToca(estado);
  const despiertas = listas(estado);
  const hayMedia = despiertas.length > 0;
  const enReposo = piezas(estado).includes('durmiendo');
  const medidas: Medidas = {
    ...tramosDe(momentos),
    '--corre': `clamp(0, (var(--parte) - ${String(SALE)}) / ${String(CORRE_HASTA - SALE)}, 1)`,
    '--antes': (anterior?.ahora ?? ahora) / EN_MS,
    '--ahora': ahora / EN_MS,
    '--este-paso': paso,
    '--minima': enPapel
      ? 0
      : `calc(${String(antes.minima)} + ${String(real.minima - antes.minima)} * var(--parte))`,
    '--ventana': enPapel ? Math.max(real.ventana, ahora / EN_MS) : real.ventana,
    '--ventana-virtual': linea.ventana,
    '--pisos': pisosComoMucho(tareas.length),
    '--cuantas': tareas.length,
    '--media-antes': mediaEnMs(anterior ?? estado),
    '--media': mediaEnMs(estado),
  };
  return (
    <div className="tiempo arb banco__desliza" data-reparto={reglas.reparto} style={medidas}>
      <Procesador estado={estado} pieza={pieza} escala={real} enPapel={enPapel} />
      <div className="arb-copa" {...pieza('arbol')}>
        <p className="arb-al-lado">
          <b>Árbol</b> <small>{reglas.reparto === 'cfs' ? 'por tiempo virtual' : 'por plazo'}</small>
        </p>
        {tareas.map((tarea) => (
          <Rama key={tarea.nombre} tarea={tarea} momentos={momentos} relacion={relacion} />
        ))}
        {tareas.map((tarea, lugar) => (
          <Nodo
            key={tarea.nombre}
            {...{ tarea, momentos, pieza, relacion }}
            carril={lugar}
            toca={tarea === sigue}
            espera={
              reglas.reparto === 'eevdf' && tarea.despierta === null && !puedeElegirse(despiertas, tarea)
            }
          />
        ))}
      </div>
      <div className="arb-medio">
        {enReposo && (
          <p className="arb-durmiendo" {...pieza('durmiendo')}>
            duermen <b data-valor>{tareas.length - despiertas.length}</b>
          </p>
        )}
        <p className="arb-media" data-nadie={hayMedia ? undefined : ''} {...pieza('media')}>
          media <b data-valor>{enMs(mediaEnMs(estado) * EN_MS)}</b>
        </p>
      </div>
      <div className="arb-relojes" {...pieza('relojes')}>
        {tareas.map((tarea) => (
          <Reloj
            key={tarea.nombre}
            tarea={tarea}
            antes={anterior?.tareas.find(({ nombre }) => nombre === tarea.nombre)}
            momentos={momentos}
            estado={estado}
            cada={cada}
            pieza={pieza}
          />
        ))}
        <small className="arb-clave">{`raya: ${conUno(cada)} ms`}</small>
        <span className="arb-eje" aria-hidden>
          {/* El último va en el borde, y no cabría. */}
          {numerosDelEje(linea.ventana, linea.salto)
            .filter((numero) => numero < linea.ventana)
            .map((numero) => (
              <i key={numero} style={enElInstante(numero)}>
                {numero}
              </i>
            ))}
        </span>
        {hayMedia && <i className="arb-hilo-de-la-media" />}
      </div>
      <i className="arb-ranura" />
    </div>
  );
}

/* — Lo que se puede cambiar ————————————————————————————————————————————————— */

const enMilisegundos = (ms: number): string => `${conUno(ms)} ms`;
const conCfs = ({ reparto }: Configuracion): boolean => reparto === 'cfs';
const SALTO_DE_NICE = 5;

/** Cambiar el nice de la que va a correr. Con las demás se hace cuando les toca. */
function acciones(estado: Estado): readonly Accion[] {
  const sigue = leToca(estado);
  if (sigue === undefined) return [];
  return [-SALTO_DE_NICE, SALTO_DE_NICE]
    .map((cambio) => Math.min(19, Math.max(-20, sigue.nice + cambio)))
    .filter((valor) => valor !== sigue.nice)
    .map((valor) => ({ tipo: 'nice', quien: sigue.nombre, valor }));
}

export default registrarVista(mesaDelTiempoVirtual, {
  Vista,
  acciones,
  // Seis tareas piden la página para ellas, y la frase que las presenta va en la de enfrente.
  altoFijo: true,
  ajustes: [
    {
      clase: 'elegir',
      id: 'reparto',
      rotulo: 'La regla',
      opciones: [
        { valor: 'cfs', rotulo: 'CFS' },
        { valor: 'eevdf', rotulo: 'EEVDF' },
      ],
      leer: ({ reparto }) => reparto,
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        reparto: valor === 'cfs' ? 'cfs' : 'eevdf',
      }),
    },
    {
      clase: 'texto',
      id: 'tareas',
      rotulo: 'Las tareas',
      ayuda: `Una por renglón, hasta ${String(COMO_MUCHO)}: letra, nice de ${conSigno(-20)} a ${conSigno(19)} y la porción que pide. Si duerme a ratos, «corre 0,5 y duerme 8». Si empieza dormida, «despierta 10».`,
      renglones: 4,
      leer: ({ tareas }) => escribirTareas(tareas),
      poner: (configuracion, escrito) => {
        const tareas = leerTareas(escrito);
        return 'error' in tareas ? tareas : { ...configuracion, tareas };
      },
    },
    {
      clase: 'numero',
      id: 'latencia',
      rotulo: 'En cuánto corren todas',
      minimo: 4,
      maximo: 48,
      salto: 4,
      escribir: enMilisegundos,
      disponible: conCfs,
      leer: ({ latencia }) => latencia,
      poner: (configuracion, latencia) => ({ ...configuracion, latencia }),
    },
    {
      clase: 'numero',
      id: 'minima',
      rotulo: 'Lo mínimo que corre cada una',
      minimo: 1,
      maximo: 12,
      escribir: enMilisegundos,
      disponible: conCfs,
      leer: ({ minima }) => minima,
      poner: (configuracion, minima) => ({ ...configuracion, minima }),
    },
    {
      clase: 'elegir',
      id: 'al-despertar',
      rotulo: 'Con qué reloj despierta',
      opciones: [
        { valor: 'con-margen', rotulo: 'Un poco por detrás' },
        { valor: 'el-suyo', rotulo: 'El que tenía' },
      ],
      disponible: conCfs,
      leer: ({ alDespertar }) => alDespertar,
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        alDespertar: valor === 'el-suyo' ? 'el-suyo' : 'con-margen',
      }),
    },
  ],
});
