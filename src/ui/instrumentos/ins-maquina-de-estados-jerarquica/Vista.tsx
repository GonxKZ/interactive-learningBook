/**
 * Cajas de papel unas dentro de otras: cada estado es una, con sus transiciones escritas en la tapa. Las cajas en las
 * que está la máquina están abiertas. El evento es un papelito que sale de la cola, cae en la caja de más adentro y
 * sube de caja en caja hasta la que sabe qué hacer con él.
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
import { recibidosDe } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/simulacion.ts';
import type { Recibido } from '#dominio/instrumentos/ins-maquina-de-estados-jerarquica/simulacion.ts';
import type { CSSProperties } from 'react';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { letrasDeLaCola, turnoDe } from './orden.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeMaquinas>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/* — La cola —————————————————————————————————————————————————————————————————— */

function EnQueHaQuedado({ recibido, estado }: { readonly recibido: Recibido } & Pick<Props, 'estado'>) {
  if (recibido.como !== 'atendido') return recibido.como === 'pregunta' ? '¿quién?' : '\u00a0';
  return recibido.por === null ? 'nadie' : nombreDe(estado.maquina, recibido.por);
}

/** Los eventos en el orden en que llegan. Los atendidos se tachan, y debajo queda escrito quién lo ha hecho. */
function Cola({ estado, pieza }: Con) {
  const recibidos = recibidosDe(estado);
  const letras: CSSProperties & Readonly<Record<'--letras', number>> = {
    '--letras': letrasDeLaCola(
      estado,
      recibidos.map(({ evento }) => evento),
    ),
  };
  return (
    <div className="cajas__cola" style={letras} {...pieza('cola')}>
      {recibidos.map((recibido, lugar) => (
        <span
          key={lugar}
          className="cajas__evento"
          data-como={recibido.como}
          data-olvidado={recibido.como === 'atendido' && recibido.por === null ? '' : undefined}
          {...pieza(idDeEvento(lugar + 1))}
        >
          <b>{recibido.evento}</b>
          <span data-valor>
            <EnQueHaQuedado recibido={recibido} estado={estado} />
          </span>
        </span>
      ))}
      {recibidos.length === 0 && <span className="cajas__evento">vacía</span>}
    </div>
  );
}

/* — Las cajas ———————————————————————————————————————————————————————————————— */

function Tapa({ estado, escrito }: Pick<Props, 'estado'> & { readonly escrito: EstadoEscrito }) {
  const { maquina, fase } = estado;
  const { id, nombre, madre } = escrito;
  const turno = turnoDe(estado, id);
  const empieza = maquina.estados.find((otro) => otro.id === madre)?.inicial === id;
  return (
    <span className="caja__tapa">
      <b data-empieza={empieza ? '' : undefined}>{nombre}</b>
      {fase.tipo === 'pregunta' && fase.quien === id && (
        <span className="caja__papel" data-valor>
          {fase.evento}
        </span>
      )}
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
        <span className="caja__dentro">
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
  return (
    <div className="cajas banco__desliza">
      <Cola estado={estado} pieza={pieza} />
      <div className="cajas__estados">
        {estados
          .filter(({ madre }) => madre === null)
          .map((escrito) => (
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
        const suyo = maquina.estados.find(({ nombre }) => nombre === escrito.trim());
        return suyo === undefined
          ? { error: `La máquina no tiene ningún estado que se llame «${escrito.trim()}».` }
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
