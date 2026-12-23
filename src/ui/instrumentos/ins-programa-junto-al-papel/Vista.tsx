/**
 * El programa impreso y, a su lado, la hoja en la que se hace la misma cuenta a mano. Debajo está la memoria: una
 * hoja de papel por cada función en marcha. La que trabaja va debajo de la que espera, y se ven las dos enteras.
 */
import { useId, useRef } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactElement } from 'react';
import { loQueToca, mostrar } from '#dominio/instrumentos/ins-programa-junto-al-papel/maquina.ts';
import type { Casilla, Llamada, Objeto } from '#dominio/instrumentos/ins-programa-junto-al-papel/maquina.ts';
import { mesaDelPrograma } from '#dominio/instrumentos/ins-programa-junto-al-papel/instrumento.ts';
import { programaDe } from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import type { Fila } from '#dominio/instrumentos/ins-programa-junto-al-papel/motor.ts';
import { useEfectoDeDibujo } from '../../laboratorio/Lienzos.tsx';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { ANCHO_DE_LEJOS, alPulsar, asomar, caminoDelHilo, deLejos, seguir } from './geometria.ts';
import type { Caja } from './geometria.ts';
import { bloqueDe, dondeEsperan, dondeSeNombra, marcaDe, renglonesDe, trocear } from './listado.ts';
import type { Marca, Renglon } from './listado.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelPrograma>;
type Medidas<Nombre extends `--${string}`> = CSSProperties & Readonly<Record<Nombre, number>>;

const LETRAS = ['A', 'B', 'C', 'D'];
const FILAS_DE_LA_HOJA = Array.from({ length: 10 }, (_, t) => t);
const LETRAS_DE_LA_FILA = 11;

/** Una variable y todo lo que tiene dentro. */
function losSuyos({ objetos }: Props['estado']['maquina'], id: string): readonly string[] {
  const entera = `llamada-${id}`;
  const objeto = objetos[id];
  if (objeto?.tipo.clase !== 'array') return [entera];
  const { de, cuantos } = objeto.tipo;
  const miembros = de.clase === 'struct' ? de.miembros : [];
  return [
    entera,
    ...Array.from({ length: cuantos }, (_, cual) => `${entera}/${cual}`).flatMap((parte) => [
      parte,
      ...miembros.map((miembro) => `${parte}/${miembro}`),
    ]),
  ];
}

const numerado = (numero: number): Medidas<'--linea'> => ({ '--linea': numero });

// — El programa ————————————————————————————————————————————————————————————————

/** Un renglón, con cada color en su trozo. Lo que no lleva color se queda en texto suelto. */
function imprimir(
  { numero, sangria, texto }: Renglon,
  tramo: Marca['tramo'] = null,
  /** La variable que se está mirando, si aquí se la nombra. */
  nombre: string | null = null,
): ReactElement {
  const medidas: Medidas<'--linea' | '--sangria'> = { '--linea': numero, '--sangria': sangria };
  return (
    <span key={numero} className="junto__renglon" data-numero={numero} style={medidas}>
      {trocear(texto, tramo, nombre).map((trozo, lugar) =>
        trozo.clase === null && !trozo.toca && !trozo.mirada ? (
          trozo.texto
        ) : (
          <span
            key={lugar}
            data-clase={trozo.clase ?? undefined}
            data-toca={trozo.toca ? '' : undefined}
            data-mirada={trozo.mirada ? '' : undefined}
          >
            {trozo.texto}
          </span>
        ),
      )}
    </span>
  );
}

const sinMarcas = new WeakMap<Renglon, ReactElement>();

/** Un renglón al que no le pasa nada. Es siempre el mismo elemento, y React ni lo mira: de uno a otro paso cambian dos. */
function comoSiempre(renglon: Renglon): ReactElement {
  const hecho = sinMarcas.get(renglon) ?? imprimir(renglon);
  sinMarcas.set(renglon, hecho);
  return hecho;
}

