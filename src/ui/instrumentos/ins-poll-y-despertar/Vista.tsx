/**
 * La ficha de cada tarea da vueltas: de la cola a quien pregunta, de ahí a su temporizador y, cuando suena, otra vez a la
 * cola. Los temporizadores van sobre la línea del tiempo, y encima está por dónde va cada futuro.
 */
import type { CSSProperties } from 'react';
import { mesaDelEjecutor } from '#dominio/instrumentos/ins-poll-y-despertar/instrumento.ts';
import { ESPERA } from '#dominio/instrumentos/ins-poll-y-despertar/motor.ts';
import type { Tarea } from '#dominio/instrumentos/ins-poll-y-despertar/motor.ts';
import {
  examinar,
  idDeFicha,
  idDeFuturo,
  idDeLinea,
  idDeTemporizador,
} from '#dominio/instrumentos/ins-poll-y-despertar/piezas.ts';
import { NOMBRES } from '#dominio/instrumentos/ins-poll-y-despertar/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';

type Props = PropsDeVista<typeof mesaDelEjecutor>;
type ConPieza = Pick<Props, 'estado' | 'pieza'>;

const con = (medidas: Readonly<Record<`--${string}`, number>>): CSSProperties => medidas;
const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

/* — Los futuros ————————————————————————————————————————————————————————— */

/** Los tres trozos de `cuece`, separados por su `await`. */
const TROZOS = ['println!', '.await', 'println!'] as const;

/** Cómo está cada trozo: hecho, corriendo, parado en él, sin llegar a ejecutarse, o roto. */
function trozosDe({ futuro, haSonado }: Tarea): readonly ('hecho' | 'corre' | 'parado' | 'roto' | null)[] {
  switch (futuro) {
    case 'sin-empezar':
      return [null, null, null];
    case 'corriendo':
      return haSonado ? ['hecho', 'hecho', 'corre'] : ['corre', null, null];
    case 'esperando':
      return ['hecho', 'parado', null];
    case 'acabado':
      return ['hecho', 'hecho', 'hecho'];
    case 'destruido':
      return ['hecho', 'roto', null];
  }
}

const Futuros = ({ estado, pieza }: ConPieza) => (
  <div className="despertar__futuros">
    <p className="despertar__cabecera" aria-hidden="true">
      <span />
      {TROZOS.map((trozo, lugar) => (
        <code key={lugar}>{trozo}</code>
      ))}
      <span />
    </p>
    {estado.tareas.map((tarea, numero) => (
      <div key={numero} className="despertar__futuro" {...pieza(idDeFuturo(numero))}>
        <span>{NOMBRES[numero]?.nombre}</span>
        {trozosDe(tarea).map((como, lugar) => (
          <i key={lugar} data-como={como ?? undefined} aria-hidden="true" />
        ))}
        <small data-valor>×{tarea.preguntas}</small>
      </div>
    ))}
  </div>
);

/* — La vuelta que da cada ficha ——————————————————————————————————————————————— */

const Ficha = ({ numero, pieza }: Pick<Props, 'pieza'> & { readonly numero: number }) => (
  <span className="despertar__ficha" {...pieza(idDeFicha(numero))}>
    {NOMBRES[numero]?.corto}
  </span>
);

function Ejecutor({ estado, pieza }: ConPieza) {
  const { preguntando } = estado;
  return (
    <div className="despertar__ejecutor" {...pieza('preguntando')}>
      <code>poll</code>
      {preguntando === null ? (
        <span className="despertar__quieto">{examinar(estado, 'preguntando')?.valor}</span>
      ) : (
        <Ficha numero={preguntando} pieza={pieza} />
      )}
    </div>
  );
}

