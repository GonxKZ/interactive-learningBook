/**
 * La tabla entera, con un candado por cada sitio que puede ser constante, y debajo la casilla que se está probando: lo que
 * hay en la memoria y sus cuatro líneas. En ese orden, para que en un teléfono se vean a la vez la línea que se ejecuta y
 * lo que cambia.
 *
 * Un tipo son dos candados, el de la letra y el del puntero de en medio. En la memoria hay otros dos, que son de verdad:
 * los de los objetos que nacieron constantes. El hueco está en que `q` puede creer una cosa y ser otra.
 */
import { LINEAS, TIPOS } from '#dominio/instrumentos/ins-tabla-de-calificacion/estado.ts';
import type { Estado, Linea, Objeto, Tipo } from '#dominio/instrumentos/ins-tabla-de-calificacion/estado.ts';
import { mesaDeLaTabla } from '#dominio/instrumentos/ins-tabla-de-calificacion/instrumento.ts';
import { esConstante, nombreDe, posibles } from '#dominio/instrumentos/ins-tabla-de-calificacion/memoria.ts';
import {
  CANDADOS,
  compila,
  seAdmite,
  veredicto,
} from '#dominio/instrumentos/ins-tabla-de-calificacion/reglas.ts';
import { codigoDe, idDeCasilla, idDeLinea } from '#dominio/instrumentos/ins-tabla-de-calificacion/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { Dibujo, Zonas } from '../formas/Dibujo.tsx';
import { ajustes } from './ajustes.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLaTabla>;

// — Las marcas ———————————————————————————————————————————————————————————————————————————————————

const MARCAS = {
  si: 'M1.5 6.5L4.75 9.75 10.5 2.5',
  no: 'M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5',
  puede: 'M3.5 2L9 6 3.5 10',
} as const;

const Marca = ({ cual }: { readonly cual: keyof typeof MARCAS }) => (
  <svg className="calificacion__marca" data-cual={cual} viewBox="0 0 12 12" aria-hidden>
    <path d={MARCAS[cual]} />
  </svg>
);

const Candado = ({ cerrado }: { readonly cerrado: boolean }) => (
  <svg
    className="calificacion__candado"
    data-cerrado={cerrado ? '' : undefined}
    viewBox="0 0 12 14"
    aria-hidden
  >
    <path d={cerrado ? 'M3.25 6.5V4a2.75 2.75 0 0 1 5.5 0v2.5' : 'M3.25 6.5V3.5a2.75 2.75 0 0 1 5.5 0'} />
    <rect x="1.5" y="6.5" width="9" height="6.5" rx="1" />
  </svg>
);

/** Un tipo, con el candado de la letra delante y el del puntero de en medio detrás, como se escriben. */
const Candados = ({ tipo }: { readonly tipo: Tipo }) => (
  <span className="calificacion__tipo">
    <Candado cerrado={CANDADOS[tipo].letra} />
    <Candado cerrado={CANDADOS[tipo].medio} />
  </span>
);

// — La tabla —————————————————————————————————————————————————————————————————————————————————————

function Tabla({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="calificacion__tabla" {...pieza('tabla')}>
      <span className="calificacion__esquina">
        <small>de</small>
        <small>a</small>
      </span>
      {TIPOS.map((a) => (
        <span key={a} className="calificacion__columna">
          <Candados tipo={a} />
        </span>
      ))}
      {TIPOS.map((de) => (
        <div key={de} className="calificacion__fila">
          <Candados tipo={de} />
          {TIPOS.map((a) => {
            const cual = veredicto(de, a, estado.lenguaje);
            return (
              <span
                key={a}
                className="calificacion__casilla"
                data-veredicto={cual}
                data-probando={de === estado.de && a === estado.a ? '' : undefined}
                {...pieza(idDeCasilla(de, a))}
              >
                <Marca cual={compila(cual) ? 'si' : 'no'} />
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// — El programa ——————————————————————————————————————————————————————————————————————————————————

function comoVa(estado: Estado, cual: Linea): 'hecha' | 'puede' | 'no' | 'queda' {
  if (estado.hechas.includes(cual)) return 'hecha';
  if (!seAdmite(cual, estado.de, estado.a)) return 'no';
  return posibles(estado).includes(cual) ? 'puede' : 'queda';
}

function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const conMolde = !compila(veredicto(estado.de, estado.a, estado.lenguaje));
  return (
    <div className="calificacion__programa" {...pieza('programa')}>
      {LINEAS.map((cual) => {
        const como = comoVa(estado, cual);
        const obligada = cual === 'convertir' && conMolde;
        return (
          <span
            key={cual}
            className="calificacion__linea"
            data-como={como}
            data-ahora={estado.hechas.at(-1) === cual ? '' : undefined}
            {...pieza(idDeLinea(cual))}
          >
            <Marca cual={como === 'no' || obligada ? 'no' : como === 'hecha' ? 'si' : 'puede'} />
            <code>{codigoDe(cual, estado.a)}</code>
            {cual === 'convertir' && <small>{obligada ? 'a la fuerza, con un molde' : 'compila'}</small>}
          </span>
        );
      })}
    </div>
  );
}

// — La memoria ———————————————————————————————————————————————————————————————————————————————————

function Letra({
  estado,
  cual,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly cual: Exclude<Objeto, 'p'> }) {
  return (
    <span
      className="calificacion__objeto"
      data-objeto={cual}

      data-rota={estado.rota === cual ? '' : undefined}
      {...pieza(cual)}
    >
      <code>{nombreDe(cual, estado.a)}</code>
      <Candado cerrado={esConstante(estado, cual)} />
      <b data-valor>{`'${estado[cual]}'`}</b>
    </span>
  );
}

function Memoria({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const hayQ = estado.hechas.includes('convertir');
  return (
    <div className="calificacion__memoria">
      <span
        className="calificacion__objeto"
        data-objeto="q"
        data-falta={hayQ ? undefined : ''}
        {...pieza('q')}
      >
        <code>q</code>
        <Candados tipo={estado.a} />
        <b data-valor>{hayQ ? '&p' : 'aún no'}</b>
      </span>
      {hayQ && <i className="calificacion__flecha" data-a="p" aria-hidden {...relacion('q', 'p')} />}
      <span
        className="calificacion__objeto"
        data-objeto="p"
        data-rota={estado.rota === 'p' ? '' : undefined}
        {...pieza('p')}
      >
        <code>p</code>
        <Candado cerrado={esConstante(estado, 'p')} />
        <b data-valor>&amp;{nombreDe(estado.p, estado.a)}</b>
      </span>
      <i className="calificacion__flecha" data-a={estado.p} aria-hidden {...relacion('p', estado.p)} />
      <Letra estado={estado} cual="letra" pieza={pieza} />
      <Letra estado={estado} cual="otra" pieza={pieza} />
    </div>
  );
}

function Vista({ estado, pieza, relacion, paso }: Props) {
  return (
    <Dibujo paso={paso} mira="[data-ahora]">
      <Zonas ancho={12}>
        <div className="calificacion__entera">
          <Tabla estado={estado} pieza={pieza} />
          <p className="calificacion__clave">
            El primer candado es el de la letra y el segundo, el del puntero.
          </p>
        </div>
        <div className="calificacion__prueba">
          <Memoria estado={estado} pieza={pieza} relacion={relacion} />
          <Programa estado={estado} pieza={pieza} />
        </div>
      </Zonas>
    </Dibujo>
  );
}

export default registrarVista(mesaDeLaTabla, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['elige-dos-tipos'],
});
