/**
 * El programa, con el trozo que se está mirando subrayado, y debajo la igualdad que sale de él. Arriba, el tipo de lo que
 * se llama, y abajo, cómo se usa, abiertos en parejas. De cada pareja sale lo que es una letra.
 */
import { mesaDelAlgoritmo } from '#dominio/instrumentos/ins-algoritmo-w/instrumento.ts';
import { motor, ver } from '#dominio/instrumentos/ins-algoritmo-w/motor.ts';
import type { EnLaMesa } from '#dominio/instrumentos/ins-algoritmo-w/motor.ts';
import { dentroDe, escribir, leer, partirPor } from '#dominio/instrumentos/ins-algoritmo-w/programa.ts';
import type { Nodo } from '#dominio/instrumentos/ins-algoritmo-w/programa.ts';
import { comoEnMl, entero, escribirTipo, sueltas } from '#dominio/instrumentos/ins-algoritmo-w/tipos.ts';
import type { Tipo } from '#dominio/instrumentos/ins-algoritmo-w/tipos.ts';
import type { Igualdad, Paso } from '#dominio/instrumentos/ins-algoritmo-w/traza.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { casar } from './casar.ts';

type Props = PropsDeVista<typeof mesaDelAlgoritmo>;
type Reparte = Pick<Props, 'pieza'>;

/** De qué trozo del programa habla un paso. El último habla de todo. */
const nodoDe = (paso: Paso | null): number | null => {
  switch (paso?.tipo) {
    case 'entra':
    case 'nombra':
      return paso.conocidos.at(-1)?.nodo ?? null;
    case 'copia':
      return paso.nodo;
    case 'iguala':
      return paso.igualdad.nodo;
    case 'acaba':
    case undefined:
      return null;
  }
};

function Programa({
  mesa,
  nodo,
  pieza,
}: Reparte & { readonly mesa: EnLaMesa; readonly nodo: number | null }) {
  const [antes, suyo, detras] = partirPor(mesa.arbol, nodo ?? 0);
  return (
    <p className="algoritmo-w__programa" {...pieza('programa')}>
      <code>
        {antes}
        {suyo !== '' && <mark>{suyo}</mark>}
        {detras}
      </code>
    </p>
  );
}

const nombreDe = (nodo: Nodo): string => {
  if (nodo.clase === 'funcion') return `fn ${nodo.parametro}`;
  if (nodo.clase === 'let') return `let ${nodo.nombre}`;
  return nodo.clase === 'pareja' ? '( , )' : escribir(nodo);
};

const enRenglones = (nodo: Nodo, nivel = 0): readonly { readonly nodo: Nodo; readonly nivel: number }[] => [
  { nodo, nivel },
  ...dentroDe(nodo).flatMap((uno) => enRenglones(uno, nivel + 1)),
];

/** El programa abierto en trozos, cada uno con su tipo. Se van llenando de dentro afuera. Solo a página entera. */
function Trozos({
  mesa: { arbol, ultimo },
  nodo,
}: {
  readonly mesa: EnLaMesa;
  readonly nodo: number | null;
}) {
  return (
    <div className="algoritmo-w__trozos">
      <Cede minimo={6}>
        {enRenglones(arbol).map(({ nodo: uno, nivel }) => {
          const suyo = ultimo?.tipos[uno.numero - 1] ?? null;
          const sangria: Medidas = { '--nivel': nivel };
          return (
            <p key={uno.numero} style={sangria} data-actual={uno.numero === nodo ? '' : undefined}>
              <code>{nombreDe(uno)}</code>
              {suyo === null ? <s /> : <b>{escribirTipo(entero(suyo, ultimo?.sabido ?? []))}</b>}
            </p>
          );
        })}
      </Cede>
    </div>
  );
}

