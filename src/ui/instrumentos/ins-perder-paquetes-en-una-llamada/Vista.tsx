/**
 * Arriba, las dos máquinas con lo que sabe cada una: por qué llamada va, a qué taquilla llama o cuál ofrece, y a qué hora
 * le suena la alarma. En la del cliente está la gente que compra, con el número de butaca que le han dicho a cada uno, y
 * en la del servidor, las butacas con el nombre de su dueño. Debajo cuelga la red, con un renglón por paquete, el último
 * abajo. La raya de una máquina se corta mientras está apagada, y un paquete perdido no llega al otro lado.
 */
import {
  alarmaDe,
  escrita,
  estaEsperando,
  losEnvios,
} from '#dominio/instrumentos/ins-perder-paquetes-en-una-llamada/estado.ts';
import type {
  Clase,
  Configuracion,
  Envio,
  Estado,
  Quien,
  Reglas,
  Renglon,
} from '#dominio/instrumentos/ins-perder-paquetes-en-una-llamada/estado.ts';
import { mesaDeLaLlamada } from '#dominio/instrumentos/ins-perder-paquetes-en-una-llamada/instrumento.ts';
import { cuantos, enCifras } from '#dominio/instrumentos/ins-perder-paquetes-en-una-llamada/palabras.ts';
import {
  idDeEnvio,
  loQueSabe,
  losUltimos,
  VENTANA,
} from '#dominio/instrumentos/ins-perder-paquetes-en-una-llamada/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Butaca, Persona } from '../ins-reintentar-con-identificador/figuras.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLaLlamada>;
type Con = Pick<Props, 'estado' | 'pieza'>;

const NADA = '—';

/** Dos datos con sus nombres encima. Lo que se compara entre las dos máquinas queda a la misma altura. */
const Datos = ({
  nombres: [uno, otro],
  valores: [primero, segundo],
  sinValor = false,
}: {
  readonly nombres: readonly [string, string];
  readonly valores: readonly [string, string];
  readonly sinValor?: boolean;
}) => (
  <div>
    <p className="llamada__nombres">
      <span>{uno}</span> <span>{otro}</span>
    </p>
    <p className="llamada__valores" data-valor={sinValor ? undefined : ''}>
      {primero} <span>{segundo}</span>
    </p>
  </div>
);

const alarma = (estado: Estado, de: Quien): string => {
  const hora = alarmaDe(estado, de);
  return hora === null ? NADA : enCifras(hora);
};

/** El nombre de una máquina, con el piloto que dice si está encendida. */
const Rotulo = ({ de, encendida }: { readonly de: string; readonly encendida: boolean }) => (
  <p className="llamada__rotulo">
    <i data-encendida={encendida ? '' : undefined} aria-hidden /> <strong>{de}</strong>
  </p>
);

/* — El cliente ———————————————————————————————————————————————————————————————————— */

/** Por qué llamada va y de quién es. Con puntos detrás, todavía no le han contestado. */
function laSuya({ cliente, reglas }: Estado): readonly [string, string] {
  if (cliente === null) return ['apagado', ''];
  const { llamada } = cliente;
  if (llamada === null) return ['ninguna', ''];
  return [escrita(reglas, llamada), estaEsperando(cliente) ? `${llamada.nombre}…` : llamada.nombre];
}

/** Lo que le han dicho a alguien: que tiene butaca, que no se sabe, o una que es de otro. */
function comoQueda({ dichos, vendidas }: Estado, nombre: string): 'nada' | 'butaca' | 'ajena' | 'no-se-sabe' {
  const dicho = dichos.find((uno) => uno.nombre === nombre);
  if (dicho === undefined) return 'nada';
  if (dicho.butaca === null) return 'no-se-sabe';
  return vendidas[dicho.butaca - 1] === nombre ? 'butaca' : 'ajena';
}

function Cliente({ estado, pieza }: Con) {
  const { cliente, compradores } = estado;
  return (
    <div
      className="llamada__maquina"
      data-es="cliente"
      data-apagada={cliente === null ? '' : undefined}
      {...pieza('cliente')}
    >
      <Rotulo de="Cliente" encendida={cliente !== null} />
      <div className="llamada__datos">
        <Datos nombres={['llamada', 'compra']} valores={laSuya(estado)} />
        <Datos
          nombres={['taquilla', 'alarma']}
          valores={[cliente === null ? NADA : String(cliente.identificador), alarma(estado, 'cliente')]}
          sinValor
        />
      </div>
      <div className="llamada__fila" {...pieza('cliente/gente')}>
        {compradores.map((nombre) => (
          <span key={nombre} data-queda={comoQueda(estado, nombre)}>
            <Persona />
            <b>{loQueSabe(estado, nombre)}</b> <small>{nombre}</small>
          </span>
        ))}
      </div>
    </div>
  );
}