function Tiempo({ estado, pieza }: ConPieza) {
  const parte = (milisegundos: number): number => milisegundos / ESPERA.maxima;
  return (
    <div className="despertar__tiempo" {...pieza('tiempo')}>
      <div className="despertar__vias" style={con({ '--ahora': parte(estado.ahora) })}>
        {estado.tareas.map((tarea, numero) => (
          <span key={numero} className="despertar__via">
            {tarea.suena !== null && (
              <span
                className="despertar__temporizador"
                data-hecho={si(tarea.haSonado)}
                data-mudo={si(tarea.ficha !== 'temporizador' && !tarea.haSonado)}
                style={con({ '--suena': parte(tarea.suena) })}
                {...pieza(idDeTemporizador(numero))}
              >
                {tarea.ficha === 'temporizador' ? (
                  <Ficha numero={numero} pieza={pieza} />
                ) : (
                  <small>{tarea.haSonado ? 'sonó' : 'sin nadie'}</small>
                )}
              </span>
            )}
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

function Salida({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  return (
    <div
      className="despertar__salida banco__desliza"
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

function Vista({ estado, anterior, paso, pieza }: Props) {
  const dibujo = useSeguir<HTMLDivElement>('[data-nueva]', paso);
  const haPasado = (de: Tarea['ficha'], a: Tarea['ficha']): boolean =>
    estado.tareas.some(({ ficha }, numero) => ficha === a && anterior?.tareas[numero]?.ficha === de);
  return (
    <div ref={dibujo} className="despertar banco__desliza">
      <Futuros estado={estado} pieza={pieza} />
      <div className="despertar__vuelta">
        <div className="despertar__cola" {...pieza('cola')}>
          <span>cola</span>
          <span className="despertar__turnos">
            {estado.cola.map((numero) => (
              <Ficha key={numero} numero={numero} pieza={pieza} />
            ))}
          </span>
        </div>
        <span
          className="despertar__flecha"
          data-hacia="derecha"
          data-usada={si(haPasado('cola', 'preguntando'))}
          aria-hidden="true"
        />
        <Ejecutor estado={estado} pieza={pieza} />
        <span
          className="despertar__flecha"
          data-hacia="arriba"
          data-usada={si(haPasado('temporizador', 'cola'))}
          aria-hidden="true"
        >
          <code>wake</code>
        </span>
        <span
          className="despertar__flecha"
          data-hacia="abajo"
          data-usada={si(haPasado('preguntando', 'temporizador'))}
          data-cortada={si(!estado.guarda)}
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

/** Lo que escribe una tarea sale de su futuro. */
export const viajes = ({
  anterior,
  estado,
}: {
  readonly anterior: Props['estado'];
  readonly estado: Props['estado'];
}): readonly Viaje[] =>
  anterior.preguntando === null
    ? []
    : estado.salida.slice(anterior.salida.length).map((texto, lugar) => ({
        desde: idDeFuturo(anterior.preguntando ?? 0),
        hacia: idDeLinea(anterior.salida.length + lugar),
        que: texto.split(': ')[1] ?? texto,
      }));

type Configuracion = Props['configuracion'];
const tardan = NOMBRES.map(({ nombre, plural }, numero): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: `espera-${numero + 1}`,
  rotulo: `Lo que ${plural ? 'tardan' : 'tarda'} ${nombre}`,
  minimo: ESPERA.minima,
  maximo: ESPERA.maxima,
  salto: ESPERA.salto,
  escribir: (milisegundos) => `${milisegundos} ms`,
  disponible: ({ esperas }) => numero < esperas.length,
  leer: ({ esperas }) => esperas[numero] ?? ESPERA.minima,
  poner: (configuracion, valor) => ({
    ...configuracion,
    esperas: Array.from({ length: Math.max(configuracion.esperas.length, numero + 1) }, (_, lugar) =>
      lugar === numero ? valor : (configuracion.esperas[lugar] ?? ESPERA.minima),
    ),
  }),
}));

export default registrarVista(mesaDelEjecutor, {
  Vista,
  viajes,
  ajustables: ['dos-tareas', 'tres-tareas', 'sin-despertador'],
  ajustes: [
    ...tardan,
    {
      clase: 'activar',
      id: 'guarda',
      rotulo: 'El temporizador se guarda el despertador',
      leer: ({ guarda }) => guarda,
      poner: (configuracion, guarda) => ({ ...configuracion, guarda }),
    },
  ],
});
