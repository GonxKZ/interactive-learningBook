/**
 * Arriba, la línea tal como está escrita. Debajo, una tarjeta por cada trozo que se evalúa, y una flecha de cada uno a los que
 * tienen que esperarlo. Lo que no une una flecha puede ir en cualquier orden. Cada tarjeta lleva el sello del puesto que
 * le tocó.
 *
 * Al pie están todas las respuestas que puede dar la línea. Cada elección tacha las que ya no pueden salir.
 */
import type { Estado } from '#dominio/instrumentos/ins-ordenes-posibles/estado.ts';
import type { Evaluacion } from '#dominio/instrumentos/ins-ordenes-posibles/evaluacion.ts';
import { EXPRESIONES } from '#dominio/instrumentos/ins-ordenes-posibles/expresiones.ts';
import { mesaDeOrdenes } from '#dominio/instrumentos/ins-ordenes-posibles/instrumento.ts';
import {
  acabada,
  choques,
  evaluacionesDe,
  variablesDe,
} from '#dominio/instrumentos/ins-ordenes-posibles/ordenes.ts';
import { idDeEvaluacion, idDeVariable } from '#dominio/instrumentos/ins-ordenes-posibles/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import type { Medidas } from '../formas/comun.ts';
import { letrasDe } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustes } from './ajustes.ts';
import { argumentosDe, colocacionDe, comoEsta, flechasDe, segmentosDe } from './colocacion.ts';
import type { ComoEsta, Sitio } from './colocacion.ts';
import { respuestasDe } from './respuestas.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeOrdenes>;

// — La línea —————————————————————————————————————————————————————————————————————————————————————

