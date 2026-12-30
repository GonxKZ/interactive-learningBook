/**
 * Cajas de papel unas dentro de otras: cada estado es una, con sus transiciones escritas en la tapa. Las cajas en las
 * que está la máquina están abiertas. El evento es un papelito que sale de la cola, cae en la caja de más adentro y
 * sube de caja en caja hasta la que sabe qué hacer con él. En la cola queda escrito a quién se le pregunta.
 */
import { mesaDeMaquinas } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/instrumento.ts';
import { eventosDe, nombreDe } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/maquina.ts';
import type { EstadoEscrito } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/maquina.ts';
import {
  COMO_MUCHO,
  escribirEventos,
  escribirMaquina,
  leerEventos,
  leerMaquina,
} from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/maquina-escrita.ts';
import {
  idDeEstado,
  idDeEvento,
  idDeTransicion,
  suyasDe,
} from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/piezas.ts';
import { recibidosDe, SITIOS } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/simulacion.ts';
import type { Estado, Recibido } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/simulacion.ts';
import type { CSSProperties } from 'react';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { letrasDeLaTapa, letrasDelPapelito, turnoDe } from './orden.ts';
import { viajes } from './viajes.ts';
import { literal } from '#dominio/texto/marcado.ts';

type Props = PropsDeVista<typeof mesaDeMaquinas>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/** Una medida que se cuenta en letras. */
const enLetras = (
  nombre: '--papelito' | '--tapa',
  cuantas: number,
): CSSProperties & Readonly<Partial<Record<`--${string}`, number>>> => ({ [nombre]: cuantas });

/* — La cola —————————————————————————————————————————————————————————————————— */

/** A quién se le pregunta por él, quién lo ha tratado o que nadie lo ha querido. */
function enQueHaQuedado(recibido: Recibido, { maquina, fase }: Estado): string {
  if (recibido.como === 'atendido') {
    return recibido.por === null ? 'nadie' : nombreDe(maquina, recibido.por);
  }
  return fase.tipo === 'pregunta' && recibido.como === 'pregunta'
    ? `¿${nombreDe(maquina, fase.quien)}?`
    : '\u00a0';
}

/**
 * Los eventos en el orden en que llegan. Los atendidos se tachan, y debajo queda escrito quién lo ha hecho.
 * Los sitios que aún no se han usado también están: así, cuando llega uno, lo de debajo no se mueve.
 */
function Cola({ estado, pieza }: Con) {
  const recibidos = recibidosDe(estado);
  const letras = letrasDelPapelito(
    estado.maquina,
    recibidos.map(({ evento }) => evento),
  );
  return (
    <div className="cajas__cola" style={enLetras('--papelito', letras)} {...pieza('cola')}>
      {recibidos.map((recibido, lugar) => (
        <span
          key={lugar}
          className="cajas__evento"
          data-como={recibido.como}
          data-olvidado={recibido.como === 'atendido' && recibido.por === null ? '' : undefined}
          {...pieza(idDeEvento(lugar + 1))}
        >
          <b>{recibido.evento}</b>
          <span data-valor>{enQueHaQuedado(recibido, estado)}</span>
        </span>
      ))}
      {Array.from({ length: SITIOS - recibidos.length }, (_, hueco) => (
        <span key={recibidos.length + hueco} className="cajas__evento" data-hueco>
          {recibidos.length + hueco === 0 && 'vacía'}
        </span>
      ))}
    </div>
  );
}

/* — Las cajas ———————————————————————————————————————————————————————————————— */

function Tapa({ estado, escrito }: Pick<Props, 'estado'> & { readonly escrito: EstadoEscrito }) {
  const { maquina } = estado;
  const { id, nombre, madre } = escrito;
  const turno = turnoDe(estado, id);
  const empieza = maquina.estados.find((otro) => otro.id === madre)?.inicial === id;
  return (
    <span className="caja__tapa">
      <b data-empieza={empieza ? '' : undefined}>{nombre}</b>
      {turno !== null && (
        <span className="caja__turno" data-que={turno.que}>
          {turno.numero}.º {turno.que}
        </span>
      )}
    </span>
  );
}