/* — El servidor ——————————————————————————————————————————————————————————————————— */

/** La última llamada que tiene apuntada, y lo que le queda de su resultado. */
function laApuntada({ servidor, reglas }: Estado): readonly [string, string] {
  if (servidor === null) return ['apagado', ''];
  const { ultima } = servidor;
  if (ultima === null) return ['ninguna', ''];
  const { resultado, butaca } = ultima;
  const guarda = { 'en-ello': 'en ello', guardado: `butaca ${butaca}`, tirado: 'ya nada' };
  return [escrita(reglas, ultima), guarda[resultado]];
}

const BUTACAS = 4;

/** Las cuatro primeras, o las cuatro últimas si se han vendido más. */
function Butacas({ estado: { vendidas }, pieza }: Con) {
  const desde = Math.max(0, vendidas.length - BUTACAS);
  return (
    <div className="llamada__fila" {...pieza('servidor/butacas')}>
      {Array.from({ length: BUTACAS }, (_, i) => {
        const nombre = vendidas[desde + i];
        const repetida = nombre !== undefined && vendidas.indexOf(nombre) !== vendidas.lastIndexOf(nombre);
        return (
          <span key={i} data-queda={nombre === undefined ? 'nada' : repetida ? 'repetida' : 'butaca'}>
            <Butaca />
            <b>{desde + i + 1}</b> <small>{nombre ?? ''}</small>
          </span>
        );
      })}
    </div>
  );
}

function Servidor({ estado, pieza }: Con) {
  const { servidor, reglas } = estado;
  return (
    <div
      className="llamada__maquina"
      data-es="servidor"
      data-apagada={servidor === null ? '' : undefined}
      {...pieza('servidor')}
    >
      <Rotulo de="Servidor" encendida={servidor !== null} />
      <div className="llamada__datos">
        <div data-sin-mirar={reglas.conTabla ? undefined : ''} {...pieza('servidor/tabla')}>
          <Datos nombres={['última', 'guarda']} valores={laApuntada(estado)} />
        </div>
        <Datos
          nombres={['taquilla', 'alarma']}
          valores={[servidor === null ? NADA : String(servidor.identificador), alarma(estado, 'servidor')]}
        />
      </div>
      <Butacas estado={estado} pieza={pieza} />
    </div>
  );
}

/* — La red ———————————————————————————————————————————————————————————————————————— */

const DE_LA_SUERTE = {
  tirado: 'y lo tira',
  'se-pierde': 'se pierde',
  'falta-otra': 'y otra igual detrás',
  'dos-veces': 'dos veces',
  nadie: 'y no hay nadie',
} as const;

/** Lo que lleva, o lo que le ha pasado si no ha servido de nada. */
function loQueDice({ paquete, suerte }: Envio): string {
  if (suerte === 'tirado' && paquete.clase === 'llamada') return ', y la tira';
  if (suerte !== 'llega' && suerte !== 'en-camino') return `, ${DE_LA_SUERTE[suerte]}`;
  if (paquete.pideAcuse) return ', pide acuse';
  if (paquete.butaca !== null) return `, butaca ${paquete.butaca}`;
  return paquete.nombre === null ? '' : `, ${paquete.nombre}`;
}

/** Sale de quien lo manda y baja, porque tarda en llegar. Se queda a medias si está en camino o se ha perdido. */
function raya({ de, suerte }: Envio): string {
  const aMedias = suerte === 'en-camino' || suerte === 'se-pierde';
  if (de === 'cliente') return aMedias ? 'M0 2 50 5' : 'M0 2 100 8';
  return aMedias ? 'M100 2 50 5' : 'M100 2 0 8';
}

/** Un sobre, una entrada, un visto, una pregunta y un aspa. */
const SIGNOS: Readonly<Record<Clase, string>> = {
  llamada: 'M1 1h14v10H1zM1 1l7 5.5L15 1',
  resultado: 'M1 1h14v3.2a1.8 1.8 0 0 0 0 3.6V11H1V7.8a1.8 1.8 0 0 0 0-3.6zM10.5 1.5v2M10.5 5v2M10.5 8.5v2',
  acuse: 'M2.5 6.5 6.5 10.5 13.5 1.5',
  sondeo: 'M5.2 3.6Q5.4 1 8 1t2.8 2.4q0 1.5-1.4 2.2T8 7.6M8 10.2v.8',
  rechazo: 'M3.5 1.5l9 9M12.5 1.5l-9 9',
};