const franja = (elemento: HTMLElement | null | undefined) => {
  const arriba = elemento?.offsetTop ?? 0;
  return { arriba, abajo: arriba + (elemento?.offsetHeight ?? 0) };
};

/** Lo que se corre con el dedo también se corre con el teclado. Si no hay nada que correr, el foco no se para ahí. */
const dejarCorrer = (hoja: HTMLElement): void => {
  hoja.tabIndex = hoja.scrollHeight > hoja.clientHeight + 1 ? 0 : -1;
};

/** Las flechas mueven la hoja que tiene el foco y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLElement>): void => {
  if (evento.target === evento.currentTarget && /^(?:Arrow(?:Up|Down)|Home|End|Page)/u.test(evento.key))
    evento.stopPropagation();
};

/** La variable que el lector está mirando, o de la que mira una parte, y de qué función es. */
function variableMirada({ maquina }: Props['estado'], pieza: Props['pieza']) {
  const seMira = (id: string): boolean => {
    const suya = pieza(id);
    return suya['data-elegida'] !== undefined || suya['data-senalada'] !== undefined;
  };
  for (const { funcion, objetos } of maquina.llamadas)
    for (const id of objetos) {
      const nombre = maquina.objetos[id]?.nombre;
      if (nombre !== undefined && losSuyos(maquina, id).some(seMira)) return { funcion, nombre };
    }
  return null;
}

