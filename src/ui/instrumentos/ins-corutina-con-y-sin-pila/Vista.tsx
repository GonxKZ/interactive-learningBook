/**
 * Una fila por función y, a lo ancho, dónde está lo suyo en cada máquina. Con pila, sus marcos van seguidos en una que
 * es solo de la corutina. Sin pila, se ejecutan en la del consumidor y lo que se conserva está suelto en el montón.
 */
import {
  AUXILIARES,
  CONSUMIDOR,
  cadenaDe,
  sabeParar,
} from '#dominio/instrumentos/ins-corutina-con-y-sin-pila/corutina.ts';
import type { Accion, Estado, Maquina } from '#dominio/instrumentos/ins-corutina-con-y-sin-pila/corutina.ts';
import { mesaDeLasCorutinas } from '#dominio/instrumentos/ins-corutina-con-y-sin-pila/instrumento.ts';
import {
  CONSUMIDOR_CON_PILA,
  comoVa,
  idDeFuncion,
  idEnElMonton,
  idEnLaDelConsumidor,
  idEnSuPila,
} from '#dominio/instrumentos/ins-corutina-con-y-sin-pila/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeLasCorutinas>;
type ConPieza = Pick<Props, 'estado' | 'pieza'>;

/** En marcha, parada o con un error. No solo cambia el color. */
const SIGNOS = {
  'en marcha': 'M3 1.5 10 6 3 10.5z',
  'a medias': 'M3 2h2.4v8H3zM7 2h2.4v8H7z',
  mal: 'M2.6 1.4 6 4.8l3.4-3.4 1.2 1.2L7.2 6l3.4 3.4-1.2 1.2L6 7.2l-3.4 3.4-1.2-1.2L4.8 6 1.4 2.6z',
} as const;
type Como = keyof typeof SIGNOS;
const signoDe = (maquina: Maquina, funcion: string): Como => {
  const como = comoVa(maquina, funcion);
  return como === 'en marcha' || como === 'a medias' ? como : 'mal';
};
const Signo = ({ como }: { readonly como: Como }) => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d={SIGNOS[como]} />
  </svg>
);

/* — Las funciones ————————————————————————————————————————————————————————— */

function Funcion({ estado, pieza, funcion }: ConPieza & { readonly funcion: string }) {
  const cadena = cadenaDe(estado);
  const llamada = cadena[cadena.indexOf(funcion) + 1];
  const para = sabeParar(estado, funcion);
  return (
    <span className="corutinas__funcion" data-para={para ? '' : undefined} {...pieza(idDeFuncion(funcion))}>
      <code>{funcion}</code>
      <small data-valor>{para ? 'corutina' : 'corriente'}</small>
      <code className="corutinas__hace" aria-hidden="true">
        {llamada === undefined ? 'ceder(uno)' : `${para ? 'espera a ' : ''}${llamada}(uno)`}
      </code>
    </span>
  );
}

/* — Lo que hay en cada sitio ——————————————————————————————————————————————————— */

function PilaPropia({ estado, pieza }: ConPieza) {
  const { con, paso } = estado;
  return (
    <div
      className="corutinas__pila"
      data-cual="propia"
      data-reservada={paso > 0 && !con.acabada ? '' : undefined}
      {...pieza('pila-propia')}
    >
      {con.marcos.map((funcion) => (
        <span
          key={funcion}
          className="corutinas__marco"
          data-como={signoDe(con, funcion)}
          {...pieza(idEnSuPila(funcion))}
        >
          <Signo como={signoDe(con, funcion)} />
        </span>
      ))}
    </div>
  );
}

function PilaAjena({ estado: { sin }, pieza }: ConPieza) {
  return (
    <div className="corutinas__pila" data-cual="ajena" data-reservada="" {...pieza('pila-del-consumidor')}>
      {[CONSUMIDOR, ...sin.marcos].map((funcion) => (
        <span
          key={funcion}
          className="corutinas__marco"
          data-como={signoDe(sin, funcion)}
          {...pieza(idEnLaDelConsumidor(funcion))}
        >
          <Signo como={signoDe(sin, funcion)} />
        </span>
      ))}
    </div>
  );
}

