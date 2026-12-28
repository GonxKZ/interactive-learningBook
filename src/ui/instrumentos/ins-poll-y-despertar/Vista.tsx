/**
 * Los turnos salen de la cola y los atiende el ejecutor. Si la tarea contesta que todavía no, su despertador se queda
 * colgado del temporizador, y cuando suena pide otro turno. Encima se ve por dónde va cada futuro.
 */
import type { CSSProperties } from 'react';
import { ESPERA, avisos } from '#dominio/instrumentos/ins-poll-y-despertar/ejecutor.ts';
import type { Tarea, Turno } from '#dominio/instrumentos/ins-poll-y-despertar/ejecutor.ts';
import { mesaDelEjecutor } from '#dominio/instrumentos/ins-poll-y-despertar/instrumento.ts';
import { NOMBRES } from '#dominio/instrumentos/ins-poll-y-despertar/nombres.ts';
import {
  examinar,
  idDeDespertador,
  idDeFuturo,
  idDeLinea,
  idDeTemporizador,
  idDeTurno,
} from '#dominio/instrumentos/ins-poll-y-despertar/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';

type Props = PropsDeVista<typeof mesaDelEjecutor>;
type ConPieza = Pick<Props, 'estado' | 'pieza'>;

const con = (medidas: Readonly<Record<`--${string}`, number>>): CSSProperties => medidas;
const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);
const letraDe = (tarea: number): string => NOMBRES[tarea]?.letra ?? '';

/* — Los futuros ————————————————————————————————————————————————————————— */

/** Los tres trozos de `cuece`, separados por su `await`. */
const TROZOS = ['println!', '.await', 'println!'] as const;

/** Cómo está cada trozo: hecho, corriendo, parado en él, o sin llegar todavía. */
function trozosDe({ futuro, haSonado, suena }: Tarea): readonly ('hecho' | 'corre' | 'parado' | null)[] {
  switch (futuro) {
    case 'sin-empezar':
      return [null, null, null];
    case 'corriendo':
      if (haSonado) return ['hecho', 'hecho', 'corre'];
      return suena === null ? ['corre', null, null] : ['hecho', 'corre', null];
    case 'esperando':
      return ['hecho', 'parado', null];
    case 'acabado':
      return ['hecho', 'hecho', 'hecho'];
  }
}

const Futuros = ({ estado, pieza }: ConPieza) => (
  <div className="despertar__futuros">
    <p className="despertar__cabecera" aria-hidden="true">
      <span />
      {TROZOS.map((trozo, lugar) => (
        <code key={lugar}>{trozo}</code>
      ))}
      <code>poll</code>
    </p>
    {estado.tareas.map((tarea, numero) => (
      <div key={numero} className="despertar__futuro" {...pieza(idDeFuturo(numero))}>
        <span>
          <b>{letraDe(numero)}</b> {NOMBRES[numero]?.nombre}
        </span>
        {trozosDe(tarea).map((como, lugar) => (
          <i key={lugar} data-como={como ?? undefined} aria-hidden="true" />
        ))}
        <small data-valor>×{tarea.preguntas}</small>
      </div>
    ))}
  </div>
);

/* — La cola y el ejecutor ———————————————————————————————————————————————————— */

const DeTurno = ({
  turno,
  pieza,
  nuevo = false,
}: Pick<Props, 'pieza'> & { readonly turno: Turno; readonly nuevo?: boolean }) => (
  <span className="despertar__turno" data-nueva={si(nuevo)} {...pieza(idDeTurno(turno))}>
    {letraDe(turno.tarea)}
  </span>
);

