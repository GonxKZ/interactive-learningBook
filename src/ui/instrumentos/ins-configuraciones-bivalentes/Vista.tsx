/**
 * Una columna por máquina. De arriba abajo, el valor con el que empieza la ronda, lo que propone y con lo que se queda, y
 * entre fila y fila, los mensajes. El que llega a tiempo toca a su destino, y el que llega tarde se queda a medias, que
 * es donde estaba cuando se acabó el plazo.
 *
 * Debajo van dos vías, la del 0 y la del 1. Avanzan juntas mientras se puede acabar decidiendo cualquiera de los dos, y
 * la que deja de caber se corta. Lo sombreado entre ellas es lo que dura la duda.
 */
import type { ReactNode } from 'react';
import {
  aQuienLeToca,
  elCamino,
  loQueCabe,
} from '#dominio/instrumentos/ins-configuraciones-bivalentes/estado.ts';
import type { Configuracion, Reparto } from '#dominio/instrumentos/ins-configuraciones-bivalentes/estado.ts';
import { mesaDeLasBivalentes } from '#dominio/instrumentos/ins-configuraciones-bivalentes/instrumento.ts';
import {
  idDe,
  loQueCabeDicho,
  loQueHay,
  porCuantas,
} from '#dominio/instrumentos/ins-configuraciones-bivalentes/piezas.ts';
import type { Fila } from '#dominio/instrumentos/ins-configuraciones-bivalentes/piezas.ts';
import { MAQUINAS, NOMBRES } from '#dominio/instrumentos/ins-configuraciones-bivalentes/ronda.ts';
import type { Maquina } from '#dominio/instrumentos/ins-configuraciones-bivalentes/ronda.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ANCHO, cable, finDe } from './trazado.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLasBivalentes>;
type Con = Pick<Props, 'estado' | 'pieza'>;

const ESCRITO = { nada: '–', espera: '…', muerta: '✕' } as const;

/* — Las tres filas ————————————————————————————————————————————————————————————————— */

/** Una pantalla con su pie. Dentro va el valor. */
const Pantalla = () => (
  <svg viewBox="0 0 44 34" aria-hidden="true" focusable="false">
    <path d="M5 1.5h34q3 0 3 3v18q0 3-3 3H5q-3 0-3-3v-18q0-3 3-3z" />
    <path d="M18 25.5v5M26 25.5v5M12 32h20" />
  </svg>
);

/** Lo que tiene una máquina en ese momento de la ronda. Al acabar dice también si lo decide o solo lo adopta. */
function Hay({ fila, maquina, estado, pieza }: Con & { readonly fila: Fila; readonly maquina: Maquina }) {
  const hay = loQueHay(estado, fila, maquina);
  const toca = aQuienLeToca(estado);
  const esSuTurno = toca?.maquina === maquina && fila === (toca.mitad === 'primera' ? 'propone' : 'queda');
  const yaLoDecidio = fila === 'dice' && estado.foto.decidido[maquina] !== null;
  const porque = fila === 'queda' ? porCuantas(estado, maquina) : null;
  return (
    <span
      className="bivalente__hay"
      data-hay={hay}
      data-toca={esSuTurno ? '' : undefined}
      data-decidido={yaLoDecidio || porque === 'decide' ? '' : undefined}
      {...pieza(idDe(fila, maquina))}
    >
      {fila !== 'propone' && <Pantalla />}
      <b data-valor>
        {typeof hay === 'number' ? hay : ESCRITO[hay]}
        {porque !== null && <small> {porque}</small>}
      </b>
    </span>
  );
}

const QUE_HACEN: Readonly<Record<Fila, string>> = { dice: 'dice', propone: 'propone', queda: 'se queda' };

const UnaFila = ({ fila, estado, pieza }: Con & { readonly fila: Fila }) => (
  <div className="bivalente__fila" data-fila={fila} {...pieza(fila)}>
    <span>{QUE_HACEN[fila]}</span>
    {MAQUINAS.map((maquina) => (
      <Hay key={maquina} fila={fila} maquina={maquina} estado={estado} pieza={pieza} />
    ))}
  </div>
);

/* — Los mensajes ——————————————————————————————————————————————————————————————————— */

type Como = 'llega' | 'tarde' | 'espera';

/** Qué ha sido de lo que una le dice a otra. Lo suyo lo tiene siempre, y una muerta ni habla ni oye. */
function losMensajes(reparto: Reparto, muerta: Maquina | null) {
  const vivas = MAQUINAS.filter((maquina) => maquina !== muerta);
  return vivas.flatMap((a) =>
    vivas.map((de) => {
      const oye = reparto[a];
      const como: Como = oye === null ? 'espera' : oye.includes(de) ? 'llega' : 'tarde';
      return { de, a, como };
    }),
  );
}