function UnEnvio({
  envio,
  reglas,
  pieza,
  relacion,
}: Pick<Props, 'pieza' | 'relacion'> & { readonly envio: Envio; readonly reglas: Reglas }) {
  const { de, paquete, suerte } = envio;
  const id = idDeEnvio(envio.envio);
  return (
    <span className="llamada__envio" data-de={de} data-suerte={suerte} {...pieza(id)}>
      <svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={raya(envio)} {...relacion(id, de === 'cliente' ? 'servidor' : 'cliente')} />
      </svg>
      <i aria-hidden />
      <span>
        <svg viewBox="0 0 16 12" aria-hidden="true" focusable="false">
          <path d={SIGNOS[paquete.clase]} />
        </svg>
        {paquete.clase} <b>{escrita(reglas, paquete)}</b>
        {loQueDice(envio)}
      </span>
    </span>
  );
}

type Raya = 'encendida' | 'apagada' | 'se-apaga' | 'vuelve';

/** Cómo está la raya de cada máquina en cada renglón: empezaron encendidas las dos. */
function lasRayas(diario: readonly Renglon[]): readonly Readonly<Record<Quien, Raya>>[] {
  const ahora: Record<Quien, Raya> = { cliente: 'encendida', servidor: 'encendida' };
  return diario.map((renglon) => {
    if (renglon.tipo === 'envio') return { ...ahora };
    ahora[renglon.quien] = renglon.tipo === 'vuelve' ? 'encendida' : 'apagada';
    return { ...ahora, [renglon.quien]: renglon.tipo };
  });
}

function Red({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { diario, reglas, cliente, servidor } = estado;
  const ultimos = losUltimos(estado);
  const rayas = lasRayas(diario).slice(-VENTANA);
  const envios = losEnvios(estado).length;
  const rayaDe = (maquina: unknown): Raya => (maquina === null ? 'apagada' : 'encendida');
  return (
    <div className="llamada__red" {...pieza('red')}>
      <p>
        <span>ms</span> <b data-valor>{cuantos(envios, 'paquete', 'paquetes')}</b>
      </p>
      {Array.from({ length: VENTANA }, (_, i) => {
        const renglon = ultimos[i];
        const lado = rayas[i] ?? { cliente: rayaDe(cliente), servidor: rayaDe(servidor) };
        return (
          <div key={i} className="llamada__renglon" data-cliente={lado.cliente} data-servidor={lado.servidor}>
            {renglon !== undefined && <span className="llamada__hora">{enCifras(renglon.hora)}</span>}
            {renglon?.tipo === 'envio' && (
              <UnEnvio envio={renglon} reglas={reglas} pieza={pieza} relacion={relacion} />
            )}
            {renglon !== undefined && renglon.tipo !== 'envio' && (
              <span className="llamada__apagon" data-de={renglon.quien}>
                {renglon.tipo === 'vuelve' ? 'vuelve' : 'se apaga'}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, relacion }: Props) => (
  <Dibujo paso={paso}>
    <div className="llamada">
      <Cliente estado={estado} pieza={pieza} />
      <Servidor estado={estado} pieza={pieza} />
      <Red estado={estado} pieza={pieza} relacion={relacion} />
    </div>
  </Dibujo>
);

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const conRegla = (configuracion: Configuracion, regla: Partial<Reglas>): Configuracion => ({
  ...configuracion,
  reglas: { ...configuracion.reglas, ...regla },
});

const TARDA = 150;

export default registrarVista(mesaDeLaLlamada, {
  Vista,
  viajes,
  ajustables: ['sin-conversacion', 'libre'],
  ajustes: [
    {
      clase: 'activar',
      id: 'conversacion',
      rotulo: 'Identificador de conversación',
      ayuda: 'Cambia cada vez que arranca el cliente, y va delante del número de llamada.',
      leer: ({ reglas }) => reglas.conConversacion,
      poner: (configuracion, conConversacion) => conRegla(configuracion, { conConversacion }),
    },
    {
      clase: 'activar',
      id: 'tabla',
      rotulo: 'El servidor mira si ya ha hecho esa llamada',
      leer: ({ reglas }) => reglas.conTabla,
      poner: (configuracion, conTabla) => conRegla(configuracion, { conTabla }),
    },
    {
      clase: 'activar',
      id: 'taquilla',
      rotulo: 'El servidor mira si es para su taquilla de ahora',
      leer: ({ reglas }) => reglas.comprueba,
      poner: (configuracion, comprueba) => conRegla(configuracion, { comprueba }),
    },
    {
      clase: 'activar',
      id: 'tarda',
      rotulo: `Vender una entrada tarda ${TARDA} ms`,
      leer: ({ reglas }) => reglas.tarda > 0,
      poner: (configuracion, tarda) => conRegla(configuracion, { tarda: tarda ? TARDA : 0 }),
    },
  ],
});