function Monton({ estado, pieza }: ConPieza) {
  const { sin } = estado;
  return (
    <div className="corutinas__monton" {...pieza('monton')}>
      {cadenaDe(estado).map((funcion) =>
        sin.objetos.includes(funcion) ? (
          <span
            key={funcion}
            className="corutinas__objeto"
            data-como={sin.marcos.includes(funcion) ? 'en marcha' : 'a medias'}
            {...pieza(idEnElMonton(funcion))}
          >
            <Signo como={sin.marcos.includes(funcion) ? 'en marcha' : 'a medias'} />
          </span>
        ) : (
          <i key={funcion} aria-hidden="true" />
        ),
      )}
    </div>
  );
}

/** Lo que ha llegado al consumidor de una máquina, y lo que cuesta cada valor. */
function Recibe({
  maquina: { recibido, vueltas, fallo },
  cual,
  pieza,
}: Pick<Props, 'pieza'> & { readonly maquina: Maquina; readonly cual: 'con' | 'sin' }) {
  const cuesta = cual === 'con' ? 'cambio' : vueltas === 1 ? 'vuelta' : 'vueltas';
  return (
    <p className="corutinas__recibe" {...pieza(`${cual}-recibe`)}>
      <span>{cual} pila</span>
      <b data-valor>{recibido.length === 0 ? 'nada' : recibido.join(', ')}</b>
      <small>{fallo !== null ? 'error' : vueltas > 0 && `${vueltas} ${cuesta}`}</small>
    </p>
  );
}

function Vista({ estado, pieza }: Props) {
  const { con, sin } = estado;
  return (
    <div className="corutinas banco__desliza">
      <p className="corutinas__maquina" data-cual="con">
        con pila
      </p>
      <p className="corutinas__maquina" data-cual="sin">
        sin pila
      </p>
      <p className="corutinas__sitios" aria-hidden="true">
        <span>propia</span>
        <span>ajena</span>
        <span>montón</span>
      </p>
      <span className="corutinas__quien">consumidor</span>
      <span
        className="corutinas__marco"
        data-cual="con"
        data-como={signoDe(con, CONSUMIDOR)}
        {...pieza(CONSUMIDOR_CON_PILA)}
      >
        <Signo como={signoDe(con, CONSUMIDOR)} />
      </span>
      <div className="corutinas__funciones">
        {cadenaDe(estado).map((funcion) => (
          <Funcion key={funcion} estado={estado} pieza={pieza} funcion={funcion} />
        ))}
      </div>
      <PilaPropia estado={estado} pieza={pieza} />
      <PilaAjena estado={estado} pieza={pieza} />
      <Monton estado={estado} pieza={pieza} />
      <div className="corutinas__llega">
        <Recibe maquina={con} cual="con" pieza={pieza} />
        <Recibe maquina={sin} cual="sin" pieza={pieza} />
      </div>
    </div>
  );
}

/** El valor va de la que cede a lo que recibe el consumidor de cada máquina. */
export function viajes({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const cede = cadenaDe(anterior).at(-1) ?? '';
  const llega = (antes: Maquina, ahora: Maquina, desde: string, hacia: string): readonly Viaje[] =>
    ahora.recibido.length > antes.recibido.length ? [{ desde, hacia, que: ahora.recibido.at(-1) ?? '' }] : [];
  return [
    ...llega(anterior.con, estado.con, idEnSuPila(cede), 'con-recibe'),
    ...llega(anterior.sin, estado.sin, idEnElMonton(cede), 'sin-recibe'),
  ];
}

export default registrarVista(mesaDeLasCorutinas, {
  Vista,
  viajes,
  acciones: (estado): readonly Accion[] =>
    cadenaDe(estado)
      .slice(1)
      .map((funcion) => ({ tipo: 'convertir', funcion })),
  ajustables: ['cede-el-productor', 'cede-una-auxiliar', 'cinco-auxiliares'],
  ajustes: [
    {
      clase: 'numero',
      id: 'auxiliares',
      rotulo: 'Funciones auxiliares hasta el ceder',
      ayuda: 'Con cero, cede el propio productor.',
      minimo: 0,
      maximo: AUXILIARES.length,
      leer: ({ auxiliares }) => auxiliares,
      poner: (configuracion, auxiliares) => ({ ...configuracion, auxiliares }),
    },
  ],
});
