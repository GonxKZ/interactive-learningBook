/**
 * La arena sobre papel cuadriculado: cada renglón son 64 KiB de direcciones y cada casilla, una página. Las
 * direcciones reservadas están ahí desde el principio, plegadas; al comprometerlas se despliegan, y el marco es la
 * ficha de papel que cae en una casilla la primera vez que se escribe en ella.
 */
import { useRef } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { mesaDeLaArena } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import type { Accion, Objeto } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import {
  PAGINA,
  PAGINAS_POR_TRAMO,
  RESERVA,
  TRAMO,
  TRAMOS,
  bytes,
  cifra,
} from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/medidas.ts';
import { useEfectoDeDibujo } from '../../laboratorio/Lienzos.tsx';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { asomar, dondeHaPasado, loQueMide, nombresEn, parteDe, puntoEn, trozosDe } from './geometria.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLaArena>;
type Medidas<Nombre extends `--${string}`> = CSSProperties & Readonly<Record<Nombre, number | string>>;

const KIB = 1024;
const enKib = (cuantos: number): string => `${cifra(cuantos / KIB)} KiB`;

/** Las flechas mueven la hoja que tiene el foco y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLElement>): void => {
  if (evento.target === evento.currentTarget && /^(?:Arrow(?:Up|Down)|Home|End|Page)/u.test(evento.key))
    evento.stopPropagation();
};

/** Corre un papel hasta que se vea lo que hay entre dos de sus partes. */
function useQueSeVea(
  buscar: (papel: HTMLElement) => readonly (HTMLElement | null | undefined)[],
  cuando: unknown,
) {
  const papel = useRef<HTMLDivElement>(null);
  const buscarAhora = useRef(buscar);
  useEfectoDeDibujo(() => {
    buscarAhora.current = buscar;
  });
  useEfectoDeDibujo(() => {
    const suyo = papel.current;
    if (suyo === null) return;
    const colocar = (): void => {
      const partes = buscarAhora.current(suyo).filter((parte) => parte !== null && parte !== undefined);
      const [primera, ultima] = [partes[0], partes.at(-1)];
      const origen = suyo.getBoundingClientRect().top - suyo.scrollTop;
      if (primera !== undefined && ultima !== undefined) {
        const arriba = primera.getBoundingClientRect().top - origen - 4;
        const abajo = ultima.getBoundingClientRect().bottom - origen + 4;
        suyo.scrollTop = asomar(suyo.scrollTop, { arriba, abajo }, suyo.clientHeight);
      }
      suyo.tabIndex = suyo.scrollHeight > suyo.clientHeight + 1 ? 0 : -1;
    };
    colocar();
    const vigia = new ResizeObserver(colocar);
    vigia.observe(suyo);
    return () => {
      vigia.disconnect();
    };
  }, [cuando]);
  return papel;
}

/** Las tres medidas, cada una en su tira y las tres a la misma escala: la tira entera es toda la reserva. */
function Medidas({ estado: { avance, comprometido, conMarco }, pieza }: Props) {
  const tiras = [
    { id: 'avance', nombre: 'avance', mide: avance, valor: bytes(avance) },
    { id: 'comprometido', nombre: 'comprometido', mide: comprometido, valor: enKib(comprometido) },
    {
      id: 'residente',
      nombre: 'residente',
      mide: conMarco.length * PAGINA,
      valor: enKib(conMarco.length * PAGINA),
    },
  ];
  return (
    <div className="arena__medidas">
      {tiras.map(({ id, nombre, mide, valor }) => {
        const medida: Medidas<'--parte'> = { '--parte': `${parteDe(mide)}%` };
        return (
          <div
            key={id}
            className="arena__medida"
            data-cual={id}
            data-nada={mide === 0 ? '' : undefined}
            {...pieza(id)}
          >
            <span>{nombre}</span>
            <i style={medida} />
            <b data-valor>{valor}</b>
          </div>
        );
      })}
    </div>
  );
}