function Cola({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  return (
    <div className="despertar__cola" {...pieza('cola')}>
      <span>cola</span>
      <span className="despertar__turnos">
        {estado.cola.map((turno) => (
          <DeTurno
            key={turno.numero}
            turno={turno}
            pieza={pieza}
            nuevo={anterior !== null && turno.numero >= anterior.siguienteTurno}
          />
        ))}
        {estado.cola.length === 0 && <small>vacía</small>}
      </span>
    </div>
  );
}

const Ejecutor = ({ estado, pieza }: ConPieza) => (
  <div className="despertar__ejecutor" {...pieza('ejecutor')}>
    <code>poll</code>
    {estado.atiende === null ? (
      <small>{examinar(estado, 'ejecutor')?.valor}</small>
    ) : (
      <DeTurno turno={estado.atiende} pieza={pieza} />
    )}
  </div>
);

/* — El tiempo ———————————————————————————————————————————————————————————— */

/** Una campanilla, de las de mostrador. */
const Campanilla = () => (
  <svg viewBox="0 0 14 12" aria-hidden="true">
    <path d="M1 9.5h12M2.4 9.3a4.6 4.6 0 0 1 9.2 0zM7 4.6V2.6M5.6 2.4h2.8" />
  </svg>
);

function Temporizador({
  tarea,
  numero,
  pieza,
}: Pick<Props, 'pieza'> & { readonly tarea: Tarea; readonly numero: number }) {
  if (tarea.suena === null) return null;
  return (
    <span
      className="despertar__temporizador"
      data-hecho={si(tarea.haSonado)}
      data-mudo={si(!tarea.seLoGuarda)}
      style={con({ '--suena': tarea.suena / ESPERA.maxima })}
      {...pieza(idDeTemporizador(numero))}
    >
      {tarea.conDespertador ? (
        <span className="despertar__despertador" {...pieza(idDeDespertador(numero))}>
          <Campanilla />
          {letraDe(numero)}
        </span>
      ) : (
        <small>{tarea.seLoGuarda || tarea.haSonado ? 'sonó' : 'sin nadie'}</small>
      )}
    </span>
  );
}

function Tiempo({ estado, pieza }: ConPieza) {
  return (
    <div className="despertar__tiempo" {...pieza('tiempo')}>
      <div className="despertar__vias" style={con({ '--ahora': estado.ahora / ESPERA.maxima })}>
        {estado.tareas.map((tarea, numero) => (
          <span key={numero} className="despertar__via">
            <Temporizador tarea={tarea} numero={numero} pieza={pieza} />
          </span>
        ))}
        <i className="despertar__ahora" aria-hidden="true" />
      </div>
      <p className="despertar__eje" aria-hidden="true">
        {Array.from({ length: 6 }, (_, lugar) => (
          <span key={lugar}>{(lugar * ESPERA.maxima) / 5}</span>
        ))}
      </p>
      <p className="despertar__reloj">
        <span>ahora</span> <b data-valor>{estado.ahora} ms</b>
      </p>
    </div>
  );
}

/* — Todo junto ——————————————————————————————————————————————————————————— */

function Salida({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  return (
    <div
      className="despertar__salida"
      style={con({ '--lineas': 2 * estado.tareas.length + 1 })}
      {...pieza('salida')}
    >
      {estado.salida.map((texto, lugar) => (
        <samp
          key={lugar}
          data-nueva={si(anterior !== null && lugar >= anterior.salida.length)}
          {...pieza(idDeLinea(lugar))}
        >
          {texto}
        </samp>
      ))}
    </div>
  );
}

/** Qué ha pasado en este paso, para encender la flecha por la que ha ido. */
function porDonde({
  estado,
  anterior,
}: Pick<Props, 'estado' | 'anterior'>): 'saca' | 'pending' | 'wake' | null {
  if (anterior === null) return null;
  if (estado.siguienteTurno > anterior.siguienteTurno) return 'wake';
  if (estado.atiende !== null && anterior.atiende === null) return 'saca';
  const guardado = estado.tareas.some(
    ({ conDespertador }, numero) => conDespertador && anterior.tareas[numero]?.conDespertador !== true,
  );
  return guardado ? 'pending' : null;
}

function Vista({ estado, anterior, paso, pieza }: Props) {
  const dibujo = useSeguir<HTMLDivElement>('[data-nueva]', paso);
  const va = porDonde({ estado, anterior });
  return (
    <div ref={dibujo} className="despertar banco__desliza">
      <Futuros estado={estado} pieza={pieza} />
      <div className="despertar__vuelta">
        <Cola estado={estado} anterior={anterior} pieza={pieza} />
        <span
          className="despertar__flecha"
          data-cual="saca"
          data-usada={si(va === 'saca')}
          aria-hidden="true"
        />
        <Ejecutor estado={estado} pieza={pieza} />
        <span
          className="despertar__flecha"
          data-cual="wake"
          data-usada={si(va === 'wake')}
          aria-hidden="true"
        >
          <code>wake</code>
        </span>
        <span
          className="despertar__flecha"
          data-cual="pending"
          data-usada={si(va === 'pending')}
          aria-hidden="true"
        >
          <code>Pending</code>
        </span>
        <Tiempo estado={estado} pieza={pieza} />
      </div>
      <Salida estado={estado} anterior={anterior} pieza={pieza} />
    </div>
  );
}

type Paso = { readonly anterior: Props['estado']; readonly estado: Props['estado'] };

/** El despertador va de quien pregunta al temporizador, y al usarlo sale de ahí el turno. Lo escrito sale del futuro. */
export function viajes({ anterior, estado }: Paso): readonly Viaje[] {
  const turno = estado.cola.at(-1);
  if (turno !== undefined && estado.siguienteTurno > anterior.siguienteTurno) {
    const { tarea } = turno;
    const suena = estado.tareas[tarea]?.haSonado === true && anterior.tareas[tarea]?.haSonado !== true;
    // Si no ha sonado, ha avisado el lector con una copia que le ha dado la tarea.
    const desde = suena ? idDeTemporizador(tarea) : idDeFuturo(tarea);
    return [{ desde, hacia: idDeTurno(turno), que: 'wake' }];
  }
  const { atiende } = anterior;
  if (atiende === null || estado.atiende !== null) return [];
  const suya = estado.tareas[atiende.tarea];
  const lineas = estado.salida.slice(anterior.salida.length).map((texto, lugar): Viaje => ({
    desde: idDeFuturo(atiende.tarea),
    hacia: idDeLinea(anterior.salida.length + lugar),
    que: texto.split(': ')[1] ?? texto,
  }));
  return suya?.conDespertador === true
    ? [...lineas, { desde: 'ejecutor', hacia: idDeDespertador(atiende.tarea), que: 'Waker' }]
    : lineas;
}

type Configuracion = Props['configuracion'];

/** Cuánto tarda cada una y si deja su despertador. */
const AJUSTES = NOMBRES.flatMap(({ nombre, plural }, numero): readonly Ajuste<Configuracion>[] => {
  const disponible = ({ esperas }: Configuracion): boolean => numero < esperas.length;
  return [
    {
      clase: 'numero',
      id: `espera-${numero + 1}`,
      rotulo: `Lo que ${plural ? 'tardan' : 'tarda'} ${nombre}`,
      minimo: ESPERA.minima,
      maximo: ESPERA.maxima,
      salto: ESPERA.salto,
      escribir: (milisegundos) => `${milisegundos} ms`,
      disponible,
      leer: ({ esperas }) => esperas[numero] ?? ESPERA.minima,
      poner: (configuracion, valor) => ({
        ...configuracion,
        esperas: Array.from({ length: Math.max(configuracion.esperas.length, numero + 1) }, (_, lugar) =>
          lugar === numero ? valor : (configuracion.esperas[lugar] ?? ESPERA.minima),
        ),
      }),
    },
    {
      clase: 'activar',
      id: `avisa-${numero + 1}`,
      rotulo: `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} ${plural ? 'dejan' : 'deja'} su despertador`,
      disponible,
      leer: ({ sinAviso }) => !sinAviso.includes(numero),
      poner: (configuracion, avisa) => {
        const demas = configuracion.sinAviso.filter((uno) => uno !== numero);
        return { ...configuracion, sinAviso: avisa ? demas : [...demas, numero].toSorted((a, b) => a - b) };
      },
    },
  ];
});

export default registrarVista(mesaDelEjecutor, {
  Vista,
  viajes,
  acciones: avisos,
  ajustables: ['dos-tareas', 'una-no-avisa'],
  ajustes: AJUSTES,
});
