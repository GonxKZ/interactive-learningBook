/**
 * Como la clave de una guía de campo. Arriba, la línea que hay que leer, o el símbolo si la pone el lector. Debajo, lo que
 * se ha contestado y la pregunta que toca. Después, una línea por cada oficio, y las que no cuadran se van tachando.
 *
 * En cada línea se subraya lo que hay que mirar para contestar.
 */
import {
  contestadas,
  enTrozos,
  nodoEn,
  oficiosDe,
} from '#dominio/instrumentos/ins-buscador-del-atlas/clave.ts';
import { SIMBOLOS } from '#dominio/instrumentos/ins-buscador-del-atlas/estado.ts';
import type { Configuracion, Estado, Simbolo } from '#dominio/instrumentos/ins-buscador-del-atlas/estado.ts';
import { mesaDelAtlas } from '#dominio/instrumentos/ins-buscador-del-atlas/instrumento.ts';
import {
  CLAVE,
  FUERA,
  LINEAS,
  OFICIOS,
  SE_ESCRIBE,
} from '#dominio/instrumentos/ins-buscador-del-atlas/oficios.ts';
import type { Destino, Linea } from '#dominio/instrumentos/ins-buscador-del-atlas/oficios.ts';
import { comoVa } from '#dominio/instrumentos/ins-buscador-del-atlas/piezas.ts';
import {
  comoSeLeeEnElDibujo,
  HAZ_LA_FICHA,
  idDeOficio,
  loQueHace,
  NO_ESTA,
} from '#dominio/instrumentos/ins-buscador-del-atlas/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { useAsomar } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDelAtlas>;

/** Con el símbolo marcado, y subrayado lo que se mira en las preguntas que ya han salido. */
const Codigo = ({ linea, preguntas }: { readonly linea: Linea; readonly preguntas: number }) => (
  <code>
    {enTrozos(linea).map(({ texto, esSimbolo, pista }, i) =>
      esSimbolo ? (
        <mark key={i}>{texto}</mark>
      ) : (
        <span key={i} data-pista={pista !== null && pista < preguntas ? '' : undefined}>
          {texto}
        </span>
      ),
    )}
  </code>
);

// — La clave —————————————————————————————————————————————————————————————————————————————————————

/** Lo contestado, y debajo la pregunta que toca o lo que ha salido. Las copias que guardan el sitio no son el dato. */
function Renglones({
  estado,
  esCopia = false,
}: {
  readonly estado: Pick<Estado, 'simbolo' | 'problema' | 'camino'>;
  readonly esCopia?: boolean;
}) {
  const nodo = nodoEn(estado);
  const dato = esCopia ? {} : { 'data-valor': '' };
  return (
    <>
      {contestadas(estado).map(({ pregunta, dice }) => (
        <p key={pregunta} className="clave__contestada">
          {pregunta}{' '}
          <b>
            <Marcado texto={dice} />
          </b>
        </p>
      ))}
      {nodo === FUERA ? (
        <p className="clave__sale">
          <b {...dato}>{NO_ESTA}</b> {HAZ_LA_FICHA}
        </p>
      ) : typeof nodo === 'string' ? (
        <p className="clave__sale">
          <b {...dato}>
            <Marcado texto={loQueHace(nodo)} />
          </b>{' '}
          {comoSeLeeEnElDibujo(nodo, estado.problema)}
        </p>
      ) : (
        <p className="clave__pregunta">
          <b {...dato}>{nodo.pregunta}</b>
        </p>
      )}
    </>
  );
}

/** Todas las maneras de llegar hasta el final. */
const finales = (nodo: Destino, hechas: readonly number[] = []): readonly (readonly number[])[] =>
  typeof nodo === 'string'
    ? [hechas]
    : nodo.respuestas.flatMap(({ sigue }, cual) => finales(sigue, [...hechas, cual]));

/** Ocupa siempre lo que el más largo, y así las líneas no se mueven al contestar. */
const Clave = ({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="clave__preguntas" {...pieza('clave')}>
    {finales(CLAVE[estado.simbolo]).map((camino) => (
      <div key={camino.join()} data-callado aria-hidden>
        <Renglones estado={{ ...estado, camino }} esCopia />
      </div>
    ))}
    <div>
      <Renglones estado={estado} />
    </div>
  </div>
);

// — Las líneas ———————————————————————————————————————————————————————————————————————————————————

/** Las líneas que se ven siempre. Si no caben todas se deslizan, y la que sale queda a la vista. */
const MINIMO: Medidas = { '--minimo': 4 };

function Oficios({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const contestando = estado.camino.length;
  const lista = useAsomar<HTMLDivElement>('[data-como="es este"]', estado.camino.join());
  return (
    <div ref={lista} className="clave__oficios formas__cede banco__desliza" style={MINIMO}>
      {oficiosDe(estado.simbolo).map((oficio) => {
        const como = comoVa(estado, oficio);
        return (
          <span key={oficio} className="clave__oficio" data-como={como} {...pieza(idDeOficio(oficio))}>
            <svg viewBox="0 0 16 16" aria-hidden>
              {como === 'descartado' && <path d="M4 4l8 8M12 4l-8 8" />}
              {como === 'es este' && <path d="M3 8.5l3.5 3.5L13 4.5" />}
              {como === 'puede ser' && <circle cx="8" cy="8" r="2.5" />}
            </svg>
            <Codigo linea={OFICIOS[oficio]} preguntas={contestando} />
          </span>
        );
      })}
    </div>
  );
}

function Vista({ estado, pieza, paso }: Props) {
  const { simbolo, problema, camino } = estado;
  const nodo = nodoEn(estado);
  // Se señala también lo que hay que mirar para la pregunta que está sin contestar.
  const preguntas = camino.length + (typeof nodo === 'string' ? 0 : 1);
  return (
    <Dibujo paso={paso} mira=".clave__pregunta, .clave__sale">
      <div className="clave" data-de-la-linea={problema === null ? undefined : ''}>
        {problema === null ? (
          <span className="clave__simbolo" aria-hidden>
            {SE_ESCRIBE[simbolo]}
          </span>
        ) : (
          <span className="clave__linea" {...pieza('linea')}>
            <Codigo linea={LINEAS[problema]} preguntas={preguntas} />
          </span>
        )}
        <Clave estado={estado} pieza={pieza} />
      </div>
      <Oficios estado={estado} pieza={pieza} />
    </Dibujo>
  );
}

const simboloDe = (valor: string, siNo: Simbolo): Simbolo => SIMBOLOS.find((uno) => uno === valor) ?? siNo;

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'simbolo',
    rotulo: 'El símbolo',
    opciones: SIMBOLOS.map((valor) => ({ valor, rotulo: `\`${SE_ESCRIBE[valor]}\`` })),
    leer: ({ simbolo }) => simbolo,
    poner: (configuracion, valor) => ({
      ...configuracion,
      simbolo: simboloDe(valor, configuracion.simbolo),
    }),
  },
];

export default registrarVista(mesaDelAtlas, { Vista, ajustes, ajustables: ['tu-simbolo'] });