/** Los objetos, una papeleta detrás de otra. Entre dos está escrito el byte donde acaba una y empieza la otra. */
function Objetos({ estado: { objetos, avance, marca }, pieza }: Props) {
  const papel = useQueSeVea((suyo) => [suyo.querySelector<HTMLElement>('[data-ultima]')], objetos);
  const laMarca = (
    <span
      key="marca"
      className="arena__marca"
      data-puesta={marca === null ? undefined : ''}
      {...pieza('marca')}
    >
      <span>marca</span>
      <b data-valor>{marca === null ? '–' : cifra(marca)}</b>
    </span>
  );
  // Una pieza sin partes es un botón, y dentro de un botón no se llega a nada: sin objetos, la marca va a su lado.
  const dentro = marca !== null && objetos.length > 0;
  const conMarcaDelante = ({ inicio }: Objeto): boolean => inicio === marca;
  const papeletas: ReactNode[] = objetos.flatMap((objeto) => [
    ...(conMarcaDelante(objeto) ? [laMarca] : []),
    <span
      key={objeto.letra}
      className="arena__objeto"
      data-escrito={objeto.escrito ? '' : undefined}
      {...pieza(`objeto-${objeto.letra}`)}
    >
      <strong>{objeto.letra}</strong>
      <span>{loQueMide(objeto.pedido)}</span>
      <small>{cifra(objeto.inicio)}</small>
    </span>,
  ]);
  return (
    <div className="arena__fila">
      <div
        ref={papel}
        className="arena__objetos banco__desliza"
        onKeyDown={conSusFlechas}
        {...pieza('objetos')}
      >
        {papeletas}
        {dentro && !objetos.some(conMarcaDelante) && laMarca}
        <span className="arena__siguiente" data-ultima="">
          <span>{avance === RESERVA ? 'no cabe más' : 'el siguiente'}</span>
          <small>{cifra(avance)}</small>
        </span>
      </div>
      {!dentro && laMarca}
    </div>
  );
}

/** El objeto que el lector tiene elegido o señala, para encender las páginas en las que está. */
const objetoMirado = ({ estado: { objetos }, pieza }: Props): Objeto | null =>
  objetos.find(({ letra }) => {
    const suya = pieza(`objeto-${letra}`);
    return suya['data-elegida'] !== undefined || suya['data-senalada'] !== undefined;
  }) ?? null;

function Pagina({
  numero,
  estado: { objetos, conMarco, avance, marca },
  mirado,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly numero: number; readonly mirado: Objeto | null }) {
  const trozos = trozosDe(objetos, numero);
  const [enElAvance, enLaMarca] = [puntoEn(avance, numero), puntoEn(marca, numero)];
  const suya = mirado !== null && trozos.some(({ letra }) => letra === mirado.letra);
  return (
    <span
      className="arena__pagina"
      data-numero={numero}
      data-con-marco={conMarco.includes(numero) ? '' : undefined}
      data-suya={suya ? '' : undefined}
      {...pieza(`pagina-${numero}`)}
    >
      {trozos.length > 0 && <span className="arena__quien">{nombresEn(trozos)}</span>}
      {trozos.map(({ letra, desde, hasta }) => (
        <i
          key={letra}
          style={{ insetInlineStart: `${desde * 100}%`, inlineSize: `${(hasta - desde) * 100}%` }}
        />
      ))}
      {enLaMarca !== null && (
        <i className="arena__senal" data-cual="marca" style={{ insetInlineStart: `${enLaMarca * 100}%` }} />
      )}
      {enElAvance !== null && (
        <i className="arena__senal" data-cual="avance" style={{ insetInlineStart: `${enElAvance * 100}%` }} />
      )}
    </span>
  );
}

