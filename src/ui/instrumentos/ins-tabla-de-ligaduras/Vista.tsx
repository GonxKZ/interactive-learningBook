/**
 * La tabla del capítulo, puesta de pie. Cada columna es un argumento y cada fila, una función. Donde se liga hay suelo, y
 * donde no, un hueco por el que se cae a la siguiente. Las fichas cuadradas son lvalues, que tienen un sitio en la memoria. Las
 * redondas son rvalues. Las que no se pueden cambiar van rayadas.
 *
 * Tocar el nombre de una función la quita o la pone. Tocar el tipo de las variables las cambia de `int` a `double`, y entonces
 * lo que se queda en cada función es un `int` recién hecho.
 */
import type { MouseEvent } from 'react';
import { insTablaDeLigaduras } from '#dominio/instrumentos/ins-tabla-de-ligaduras/instrumento.ts';
import {
  ARGUMENTOS,
  CLASES,
  comoSeEscribe,
  probar,
  REFERENCIAS,
} from '#dominio/instrumentos/ins-tabla-de-ligaduras/ligar.ts';
import type { Argumento, Referencia, Tipo } from '#dominio/instrumentos/ins-tabla-de-ligaduras/ligar.ts';
import { idDeArgumento, idDeCelda, idDeFuncion } from '#dominio/instrumentos/ins-tabla-de-ligaduras/motor.ts';
import type { Accion, Altura } from '#dominio/instrumentos/ins-tabla-de-ligaduras/motor.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';

type Props = PropsDeVista<typeof insTablaDeLigaduras>;
type Comunes = Pick<Props, 'estado' | 'pieza'>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
/** Lo que hace al tocarla, sin que se abra además su nota. */
const alTocar = (actuar: Props['actuar'], accion: Accion) =>
  actuar === null
    ? undefined
    : (evento: MouseEvent) => {
        evento.preventDefault();
        actuar(accion);
      };

/** Lo que pone en la ficha: la variable de la que sale, o el número. */
const loQueLleva = (argumento: Argumento, tipo: Tipo): string => {
  if (argumento === 'literal') return comoSeEscribe(argumento, tipo);
  return argumento === 'n' || argumento === 'mover-n' ? 'n' : 'c';
};

/** Un argumento, si está a esa altura. */
function Ficha({
  argumento,
  a,
  estado,
  pieza,
}: Comunes & { readonly argumento: Argumento; readonly a: Altura }) {
  const { tipo, bolas } = estado;
  const { en, quieta } = bolas[argumento];
  if (en !== a) return null;
  const nuevo = tipo === 'double' && quieta && en !== 'suelo';
  const { lvalue, constante } = CLASES[argumento];
  return (
    <i
      className="ligadura-ficha"
      data-clase={lvalue && !nuevo ? 'lvalue' : 'rvalue'}
      data-constante={si(constante && !nuevo)}
      data-cae={si(!quieta)}
      data-nuevo={si(nuevo)}
      {...pieza(idDeArgumento(argumento))}
    >
      <b data-valor>{nuevo ? 'int' : loQueLleva(argumento, tipo)}</b>
    </i>
  );
}

const Declaracion = ({ estado: { tipo }, pieza, actuar }: Comunes & Pick<Props, 'actuar'>) => (
  <p className="ligadura-declaracion">
    <code>
      <b
        data-valor
        data-se-toca={si(actuar !== null)}
        {...pieza('tipo')}
        onClick={alTocar(actuar, { tipo: 'cambiar-de-tipo', a: tipo === 'int' ? 'double' : 'int' })}
      >
        {tipo}
      </b>{' '}
      n;
    </code>
    <code>
      const <b>{tipo}</b> c;
    </code>
  </p>
);

/** «std::move(n)» se parte por el único sitio en el que se deja leer. */
const Cabecera = ({ argumento, tipo }: { readonly argumento: Argumento; readonly tipo: Tipo }) => {
  const escrito = comoSeEscribe(argumento, tipo);
  const { lvalue, constante } = CLASES[argumento];
  return (
    <span className="ligadura-cabecera">
      <code>
        {escrito.startsWith('std::') ? (
          <>
            std::
            <wbr />
            {escrito.slice('std::'.length)}
          </>
        ) : (
          escrito
        )}
      </code>
      <small>
        {lvalue ? 'lvalue' : 'rvalue'}
        {constante && ' const'}
      </small>
    </span>
  );
};

function Funcion({
  referencia,
  estado,
  pieza,
  actuar,
}: Comunes & Pick<Props, 'actuar'> & { readonly referencia: Referencia }) {
  const { tipo, puestas, bolas } = estado;
  const puesta = puestas[referencia];
  return (
    <div className="ligadura-funcion" data-puesta={si(puesta)}>
      <span
        className="ligadura-nombre"
        data-se-toca={si(actuar !== null)}
        {...pieza(idDeFuncion(referencia))}
        onClick={alTocar(actuar, { tipo: 'quitar-o-poner', funcion: referencia })}
      >
        <i aria-hidden="true">{puesta ? '✓' : ' '}</i>
        <code data-valor>f({referencia})</code>
      </span>
      {ARGUMENTOS.map((argumento) => {
        const { cabe } = probar(argumento, tipo, referencia);
        return (
          <span
            key={argumento}
            className="ligadura-celda"
            data-cabe={si(cabe)}
            {...pieza(idDeCelda(referencia, argumento))}
          >
            {bolas[argumento].en === referencia ? (
              <Ficha argumento={argumento} a={referencia} estado={estado} pieza={pieza} />
            ) : (
              <small>{cabe ? 'sí' : 'no'}</small>
            )}
          </span>
        );
      })}
    </div>
  );
}

function Vista({ estado, paso, pieza, actuar }: Props) {
  const comunes = { estado, pieza };
  return (
    <Dibujo paso={paso} mira=".ligadura-ficha[data-cae]">
      <div className="ligadura">
        <Declaracion {...comunes} actuar={actuar} />
        <div className="ligadura-fila">
          {ARGUMENTOS.map((argumento) => (
            <Cabecera key={argumento} argumento={argumento} tipo={estado.tipo} />
          ))}
        </div>
        <div className="ligadura-fila" data-altura="arriba">
          {ARGUMENTOS.map((argumento) => (
            <span key={argumento}>
              <Ficha argumento={argumento} a="arriba" {...comunes} />
            </span>
          ))}
        </div>
        {REFERENCIAS.map((referencia) => (
          <Funcion key={referencia} referencia={referencia} {...comunes} actuar={actuar} />
        ))}
        <div className="ligadura-fila" data-altura="suelo">
          <small>no compila</small>
          {ARGUMENTOS.map((argumento) => (
            <span key={argumento}>
              <Ficha argumento={argumento} a="suelo" {...comunes} />
            </span>
          ))}
        </div>
      </div>
    </Dibujo>
  );
}

export default registrarVista(insTablaDeLigaduras, { Vista });