/** Los dos tipos de una igualdad, o el original y su copia. Encima pone qué es el de arriba, y debajo, el de abajo. */
function Casados({
  de,
  uno,
  otro,
  abajo,
}: Record<'uno' | 'otro', Tipo> & {
  readonly de: string;
  /** Qué es el de abajo. */
  readonly abajo: string;
}) {
  return (
    <>
      <p>
        Lo que es <code>{de}</code>
      </p>
      <p className="algoritmo-w__casados">
        {casar(uno, otro).map((trozo, lugar) =>
          typeof trozo === 'string' ? (
            <code key={lugar}>{trozo.trim()}</code>
          ) : (
            <span key={lugar} className="formas-caja" data-como={trozo.como}>
              <code>{trozo.uno}</code>
              <i>{trozo.como === 'choca' ? '≠' : '='}</i>
              <code>{trozo.otro}</code>
            </span>
          ),
        )}
      </p>
      <p>{abajo}</p>
    </>
  );
}

function Suelto({ tipo }: { readonly tipo: string }) {
  return (
    <p className="algoritmo-w__casados">
      <span className="formas-caja">
        <code>{tipo}</code>
      </span>
    </p>
  );
}

/** Lo que se está haciendo, en grande. Al señalar una igualdad de antes, esa. */
function LoDeAhora({ paso, mirada }: { readonly paso: Paso | null; readonly mirada: Igualdad | undefined }) {
  if (mirada !== undefined)
    return <Casados de={mirada.llamado} uno={mirada.uno} otro={mirada.otro} abajo="Cómo se usa aquí" />;
  switch (paso?.tipo) {
    case undefined:
      return <p>Todavía no se sabe nada.</p>;
    case 'entra':
      return (
        <>
          <p>
            De <code>{paso.nombre}</code> no se sabe nada
          </p>
          <Suelto tipo={`t${paso.numero}`} />
        </>
      );
    case 'nombra':
      return (
        <>
          <p>
            Lo que es <code>{paso.nombre}</code>
          </p>
          <Suelto tipo={escribirTipo(paso.suyo)} />
        </>
      );
    case 'copia':
      return (
        <Casados de={paso.nombre} uno={paso.original} otro={paso.suyo} abajo="Copiado, con letras nuevas" />
      );
    case 'iguala':
      return null;
    case 'acaba':
      return (
        <>
          <p>El tipo de todo es</p>
          <Suelto tipo={escribirTipo(paso.suyo, comoEnMl(sueltas(paso.suyo, [])))} />
        </>
      );
  }
}