function Reserva(props: Props) {
  const { estado, sucesos, pieza } = props;
  const { comprometido } = estado;
  const [primera, ultima] = dondeHaPasado(sucesos, estado);
  const papel = useQueSeVea(
    (suyo) =>
      [primera, ultima].map(
        (numero) =>
          suyo.querySelector<HTMLElement>(`[data-numero="${numero}"]`) ??
          suyo.querySelector<HTMLElement>(`[data-tramo="${Math.floor(numero / PAGINAS_POR_TRAMO)}"]`),
      ),
    estado,
  );
  const mirado = objetoMirado(props);
  const abiertos = comprometido / TRAMO;
  return (
    <div
      ref={papel}
      className="arena__reserva banco__desliza"
      onKeyDown={conSusFlechas}
      {...pieza('reserva')}
    >
      {Array.from({ length: TRAMOS }, (_, numero) => {
        const abierto = numero < abiertos;
        return (
          <div
            key={numero}
            className="arena__tramo"
            data-tramo={numero}
            data-abierto={abierto ? '' : undefined}
            {...pieza(`tramo-${numero}`)}
          >
            <span className="arena__desde">{`${cifra((numero * TRAMO) / KIB)}${numero === 0 ? ' KiB' : ''}`}</span>
            {abierto ? (
              <div className="arena__paginas">
                {Array.from({ length: PAGINAS_POR_TRAMO }, (_, lugar) => (
                  <Pagina
                    key={lugar}
                    numero={numero * PAGINAS_POR_TRAMO + lugar}
                    estado={estado}
                    mirado={mirado}
                    pieza={pieza}
                  />
                ))}
              </div>
            ) : (
              <span className="arena__plegado">
                {numero === abiertos && (
                  <span>
                    sin permiso<span> para tocarlas</span>
                  </span>
                )}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Lo que se puede pedir de un toque: de lo que cabe en un renglón de texto a media reserva. */
const EN_BLANCO = [16, 100, 5000, 64 * KIB, 512 * KIB];

/** Papeletas en blanco para pedir y lo demás que sabe hacer una arena. */
function Mandos({ estado, actuar }: Pick<Props, 'estado' | 'actuar'>) {
  const { objetos, avance, marca, conMarco } = estado;
  const porEscribir = objetos.findLast(({ escrito }) => !escrito);
  const lista: readonly { readonly dice: string; readonly accion: Accion | null }[] = [
    {
      dice: porEscribir === undefined ? 'escribe' : `escribe ${porEscribir.letra}`,
      accion: porEscribir === undefined ? null : { tipo: 'escribir', letra: porEscribir.letra },
    },
    { dice: 'marca', accion: marca === avance ? null : { tipo: 'marcar' } },
    { dice: 'vuelve', accion: marca === null ? null : { tipo: 'volver' } },
    { dice: 'vacía', accion: avance === 0 ? null : { tipo: 'vaciar' } },
    {
      dice: 'entrega',
      accion: conMarco.some((pagina) => pagina * PAGINA >= avance) ? { tipo: 'entregar' } : null,
    },
  ];
  return (
    <div className="arena__mandos">
      <div className="arena__en-blanco">
        {EN_BLANCO.map((cuantos) => (
          <button
            key={cuantos}
            type="button"
            aria-label={`Pide ${cuantos % KIB === 0 ? loQueMide(cuantos) : bytes(cuantos)}`}
            disabled={actuar === null || avance + cuantos > RESERVA}
            onClick={() => {
              actuar?.({ tipo: 'pedir', bytes: cuantos });
            }}
          >
            <span>pide</span> <b>{loQueMide(cuantos)}</b>
          </button>
        ))}
      </div>
      <div className="arena__ordenes">
        {lista.map(({ dice, accion }) => (
          <button
            key={dice.split(' ')[0]}
            type="button"
            className="toque"
            disabled={actuar === null || accion === null}
            onClick={() => {
              if (accion !== null) actuar?.(accion);
            }}
          >
            {dice}
          </button>
        ))}
      </div>
    </div>
  );
}

function Vista(props: Props) {
  const { escena, medio } = props;
  const conMandos = escena === 'libre' && medio === 'pantalla';
  return (
    <div
      className="arena"
      data-en-papel={medio === 'papel' ? '' : undefined}
      data-con-mandos={conMandos ? '' : undefined}
    >
      <Medidas {...props} />
      <Objetos {...props} />
      <Reserva {...props} />
      {conMandos && <Mandos {...props} />}
    </div>
  );
}

export default registrarVista(mesaDeLaArena, { Vista, viajes: viajesDe });