function Listado({ estado, sucesos, pieza, medio }: Props) {
  const renglones = renglonesDe(estado);
  const marca = marcaDe(estado);
  const { desde, codigo, hasta } = bloqueDe(renglones, marca.numero);
  const esperan = dondeEsperan(estado);
  const respuesta = sucesos.findLast((suceso) => suceso.clase === 'mira');
  const mirada = variableMirada(estado, pieza);
  const nombran = mirada === null ? [] : dondeSeNombra(renglones, mirada.funcion, mirada.nombre);
  const ventana = useRef<HTMLDivElement>(null);
  const mapa = useRef<HTMLButtonElement>(null);

  const contarLoQueSeVe = (): void => {
    const hoja = ventana.current;
    if (hoja === null || mapa.current === null) return;
    mapa.current.style.setProperty('--visto', String(hoja.scrollTop / hoja.scrollHeight));
    mapa.current.style.setProperty('--se-ve', String(hoja.clientHeight / hoja.scrollHeight));
  };
  useEfectoDeDibujo(() => {
    const hoja = ventana.current;
    if (hoja === null) return;
    const renglon = (cual: number) =>
      franja(hoja.querySelector<HTMLElement>(`.junto__renglon[data-numero="${cual}"]`));
    const colocar = (): void => {
      const { abajo } = renglon(hasta);
      const bloques = [desde, codigo].map((cual) => ({ arriba: renglon(cual).arriba, abajo }));
      const alto = Number.parseFloat(getComputedStyle(hoja).lineHeight);
      // La marca es algo más alta que su renglón, y es lo que se tiene que ver.
      const senal = franja(hoja.querySelector<HTMLElement>('.junto__marca'));
      hoja.scrollTop = asomar(bloques, senal, hoja.clientHeight, alto);
      dejarCorrer(hoja);
      contarLoQueSeVe();
    };
    colocar();
    // Con otra letra o en otra página caben otros renglones.
    const vigia = new ResizeObserver(colocar);
    vigia.observe(hoja);
    return () => {
      vigia.disconnect();
    };
  }, [renglones, desde, codigo, hasta, marca.numero]);

  const llevarHasta = ({ currentTarget, clientY }: PointerEvent<HTMLElement>): void => {
    const hoja = ventana.current;
    if (hoja === null) return;
    const { top, height } = currentTarget.getBoundingClientRect();
    hoja.scrollTop = alPulsar(clientY - top, height) * (hoja.scrollHeight - hoja.clientHeight);
  };
  /** Sin dedo no hay altura a la que ir: cada pulsación pasa a la función siguiente. */
  const pasarALaSiguiente = (): void => {
    const hoja = ventana.current;
    if (hoja === null) return;
    const sitios = renglones
      .filter(({ sangria, texto }) => sangria === 0 && texto.endsWith(') {'))
      .map(({ numero }) => hoja.querySelector<HTMLElement>(`[data-numero="${numero}"]`)?.offsetTop ?? 0);
    hoja.scrollTop = sitios.find((sitio) => sitio > hoja.scrollTop + 1) ?? sitios[0] ?? 0;
  };

  const enPapel = medio === 'papel';
  const deLejosSeVe = (
    <>
      <svg
        viewBox={`-1 0 ${ANCHO_DE_LEJOS + 2} ${renglones.length}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d={deLejos(renglones)} />
      </svg>
      <i className="junto__visto" />
      {[
        ...nombran.map((numero) => ({ numero, clase: 'nombra' })),
        ...esperan.map((numero) => ({ numero, clase: 'espera' })),
        { numero: marca.numero, clase: 'toca' },
      ].map(({ numero, clase }) => (
        <i
          key={`${clase} ${numero}`}
          className="junto__aqui"
          data-clase={clase}
          style={{ insetBlockStart: `${((numero - 0.5) / renglones.length) * 100}%` }}
        />
      ))}
    </>
  );
  const aLaVista = enPapel ? renglones.slice(desde - 1, hasta) : renglones;
  return (
    <div className="junto__programa">
      <div
        ref={ventana}
        className="junto__ventana banco__desliza"
        role={enPapel ? undefined : 'group'}
        aria-label={enPapel ? undefined : 'El programa entero'}
        tabIndex={enPapel ? undefined : 0}
        onScroll={contarLoQueSeVe}
        onKeyDown={conSusFlechas}
      >
        <div className="junto__texto" style={numerado(enPapel ? desde : 1)}>
          <Senal marca={marca} pieza={pieza} />
          {esperan
            .filter((numero) => !enPapel || (numero >= desde && numero <= hasta))
            .map((numero) => (
              <span key={numero} className="junto__espera" style={numerado(numero)} aria-hidden="true" />
            ))}
          {aLaVista.map((renglon) => {
            const nombrada = nombran.includes(renglon.numero) ? (mirada?.nombre ?? null) : null;
            const tramo = renglon.numero === marca.numero ? marca.tramo : null;
            return tramo === null && nombrada === null
              ? comoSiempre(renglon)
              : imprimir(renglon, tramo, nombrada);
          })}
          {respuesta !== undefined &&
            (!enPapel || (respuesta.linea >= desde && respuesta.linea <= hasta)) && (
              <span className="junto__respuesta" style={numerado(respuesta.linea)}>
                {respuesta.cierto ? 'sí' : 'no'}
              </span>
            )}
        </div>
      </div>
      {enPapel ? (
        <div className="junto__mapa">{deLejosSeVe}</div>
      ) : (
        <button
          ref={mapa}
          type="button"
          className="junto__mapa"
          aria-label="Ver otra función del programa"
          onPointerDown={(evento) => {
            if (evento.button !== 0) return;
            evento.preventDefault();
            evento.currentTarget.setPointerCapture(evento.pointerId);
            llevarHasta(evento);
          }}
          onPointerMove={(evento) => {
            if (evento.currentTarget.hasPointerCapture(evento.pointerId)) llevarHasta(evento);
          }}
          onClick={({ detail }) => {
            if (detail === 0) pasarALaSiguiente();
          }}
        >
          {deLejosSeVe}
        </button>
      )}
    </div>
  );
}

/**
 * La marca que va de línea en línea. Lo que se toca es la pestaña del margen, y de ella sale la raya de rotulador que
 * va por debajo de las letras.
 */
function Senal({ marca: { numero, clase }, pieza }: Pick<Props, 'pieza'> & { readonly marca: Marca }) {
  return <span className="junto__marca" data-clase={clase} style={numerado(numero)} {...pieza('linea')} />;
}

// — La hoja y la pantalla ——————————————————————————————————————————————————————

/** Lo que hay en la fila, con la letra de A en su tinta. */
function Dibujada({ fila: { dibujo, particulas } }: { readonly fila: Fila }) {
  const deA = particulas[0]?.x ?? -1;
  return (
    <span>
      {dibujo.slice(0, deA)}
      <b>{dibujo.slice(deA, deA + 1)}</b>
      {dibujo.slice(deA + 1)}
    </span>
  );
}

function Hoja({ estado: { hoja }, pieza, medio }: Props) {
  const filas = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const papel = filas.current;
    if (papel === null) return;
    const colocar = (): void => {
      const ultima = papel.children.item(Math.max(0, hoja.length - 1));
      if (ultima instanceof HTMLElement)
        papel.scrollTop = seguir(papel.scrollTop, franja(ultima), papel.clientHeight);
      dejarCorrer(papel);
    };
    colocar();
    const vigia = new ResizeObserver(colocar);
    vigia.observe(papel);
    return () => {
      vigia.disconnect();
    };
  }, [hoja.length]);
  return (
    <div className="junto__hoja" {...pieza('hoja')}>
      <div
        ref={filas}
        className="junto__filas banco__desliza"
        role={medio === 'papel' ? undefined : 'group'}
        tabIndex={medio === 'papel' ? undefined : 0}
        aria-label={medio === 'papel' ? undefined : 'Las filas de la hoja'}
        onKeyDown={conSusFlechas}
      >
        {FILAS_DE_LA_HOJA.map((t) => {
          const fila = hoja[t];
          return fila === undefined ? (
            <div key={t} className="junto__fila" data-en-blanco="">
              <i>{t}</i>
            </div>
          ) : (
            <div key={t} className="junto__fila" {...pieza(`hoja/${t}`)}>
              <i>{t}</i>
              <Dibujada fila={fila} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Salida({ estado: { maquina }, pieza }: Props) {
  const ultima = maquina.escrito.split('\n').findLast((una) => una !== '');
  return (
    <p className="junto__salida" {...pieza('salida')}>
      {ultima === undefined ? <em>Todavía no ha escrito nada.</em> : <span data-valor>{ultima}</span>}
    </p>
  );
}

// — La memoria —————————————————————————————————————————————————————————————————

/** Un `char` se ve como la letra que es, sin las comillas con las que se escribe en el programa. */
const letraDe = (casilla: Casilla | undefined): string => {
  if (typeof casilla !== 'number') return '';
  return casilla === 0 ? String.raw`\0` : String.fromCharCode(casilla);
};

const numeroDe = (casilla: Casilla | undefined): string =>
  typeof casilla === 'number' ? String(casilla) : '';

function Dato({
  id,
  nombre,
  valor,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly id: string;
  readonly nombre: string;
  /** Vacío si la variable existe y todavía no tiene valor. */
  readonly valor: string;
}) {
  return (
    <span className="junto__dato" data-vacia={valor === '' ? '' : undefined} {...pieza(id)}>
      <i>{nombre}</i>
      <b data-valor>{valor === '' ? '?' : valor}</b>
    </span>
  );
}

const esSuelta = ({ tipo }: Objeto): boolean => tipo.clase !== 'array';

function Funcion({
  llamada,
  espera,
  estado,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly llamada: Llamada; readonly espera: boolean }) {
  const { objetos } = estado.maquina;
  const suyos = llamada.objetos.flatMap((clave) => {
    const objeto = objetos[clave];
    return objeto === undefined ? [] : [{ id: `llamada-${clave}`, objeto }];
  });
  const varias = suyos.filter(({ objeto }) => !esSuelta(objeto));
  const caja = varias.find(({ objeto }) => objeto.nombre === 'caja');
  const fila = varias.find(({ objeto }) => objeto.nombre === 'fila');
  const { devuelto, orden } = llamada;
  const laQueVuelve = programaDe(estado).funciones[llamada.funcion]?.ordenes[orden - 1];
  return (
    <div
      className="junto__funcion"
      data-funcion={llamada.funcion === 'main' ? 'main' : 'otra'}
      data-espera={espera ? '' : undefined}
      {...pieza(`llamada-${llamada.id}`)}
    >
      <strong className="junto__quien">{llamada.funcion}</strong>
      <div className="junto__sueltas">
        {suyos
          .filter(({ objeto }) => esSuelta(objeto))
          .map(({ id, objeto: { nombre, tipo, casillas } }) => {
            const [valor = 'sin-valor'] = casillas;
            const escrito = valor === 'sin-valor' ? '' : mostrar(objetos, tipo, valor);
            return <Dato key={id} id={id} nombre={nombre} valor={escrito} pieza={pieza} />;
          })}
        {devuelto !== null && (
          <span className="junto__devuelto">
            <i>{laQueVuelve?.clase === 'llama' ? `${laQueVuelve.llamada.funcion}()` : ''}</i>
            <b data-valor>{mostrar(objetos, devuelto.tipo, devuelto.valor)}</b>
          </span>
        )}
      </div>
      {caja !== undefined && (
        <div className="junto__caja" {...pieza(caja.id)}>
          <strong>caja</strong>
          {LETRAS.map((letra, cual) => (
            <span key={letra} className="junto__particula" data-de={letra} {...pieza(`${caja.id}/${cual}`)}>
              <span className="junto__cual">
                <strong>{letra}</strong>
                <i>{cual}</i>
              </span>
              {['x', 'v'].map((miembro, lugar) => (
                <Dato
                  key={miembro}
                  id={`${caja.id}/${cual}/${miembro}`}
                  nombre={miembro}
                  valor={numeroDe(caja.objeto.casillas[2 * cual + lugar])}
                  pieza={pieza}
                />
              ))}
            </span>
          ))}
        </div>
      )}
      {fila !== undefined && (
        <div className="junto__letras" {...pieza(fila.id)}>
          <strong>fila</strong>
          {Array.from({ length: LETRAS_DE_LA_FILA }, (_, cual) => (
            <Dato
              key={cual}
              id={`${fila.id}/${cual}`}
              nombre={String(cual)}
              valor={letraDe(fila.objeto.casillas[cual])}
              pieza={pieza}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Los punteros que hay en la memoria y lo que señala cada uno. */
function punterosDe({ maquina: { llamadas, objetos, codigo } }: Props['estado']): readonly string[] {
  if (codigo !== null) return [];
  return llamadas.flatMap(({ objetos: suyos }) =>
    suyos.filter((id) => objetos[id]?.tipo.clase === 'puntero').map((id) => `llamada-${id}`),
  );
}

function Memoria(props: Props) {
  const { estado, anterior, paso, pieza, relacion } = props;
  const { llamadas, codigo } = estado.maquina;
  const memoria = useRef<HTMLDivElement>(null);
  const punta = useId();
  const hilos = punterosDe(estado).flatMap((desde) =>
    (mesaDelPrograma.motor.examinar(estado, desde)?.relaciones ?? []).map(({ hacia }) => ({ desde, hacia })),
  );
  const deAntes = anterior === null ? null : punterosDe(anterior);

  useEfectoDeDibujo(() => {
    const papel = memoria.current;
    if (papel === null) return;
    const colocar = (): void => {
      // Lo que acaba de cambiar tiene que verse, aunque la memoria no quepa entera. Si no, la función que trabaja.
      const cambiada =
        [...papel.querySelectorAll('[data-cambiada]')].findLast(
          (una) => una.querySelector('[data-pieza]') === null,
        ) ?? papel.querySelector('[data-funcion="otra"]');
      const origen = papel.getBoundingClientRect();
      const cajaDe = (elemento: Element): Caja => {
        const { x, y, width: ancho, height: alto } = elemento.getBoundingClientRect();
        return { x: x - origen.x, y: y - origen.y + papel.scrollTop, ancho, alto };
      };
      if (cambiada !== null) {
        const { y, alto } = cajaDe(cambiada);
        papel.scrollTop = seguir(papel.scrollTop, { arriba: y - 6, abajo: y + alto + 6 }, papel.clientHeight);
      }
      dejarCorrer(papel);
      const enLaMemoria = (id: string): Element | null =>
        papel.querySelector(`[data-pieza="${CSS.escape(id)}"]`);
      const [caja, hoja] = [enLaMemoria('llamada-1/caja'), enLaMemoria('llamada-1')];
      const trazos = papel.querySelectorAll<SVGPathElement>('.junto__hilos > [data-relacion]');
      trazos.forEach((trazo, cual) => {
        const desde = enLaMemoria(trazo.dataset['desde'] ?? '');
        const hasta = enLaMemoria(trazo.dataset['hacia'] ?? '');
        if (desde === null || hasta === null || caja === null || hoja === null) return;
        trazo.setAttribute(
          'd',
          caminoDelHilo({
            desde: cajaDe(desde),
            hasta: cajaDe(hasta),
            caja: cajaDe(caja),
            hoja: cajaDe(hoja),
            cual,
          }),
        );
      });
    };
    colocar();
    const vigia = new ResizeObserver(colocar);
    vigia.observe(papel);
    return () => {
      vigia.disconnect();
    };
  }, [estado]);

  return (
    <div
      ref={memoria}
      className="junto__memoria banco__desliza"
      role={props.medio === 'papel' ? undefined : 'group'}
      tabIndex={props.medio === 'papel' ? undefined : 0}
      aria-label={props.medio === 'papel' ? undefined : 'La memoria del programa'}
      onKeyDown={conSusFlechas}
    >
      {codigo === null ? (
        llamadas.map((llamada, lugar) => (
          <Funcion
            key={llamada.id}
            llamada={llamada}
            espera={lugar < llamadas.length - 1}
            estado={estado}
            pieza={pieza}
          />
        ))
      ) : (
        <p className="junto__nada">
          <em>{`main ha devuelto ${codigo} y el programa ha terminado. De sus variables no queda ninguna.`}</em>
        </p>
      )}
      <svg className="junto__hilos" aria-hidden="true">
        <marker
          id={punta}
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="4.5"
          markerHeight="4.5"
          orient="auto"
        >
          <path d="M0 0 8 4 0 8z" />
        </marker>
        {/* Lo que se imprime no se mide, y sin medir no se sabe por dónde va un hilo. Su valor ya dice adónde lleva. */}
        {(props.medio === 'papel' ? [] : hilos).map(({ desde, hacia }) => {
          // El que acaba de aparecer se tiende mientras dura el paso.
          const nuevo = deAntes !== null && !deAntes.includes(desde);
          const medidas: Medidas<'--desde'> = { '--desde': nuevo ? paso - 1 : -1 };
          return (
            <path
              key={desde}
              // Hasta que se mide el dibujo no va a ningún sitio.
              d="M0 0"
              pathLength={1}
              markerEnd={`url(#${punta})`}
              style={medidas}
              {...relacion(desde, hacia)}
            />
          );
        })}
      </svg>
    </div>
  );
}

function Vista(props: Props) {
  return (
    <div className="junto" data-en-papel={props.medio === 'papel' ? '' : undefined}>
      <Listado {...props} />
      <Hoja {...props} />
      <Memoria {...props} />
      <Salida {...props} />
    </div>
  );
}

export default registrarVista(mesaDelPrograma, {
  Vista,
  altoFijo: true,
  viajes: viajesDe,
  acciones: (estado) => {
    const toca = loQueToca(programaDe(estado), estado.maquina);
    if (toca === null) return [];
    return [
      ...(toca.orden.bucle === null || estado.ritmo === 'vuelta' ? [] : [{ tipo: 'vuelta' } as const]),
      ...(estado.maquina.llamadas.length > 1 ? [{ tipo: 'salir' } as const] : []),
    ];
  },
});
