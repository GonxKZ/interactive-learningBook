/**
 * La comparación se escribe con fichas, y en cada renglón está de otra manera. `a` es redonda, `b` es cuadrada, y así se ve que
 * en el último han cambiado de sitio. Al lado, la clase, con un hueco para cada operador, que se toca para ponerlo o quitarlo.
 */
import type { MouseEvent } from 'react';
import {
  candidatosReescritos,
  comoEsta,
  devueltoEnCodigo,
  haAcabado,
  idDeForma,
  idDeFuncion,
  laRespuesta,
  loDevuelto,
  loQueFalta,
} from '#dominio/instrumentos/ins-candidatos-reescritos/instrumento.ts';
import type { ComoEsta } from '#dominio/instrumentos/ins-candidatos-reescritos/instrumento.ts';
import {
  ALTURAS,
  cualVale,
  formasDe,
  FUNCIONES,
} from '#dominio/instrumentos/ins-candidatos-reescritos/reescribir.ts';
import type { Forma, Operando, Pega } from '#dominio/instrumentos/ins-candidatos-reescritos/reescribir.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof candidatosReescritos>;

/** `viene` son los `rem` que recorre la ficha para llegar a su sitio en este paso. */
const Ficha = ({ operando, viene = 0 }: { readonly operando: Operando; readonly viene?: number }) => {
  const medidas: Medidas = { '--viene': `${viene}rem` };
  return (
    <b className="quien-ficha" data-cual={operando} style={medidas}>
      {operando}
    </b>
  );
};

/** Una manera de escribirla, ficha a ficha. */
function Escrita({
  forma,
  operador,
  cruzan,
}: {
  readonly forma: Forma;
  readonly operador: Props['estado']['pregunta']['operador'];
  /** En este paso se acaban de cambiar de sitio. */
  readonly cruzan: boolean;
}) {
  const { que, llama, izquierda, derecha } = forma;
  const conOtro = que !== 'escrita' && operador !== '==';
  const [abre, cierra] =
    operador === '!='
      ? ['!(', ')']
      : que === 'reescrita'
        ? ['(', `) ${operador} 0`]
        : [`0 ${operador} (`, ')'];
  return (
    <span className="quien-escrita">
      {conOtro && <span>{abre}</span>}
      <Ficha operando={izquierda} viene={cruzan ? 4 : 0} />
      <i>{llama}</i>
      <Ficha operando={derecha} viene={cruzan ? -4 : 0} />
      {conOtro && <span>{cierra}</span>}
    </span>
  );
}

const PORQUE_NO: Readonly<Record<Pega, (llama: Forma['llama']) => string>> = {
  'no-la-hay': (llama) => `no hay \`${llama}\``,
  'no-es-altura': () => '`15` no tiene métodos',
  'hay-un-distinto': () => 'lo impide el `!=`',
};
const COMO: Readonly<Record<Exclude<ComoEsta, 'no-vale'>, string>> = {
  'sin-mirar': '',
  vale: 'vale',
  elegida: 'esta es la que se usa',
  detras: 'vale, y va detrás',
};
const NOMBRES: Readonly<Record<Forma['que'], string>> = {
  escrita: 'Tal como está',
  reescrita: 'Con otro operador',
  'al-reves': 'Del revés',
};