function Mensajes({
  reparto,
  de: desde,
  a: hacia,
  estado,
  relacion,
  children,
}: Pick<Props, 'estado' | 'relacion'> & {
  readonly children: ReactNode;
  readonly reparto: Reparto;
  readonly de: Fila;
  readonly a: Fila;
}) {
  const mensajes = losMensajes(reparto, estado.foto.muerta);
  return (
    <div className="bivalente__mensajes">
      <span>{children}</span>
      <div>
        <svg viewBox={`0 0 ${ANCHO} 100`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {mensajes.map(({ de, a, como }) => (
            <path
              key={`${de}${a}`}
              d={cable(de, a, como !== 'tarde')}
              data-como={como}
              {...(como === 'llega' ? relacion(idDe(desde, de), idDe(hacia, a)) : {})}
            />
          ))}
        </svg>
        {mensajes.map(({ de, a, como }) => {
          if (como === 'espera') return null;
          const { x, y } = finDe(de, a, como === 'llega');
          const sitio: Medidas = { '--x': x / ANCHO, '--y': y / 100 };
          return <i key={`${de}${a}`} data-como={como} style={sitio} aria-hidden />;
        })}
      </div>
    </div>
  );
}

/* — Las dos vías ——————————————————————————————————————————————————————————————————— */

/** Las rondas que caben a lo ancho. En las escenas que se alargan, doce. */
const VENTANA = { corta: 5, larga: 12 } as const;

function Vias({ estado, pieza, rondas }: Con & { readonly rondas: number }) {
  const { ahora, cierra } = elCamino(estado);
  // Si no caben todas, se ven las últimas.
  const desde = Math.max(0, Math.ceil(ahora) - rondas);
  const enSuSitio = (punto: number): number => Math.max(0, punto - desde);
  const hasta = cierra.map((punto) => enSuSitio(punto ?? ahora));
  const medidas: Medidas = { '--rondas': rondas };
  return (
    <div className="bivalente__vias" style={medidas} {...pieza('camino')}>
      <p data-valor>{loQueCabeDicho(loQueCabe(estado))}</p>
      <span>0</span>
      <span>1</span>
      <svg viewBox={`0 0 ${rondas} 2`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="bivalente__duda" d={`M0 .5H${Math.min(...hasta)}V1.5H0z`} />
        {hasta.map((fin, bit) => (
          <path key={bit} d={`M0 ${bit + 0.5}H${fin}`} />
        ))}
      </svg>
      {hasta.map((fin, bit) => {
        if (cierra[bit] === null) return null;
        const sitio: Medidas = { '--fin': fin / rondas, '--bit': bit };
        return (
          <svg
            key={bit}
            className="bivalente__corte"
            style={sitio}
            viewBox="0 0 8 8"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M1 1 7 7M7 1 1 7" />
          </svg>
        );
      })}
      <ol aria-hidden>
        {Array.from({ length: rondas }, (_, i) => (
          <li key={i} data-van={desde + i < ahora ? '' : undefined}>
            {desde + i + 1}
          </li>
        ))}
      </ol>
    </div>
  );
}

const Vista = ({ estado, escena, paso, pieza, relacion }: Props) => {
  const { numero, foto, primera, segunda } = estado;
  const seAlarga = escena === 'haz-de-red' || escena === 'libre';
  return (
    <Dibujo paso={paso}>
      <div className="bivalente">
        <p className="bivalente__nombres">
          <span>ronda {numero}</span>
          {MAQUINAS.map((maquina) => (
            <strong key={maquina}>{NOMBRES[maquina]}</strong>
          ))}
        </p>
        <UnaFila fila="dice" estado={estado} pieza={pieza} />
        <Mensajes reparto={primera} de="dice" a="propone" estado={estado} relacion={relacion}>
          primera mitad
        </Mensajes>
        <UnaFila fila="propone" estado={estado} pieza={pieza} />
        <Mensajes reparto={segunda} de="propone" a="queda" estado={estado} relacion={relacion}>
          segunda mitad, desempate {foto.desempate}
        </Mensajes>
        <UnaFila fila="queda" estado={estado} pieza={pieza} />
        <Vias estado={estado} pieza={pieza} rondas={VENTANA[seAlarga ? 'larga' : 'corta']} />
      </div>
    </Dibujo>
  );
};

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const empezarCon = (configuracion: Configuracion, maquina: Maquina, conUno: boolean): Configuracion => {
  const [a, b, c] = configuracion.valores;
  const bit = conUno ? 1 : 0;
  return {
    ...configuracion,
    valores: [maquina === 0 ? bit : a, maquina === 1 ? bit : b, maquina === 2 ? bit : c],
  };
};

export default registrarVista(mesaDeLasBivalentes, {
  Vista,
  viajes,
  ajustes: [
    ...MAQUINAS.map((maquina) => ({
      clase: 'activar' as const,
      id: `empieza-${NOMBRES[maquina]}`,
      rotulo: `${NOMBRES[maquina]} empieza con un 1`,
      leer: ({ valores }: Configuracion) => valores[maquina] === 1,
      poner: (configuracion: Configuracion, conUno: boolean) => empezarCon(configuracion, maquina, conUno),
    })),
    {
      clase: 'elegir',
      id: 'red',
      rotulo: 'Si no eliges tú, la red',
      opciones: [
        { valor: 'adversaria', rotulo: 'busca que dure la duda' },
        { valor: 'buena', rotulo: 'lo entrega todo a tiempo' },
      ],
      leer: ({ red }) => red,
      poner: (configuracion, red): Configuracion => ({
        ...configuracion,
        red: red === 'buena' ? 'buena' : 'adversaria',
      }),
    },
  ],
});