function Linea({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { expresion, hechas } = estado;
  const ultima = hechas.at(-1);
  const medidas: Medidas = { '--letras': letrasDe(EXPRESIONES[expresion].linea) };
  const comoVa = (de: readonly string[]): string | undefined => {
    if (ultima !== undefined && de.includes(ultima)) return 'ahora';
    return de.some((id) => hechas.includes(id)) ? 'hecho' : undefined;
  };
  return (
    <p className="ordenes__linea" style={medidas} {...pieza('linea')}>
      {segmentosDe(expresion).map(({ texto, de }, i) => {
        // Al señalar una tarjeta se señala también su trozo.
        const senalado = de.some((id) => pieza(idDeEvaluacion(id))['data-senalada'] !== undefined);
        return (
          <span
            key={i}
            data-entero={de.length > 0 ? '' : undefined}
            data-va={comoVa(de)}
            data-senalado={senalado ? '' : undefined}
          >
            {texto}
          </span>
        );
      })}
    </p>
  );
}

// — Las tarjetas —————————————————————————————————————————————————————————————————————————————————

const enLaRejilla = ({ columna, fila, ancho }: Sitio, filas = 1): Medidas => ({
  gridColumn: `${columna + 1} / span ${ancho}`,
  gridRow: `${fila + 1} / span ${filas}`,
});

function loQueDice(estado: Estado, { id }: Evaluacion, { como }: ComoEsta): string {
  switch (como) {
    case 'puede':
      return 'puede ir';
    case 'espera':
      return 'espera';
    case 'nunca':
      return 'no se llega';
    case 'hecha': {
      const vale = estado.valores[id];
      return estado.lanzada === id ? 'excepción' : vale === undefined ? 'hecho' : `da ${vale}`;
    }
  }
}

function Tarjeta({
  estado,
  una,
  sitio,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly una: Evaluacion; readonly sitio: Sitio }) {
  const esta = comoEsta(estado, una.id);
  return (
    <span
      className="ordenes__tarjeta"
      style={enLaRejilla(sitio)}
      data-como={esta.como}
      data-ahora={estado.hechas.at(-1) === una.id ? '' : undefined}
      data-lanza={estado.lanzada === una.id ? '' : undefined}
      {...pieza(idDeEvaluacion(una.id))}
    >
      <span className="ordenes__nombre">
        <Marcado texto={una.corto ?? una.nombre} />
      </span>
      <span className="ordenes__estado">
        {esta.lugar > 0 && (
          <i className="ordenes__sello" aria-hidden>
            {esta.lugar}
          </i>
        )}
        <b data-valor>{loQueDice(estado, una, esta)}</b>
      </span>
    </span>
  );
}

/** Va por detrás de las tarjetas, desde la que acaba antes hasta el borde de la que la espera. */
function Flechas({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const { sitios } = colocacionDe(estado.expresion);
  return flechasDe(estado).map(({ desde, hacia, sentido }) => {
    const [sale, llega] = [sitios[desde], sitios[hacia]];
    if (sale === undefined || llega === undefined) return null;
    const medidas: Medidas =
      sentido === 'abajo'
        ? {
            gridColumn: `${sale.columna + 1} / span ${sale.ancho}`,
            gridRow: `${sale.fila + 1} / ${llega.fila + 1}`,
          }
        : { gridColumn: Math.min(sale.columna, llega.columna) + 1, gridRow: sale.fila + 1 };
    return (
      <i
        key={`${desde} ${hacia}`}
        className="ordenes__flecha"
        style={medidas}
        data-sentido={sentido}
        data-hecha={estado.hechas.includes(desde) ? '' : undefined}
        aria-hidden
        {...relacion(idDeEvaluacion(desde), idDeEvaluacion(hacia))}
      />
    );
  });
}

/** Entre dos columnas, una raya por cada pareja que toca la misma variable sin ningún orden. */
function Choques({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const { sitios } = colocacionDe(estado.expresion);
  const parejas = choques(estado).flatMap(({ una, otra }) => {
    const [izquierda, derecha] = [sitios[una], sitios[otra]];
    return izquierda === undefined || derecha === undefined ? [] : [{ una, otra, izquierda, derecha }];
  });
  if (parejas.length === 0) return null;
  const filas = 1 + Math.max(...parejas.flatMap(({ izquierda, derecha }) => [izquierda.fila, derecha.fila]));
  // Cada fila mide 2 y entre dos hay 1, como en la hoja.
  const alto = (fila: number): number => 3 * fila + 1;
  const medidas: Medidas = { gridRow: `1 / span ${filas}` };
  return (
    <span className="ordenes__choques" style={medidas} aria-hidden>
      <svg viewBox={`0 0 1 ${3 * filas - 1}`} preserveAspectRatio="none">
        {parejas.map(({ una, otra, izquierda, derecha }) => (
          <path
            key={`${una} ${otra}`}
            d={`M0 ${alto(izquierda.fila)}L1 ${alto(derecha.fila)}`}
            {...relacion(idDeEvaluacion(una), idDeEvaluacion(otra))}
          />
        ))}
      </svg>
    </span>
  );
}

function Trozos({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { columnas, filas, sitios } = colocacionDe(estado.expresion);
  const argumentos = argumentosDe(estado);
  const medidas: Medidas = { '--columnas': columnas, '--filas': filas };
  return (
    <div className="ordenes__trozos" style={medidas} data-con-marcos={argumentos.length > 0 ? '' : undefined}>
      {argumentos.map((uno) => (
        <span
          key={uno.numero}
          className="ordenes__argumento"
          style={enLaRejilla(uno, uno.filas)}
          data-como={uno.como}
        >
          <small>
            arg<span>umento</span> {uno.numero}
          </small>
        </span>
      ))}
      <Choques estado={estado} relacion={relacion} />
      <Flechas estado={estado} relacion={relacion} />
      {evaluacionesDe(estado).map((una) => {
        const sitio = sitios[una.id];
        return sitio === undefined ? null : (
          <Tarjeta key={una.id} estado={estado} una={una} sitio={sitio} pieza={pieza} />
        );
      })}
    </div>
  );
}

// — Las variables ————————————————————————————————————————————————————————————————————————————————

function Variables({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const suyas = Object.entries(variablesDe(estado));
  if (suyas.length === 0) return null;
  return (
    <div className="ordenes__variables">
      {suyas.map(([id, { nombre, valor, seLee }]) => {
        const vale = estado.variables[id] ?? valor;
        // El `A` que se queda sin dueño cuando la línea se abandona ya no lo libera nadie.
        const perdido = id === 'objeto' && vale === 1 && acabada(estado);
        return (
          <span key={id} className="ordenes__variable" {...pieza(idDeVariable(id))}>
            <span>
              <Marcado texto={nombre} />
            </span>
            <b className="formas-caja" data-marca={perdido ? 'mal' : undefined} data-valor>
              {seLee?.[vale] ?? vale}
            </b>
          </span>
        );
      })}
    </div>
  );
}

// — Las respuestas ———————————————————————————————————————————————————————————————————————————————

const MARCAS = {
  puede: undefined,
  'ya-no': 'apagada',
  sale: 'activa',
  fuera: 'mal',
  indefinido: 'mal',
} as const;

/** Debajo de cada una, los compiladores que la dan. Con la pregunta sin contestar están boca abajo. */
function Respuestas({
  estado,
  pieza,
  tapadas,
}: Pick<Props, 'estado' | 'pieza'> & { readonly tapadas: boolean }) {
  const fin = acabada(estado);
  return (
    <div className="ordenes__respuestas" data-tapadas={tapadas ? '' : undefined} {...pieza('salida')}>
      <span className="formas__titulo">{fin ? 'Ha salido' : 'Puede salir'}</span>
      <span className="ordenes__monton">
        {respuestasDe(estado).map(({ texto, como, compiladores }) => (
          <span key={texto} className="ordenes__respuesta" data-como={como}>
            <b className="formas-caja" data-marca={MARCAS[como]}>
              {texto}
            </b>
            <small>
              {compiladores.join(' y ')}
              {como === 'fuera' && ', fuera de la norma'}
            </small>
          </span>
        ))}
      </span>
    </div>
  );
}

function Vista({ estado, pieza, relacion, paso, medio, actuar }: Props) {
  return (
    <Dibujo paso={paso} mira="[data-ahora]">
      <Linea estado={estado} pieza={pieza} />
      <Trozos estado={estado} pieza={pieza} relacion={relacion} />
      <Variables estado={estado} pieza={pieza} />
      <Respuestas estado={estado} pieza={pieza} tapadas={medio === 'pantalla' && actuar === null} />
    </Dibujo>
  );
}

export default registrarVista(mesaDeOrdenes, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['dos-llamadas'],
});