function Vista({ estado, paso, pieza, relacion }: Props) {
  const mesa = ver(estado);
  const { pasos, ultimo } = mesa;
  const final = pasos.at(-1);
  const igualdades = ultimo?.igualdades ?? [];
  const sabido = ultimo?.sabido ?? [];
  const senalada = (atributo: 'data-senalada' | 'data-elegida'): number =>
    igualdades.findIndex((_, lugar) => pieza(`igualdades/${lugar + 1}`)[atributo] !== undefined);
  const mirada = [senalada('data-senalada'), senalada('data-elegida')].find((lugar) => lugar !== -1);
  const cual = mirada ?? (ultimo?.tipo === 'iguala' ? igualdades.length - 1 : -1);
  const enLaMesa = igualdades[cual];
  const nodo = enLaMesa?.nodo ?? nodoDe(ultimo);
  const conNombre = new Set(
    pasos.flatMap((uno) => (uno.tipo === 'nombra' ? (uno.conocidos.at(-1)?.nodo ?? []) : [])),
  );
  const medidas: Medidas = {
    '--letras': final?.sabido.length ?? 0,
    '--nombres': final?.conocidos.length ?? 0,
  };
  const valor = (id: string): string | null => motor.examinar(estado, id)?.valor ?? null;
  const [tipo, ejecucion] = [valor('tipo'), valor('ejecucion')];
  return (
    <Dibujo paso={paso} {...(tipo !== null && { mira: '.algoritmo-w__final' })}>
      <Programa mesa={mesa} nodo={nodo} pieza={pieza} />
      <div className="algoritmo-w__cuerpo" style={medidas}>
        <div className="algoritmo-w__iguala">
          <i {...relacion('programa', 'igualdades')} />
          <div className="algoritmo-w__grupo" {...pieza('igualdades')}>
            <span>Igualdades</span>
            {(final?.igualdades ?? []).map((_, lugar) =>
              lugar < igualdades.length ? (
                <span
                  key={lugar}
                  className="formas-caja"
                  data-marca={lugar === cual ? 'usada' : undefined}
                  {...pieza(`igualdades/${lugar + 1}`)}
                >
                  {lugar + 1}
                </span>
              ) : (
                <span key={lugar} className="formas-caja" data-marca="vacia" />
              ),
            )}
          </div>
          <div className="algoritmo-w__ahora">
            <LoDeAhora paso={ultimo} mirada={enLaMesa} />
          </div>
          <i {...relacion('igualdades', 'letras')} />
        </div>
        <div className="algoritmo-w__grupo algoritmo-w__letras banco__desliza" {...pieza('letras')}>
          <span>Letras</span>
          {sabido.map((lo, lugar) => (
            <span
              key={lugar}
              className="algoritmo-w__letra formas-caja"
              data-marca={lo === null ? 'vacia' : undefined}
              data-actual={lugar === sabido.length - 1 ? '' : undefined}
              {...pieza(`letras/t${lugar + 1}`)}
            >
              <code>t{lugar + 1}</code>
              {lo !== null && <b data-valor>{escribirTipo(entero(lo, sabido))}</b>}
            </span>
          ))}
        </div>
        <div className="algoritmo-w__grupo algoritmo-w__nombres" {...pieza('nombres')}>
          <span>Nombres</span>
          {(ultimo?.conocidos ?? []).map(({ nombre, nodo: deQuien, tipo: suyo, libres }) => (
            <span key={deQuien} className="algoritmo-w__nombre" {...pieza(`nombres/${deQuien}`)}>
              <code>{nombre}</code>
              <b data-valor>{escribirTipo(entero(suyo, sabido))}</b>
              {conNombre.has(deQuien) && <small>{libres.length > 0 ? 'se copia' : 'no se copia'}</small>}
            </span>
          ))}
        </div>
      </div>
      <Trozos mesa={mesa} nodo={nodo} />
      <div className="algoritmo-w__final">
        {tipo === null ? (
          <p data-falta="">
            Su tipo <s />
          </p>
        ) : (
          <p {...pieza('tipo')}>
            Su tipo <b data-valor>{tipo.replaceAll('`', '')}</b>
          </p>
        )}
        {ejecucion === null ? (
          <p data-falta="">
            Al ejecutarlo <s />
          </p>
        ) : (
          <p {...pieza('ejecucion')}>
            Al ejecutarlo{' '}
            <b data-valor>{ejecucion.replace(/^\p{Lu}/u, (inicial) => inicial.toLowerCase())}</b>
          </p>
        )}
      </div>
    </Dibujo>
  );
}

const ajustes: readonly Ajuste<Props['configuracion']>[] = [
  {
    id: 'programa',
    rotulo: 'El programa',
    ayuda: 'Funciones, `let`, parejas, sumas y cajas.',
    clase: 'texto',
    renglones: 3,
    leer: ({ programa }) => programa,
    poner: (configuracion, programa) => {
      const lectura = leer(programa);
      return lectura.bien ? { ...configuracion, programa } : { error: lectura.motivo };
    },
  },
  {
    id: 'restriccion',
    rotulo: 'Con la restricción de valores',
    ayuda: 'En un `let` solo quedan libres las letras de lo que ya es un valor.',
    clase: 'activar',
    leer: ({ restriccion }) => restriccion,
    poner: (configuracion, restriccion) => ({ ...configuracion, restriccion }),
  },
];

export default registrarVista(mesaDelAlgoritmo, { Vista, ajustes, ajustables: ['el-tuyo'] });