function Caja({ estado, pieza, escrito }: Con & { readonly escrito: EstadoEscrito }) {
  const { maquina, activos, fase } = estado;
  const { id } = escrito;
  const dentro = maquina.estados.filter(({ madre }) => madre === id);
  const pregunta = fase.tipo === 'pregunta' && fase.quien === id;
  return (
    <div
      className="caja"
      data-activa={activos.includes(id) ? '' : undefined}
      data-pregunta={pregunta ? '' : undefined}
      data-contiene={dentro.length > 0 ? '' : undefined}
      {...pieza(idDeEstado(id))}
    >
      <Tapa estado={estado} escrito={escrito} />
      {suyasDe(maquina, id).map(({ evento, hacia }, lugar) => (
        <span
          key={evento}
          className="caja__regla"
          data-esta={pregunta && fase.evento === evento ? '' : undefined}
          {...pieza(idDeTransicion(id, lugar + 1))}
        >
          <span>{evento}</span>
          <svg viewBox="0 0 20 10" aria-hidden>
            <path d="M1 5.4C6 4.6 12 5.6 18.4 5M14 1.6C15.4 3.2 17 4.4 18.6 5 16.8 5.8 15.2 7 14.2 8.6" />
          </svg>
          <span>{nombreDe(maquina, hacia)}</span>
        </span>
      ))}
      {dentro.length > 0 && (
        <span className="caja__dentro" style={enLetras('--tapa', letrasDeLaTapa(dentro, escrito.inicial))}>
          {dentro.map((otro) => (
            <Caja key={otro.id} estado={estado} pieza={pieza} escrito={otro} />
          ))}
        </span>
      )}
    </div>
  );
}

function Vista({ estado, pieza }: Props) {
  const { estados, transiciones } = estado.maquina;
  const fuera = estados.filter(({ madre }) => madre === null);
  return (
    <div className="cajas banco__desliza">
      <Cola estado={estado} pieza={pieza} />
      <div className="cajas__estados" style={enLetras('--tapa', letrasDeLaTapa(fuera, null))}>
        {fuera.map((escrito) => (
          <Caja key={escrito.id} estado={estado} pieza={pieza} escrito={escrito} />
        ))}
      </div>
      <p className="cajas__cuenta" {...pieza('maquina')}>
        <b>{transiciones.length}</b>{' '}
        {transiciones.length === 1 ? 'transición escrita' : 'transiciones escritas'}
      </p>
    </div>
  );
}

export default registrarVista(mesaDeMaquinas, {
  Vista,
  viajes,
  acciones: ({ maquina }) => eventosDe(maquina).map((evento) => ({ tipo: 'mandar', evento })),
  ajustes: [
    {
      clase: 'texto',
      id: 'maquina',
      rotulo: 'La máquina',
      ayuda: `Un estado por renglón, hasta ${COMO_MUCHO.estados}. Detrás de los dos puntos, lo que hace con cada evento: «tiempo a ámbar».`,
      renglones: 6,
      leer: ({ maquina }) => escribirMaquina(maquina),
      poner: (configuracion, escrito) => {
        const { maquina } = configuracion;
        const leida = leerMaquina(escrito, nombreDe(maquina, maquina.inicial));
        return 'error' in leida ? leida : { ...configuracion, maquina: leida };
      },
    },
    {
      clase: 'texto',
      id: 'inicial',
      rotulo: 'Empieza en',
      renglones: 1,
      leer: ({ maquina }) => nombreDe(maquina, maquina.inicial),
      poner: (configuracion, escrito) => {
        const { maquina } = configuracion;
        const suNombre = escrito.trim();
        if (suNombre === '') return { error: 'Falta el estado en el que empieza.' };
        const suyo = maquina.estados.find(({ nombre }) => nombre === suNombre);
        return suyo === undefined
          ? { error: `La máquina no tiene ningún estado que se llame «${literal(suNombre)}».` }
          : { ...configuracion, maquina: { ...maquina, inicial: suyo.id } };
      },
    },
    {
      clase: 'texto',
      id: 'eventos',
      rotulo: 'Lo que llega',
      ayuda: 'Los eventos, separados por comas y en el orden en que llegan.',
      renglones: 1,
      leer: ({ llegan }) => escribirEventos(llegan),
      poner: (configuracion, escrito) => {
        const llegan = leerEventos(escrito);
        return 'error' in llegan ? llegan : { ...configuracion, llegan };
      },
    },
  ],
});