function LasFormas({ estado, sucesos, paso, pieza }: Pick<Props, 'estado' | 'sucesos' | 'paso' | 'pieza'>) {
  const { pregunta } = estado;
  const [ahora] = sucesos;
  const mirada = ahora?.tipo === 'mirar' ? ahora.forma.que : null;
  const formas = formasDe(pregunta);
  const medidas: Medidas = { '--este': paso };
  return (
    <div className="quien-formas" style={medidas}>
      {(['escrita', 'reescrita', 'al-reves'] as const).map((que) => {
        const forma = formas.find((una) => una.que === que);
        if (forma === undefined)
          return (
            <p key={que} className="quien-forma" data-como="no-se-prueba">
              <span className="quien-escrita">
                <Marcado texto="Con `<=>` no se prueba nunca." />
              </span>
              <small>{NOMBRES[que]}</small>
            </p>
          );
        const como = comoEsta(estado, que);
        const pega = cualVale(forma, pregunta);
        const dice = como === 'no-vale' ? (pega === null ? '' : PORQUE_NO[pega](forma.llama)) : COMO[como];
        return (
          <p
            key={que}
            className="quien-forma"
            data-como={como}
            data-actual={mirada === que ? '' : undefined}
            {...pieza(idDeForma(que))}
          >
            <Escrita
              forma={forma}
              operador={pregunta.operador}
              cruzan={que === 'al-reves' && mirada === que}
            />
            <small>
              {NOMBRES[que]}
              {dice !== '' && (
                <span>
                  {', '}
                  <Marcado texto={dice} />
                </span>
              )}
            </small>
          </p>
        );
      })}
    </div>
  );
}

function LaClase({ estado, sucesos, pieza, actuar }: Pick<Props, 'estado' | 'sucesos' | 'pieza' | 'actuar'>) {
  const { tiene } = estado.pregunta;
  const [ahora] = sucesos;
  const seMira = ahora?.tipo === 'mirar' ? ahora.forma.llama : null;
  const contesta = loDevuelto(estado)?.forma.llama;
  return (
    <div className="quien-clase">
      <p {...pieza('clase')}>
        <code>struct Altura</code>
      </p>
      <div className="quien-funciones">
        {FUNCIONES.map((funcion) => (
          <span
            key={funcion}
            className="quien-funcion"
            data-esta={tiene.includes(funcion) ? '' : undefined}
            data-mirada={seMira === funcion ? '' : undefined}
            data-contesta={contesta === funcion ? '' : undefined}
            {...pieza(idDeFuncion(funcion))}
            onClick={
              actuar === null
                ? undefined
                : (evento: MouseEvent) => {
                    evento.preventDefault();
                    actuar({ tipo: 'cambiar', funcion });
                  }
            }
          >
            {funcion}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Lo que ha devuelto la función, y la cuenta que falta. */
function enQueQueda(estado: Props['estado']): readonly [string, string] {
  const dice = loDevuelto(estado);
  if (dice === null)
    return haAcabado(estado) ? ['No vale ninguna.', 'No compila.'] : ['Todavía no ha contestado nadie.', ''];
  const devuelve = `\`${dice.llamada}\` devuelve \`${devueltoEnCodigo(dice)}\`.`;
  const respuesta = laRespuesta(estado);
  if (respuesta === null) return [devuelve, `Falta \`${loQueFalta(dice, estado.pregunta)}\`.`];
  return [devuelve, `La respuesta es ${respuesta ? 'verdadero' : 'falso'}.`];
}

function Vista({ estado, sucesos, paso, pieza, actuar }: Props) {
  const { izquierda, operador, derecha } = estado.pregunta;
  const [devuelve, fin] = enQueQueda(estado);
  return (
    <Dibujo paso={paso}>
      <div className="quien">
        <p className="quien-pregunta" {...pieza('pregunta')}>
          <span className="quien-escrita">
            <Ficha operando={izquierda} />
            <i>{operador}</i>
            <Ficha operando={derecha} />
          </span>
          <small>
            {[izquierda, derecha]
              .map((uno) => (uno === '15' ? '15 es un int' : `${uno} mide ${ALTURAS[uno]} m`))
              .join(', ')}
          </small>
        </p>
        <LaClase estado={estado} sucesos={sucesos} pieza={pieza} actuar={actuar} />
        <LasFormas estado={estado} sucesos={sucesos} paso={paso} pieza={pieza} />
      </div>
      <p className="quien-respuesta" {...pieza('respuesta')}>
        <span>
          <Marcado texto={devuelve} />
        </span>
        <strong>
          <Marcado texto={fin === '' ? '\u00A0' : fin} />
        </strong>
      </p>
    </Dibujo>
  );
}

export default registrarVista(candidatosReescritos, { Vista, ajustes });
