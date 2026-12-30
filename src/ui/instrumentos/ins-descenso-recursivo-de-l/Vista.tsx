/**
 * El programa, con una caja por cada nodo del árbol. Las cajas se cierran de dentro afuera, según las va haciendo el
 * analizador. Al lado, la escalera de reglas que están abiertas: cada una espera a la de más adentro.
 */
import { Fragment } from 'react';
import { mesaDelDescenso } from '#dominio/instrumentos/ins-descenso-recursivo-de-l/instrumento.ts';
import type { AccionDeGuion, ReglaAbierta, SucesoDeLectura } from '#dominio/lenguaje-l/index.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { useAsomar } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { encajar } from './cajas.ts';
import type { Renglon, Trozo } from './cajas.ts';

type Props = PropsDeVista<typeof mesaDelDescenso>;
type Reparte = Pick<Props, 'pieza'>;

/** El nombre de cada función del analizador, como se lee en la escalera. */
const NOMBRE: Readonly<Record<ReglaAbierta['regla'], string>> = {
  programa: 'programa',
  estructura: 'estructura',
  funcion: 'función',
  regla: 'regla',
  firma: 'firma',
  tipo: 'tipo',
  bloque: 'bloque',
  ligadura: 'declaración',
  asignacion: 'asignación',
  si: 'si',
  para: 'para',
  devuelve: 'devuelve',
  'expresion-suelta': 'sentencia',
  expresion: 'expresión',
  inicializadores: 'campos',
};

/** Lo más honda que llega a ser la pila en toda la historia, para guardarle el sitio. */
const masHonda = (guion: readonly SucesoDeLectura[]): number => {
  let [honda, ahora] = [0, 0];
  for (const { tipo } of guion) {
    if (tipo === 'abre') ahora += 1;
    if (tipo === 'cierra') ahora -= 1;
    honda = Math.max(honda, ahora);
  }
  return honda;
};

interface Leyendo extends Reparte {
  /** Los nodos que ya están hechos, y el último. */
  readonly hechos: ReadonlySet<number>;
  readonly ultimo: number | null;
  readonly lugar: number;
}

function UnTrozo({ que, nivel, ...leyendo }: Leyendo & { readonly que: Trozo; readonly nivel: number }) {
  const { hechos, ultimo, lugar, pieza } = leyendo;
  if (que.clase === 'comentario') return <i>{que.texto}</i>;
  if (que.clase === 'ficha')
    return (
      <code
        data-leida={que.numero < lugar ? '' : undefined}
        data-actual={que.numero === lugar ? '' : undefined}
      >
        {que.texto}
      </code>
    );
  const hecha = hechos.has(que.id);
  return (
    <span
      className="descenso__caja"
      data-hecha={hecha ? '' : undefined}
      data-ultima={que.id === ultimo ? '' : undefined}
      data-larga={que.renglones.length > 1 ? '' : undefined}
      data-hoja={esHoja(que.renglones) ? '' : undefined}
      data-par={nivel % 2 === 0 ? '' : undefined}
      {...(hecha ? pieza(`nodo-${que.id}`) : {})}
    >
      <Renglones renglones={que.renglones} nivel={nivel + 1} {...leyendo} />
    </span>
  );
}

/** De una sola ficha: un nombre, un número, un tipo. */
const esHoja = ([uno, ...mas]: readonly Renglon[]): boolean =>
  mas.length === 0 && uno?.length === 1 && uno[0]?.clase === 'ficha';

const esLlave = ([uno, ...mas]: Renglon): boolean =>
  mas.length === 0 && uno?.clase === 'ficha' && (uno.texto === '{' || uno.texto === '}');

function Renglones({
  renglones,
  nivel,
  ...leyendo
}: Leyendo & {
  readonly renglones: readonly Renglon[];
  /** En cuántas cajas está metido. */
  readonly nivel: number;
}) {
  return renglones.map((renglon, i) => (
    <span key={i} className="descenso__renglon" data-llave={esLlave(renglon) ? '' : undefined}>
      {renglon.map((que, j) => (
        <Fragment key={j}>
          {/* Las fichas van pegadas en el texto, y sin esto el navegador no sabe por dónde partir el renglón. */}
          {que.separado && j > 0 && <wbr />}
          <span data-separado={que.separado && j > 0 ? '' : undefined}>
            <UnTrozo que={que} nivel={nivel} {...leyendo} />
          </span>
        </Fragment>
      ))}
    </span>
  ));
}

/** Las reglas abiertas, de la de fuera a la de dentro. Cada una es un escalón más abajo. */
function Escalera({
  pila,
  sitio,
  pieza,
}: Reparte & { readonly pila: readonly ReglaAbierta[]; readonly sitio: number }) {
  return (
    <div className="descenso__escalera" {...pieza('pila')}>
      <p>
        Reglas abiertas <b data-valor>{pila.length}</b>
      </p>
      <div className="descenso__escalones">
        {pila.map(({ numero, regla }, nivel) => {
          const suya: Medidas = { '--nivel': nivel };
          return (
            <span
              key={numero}
              className="descenso__escalon"
              data-trabaja={nivel === pila.length - 1 ? '' : undefined}
              style={suya}
              {...pieza(`regla-${numero}`)}
            >
              {NOMBRE[regla]}
            </span>
          );
        })}
        {/* El sitio de las que faltan, hasta la más honda. */}
        {Array.from({ length: sitio - pila.length }, (_, i) => (
          <i key={`falta-${i}`} aria-hidden="true" />
        ))}
      </div>
    </div>
  );
}

/** La ficha que está mirando, y si es un operador que se está pensando, con qué fuerza atrae. */
function LaQueMira({ estado: { vista }, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { fichas, lugar, comparacion } = vista;
  return (
    <p className="descenso__mira" {...pieza(`ficha-${lugar}`)}>
      Mira{' '}
      {lugar === fichas.length - 1 ? (
        <b data-valor>el final</b>
      ) : (
        <code data-valor>{fichas[lugar]?.escrita.replaceAll('`', '')}</code>
      )}
      {comparacion !== null && (
        <small>
          {comparacion.fuerza} {comparacion.entra ? '≥' : '<'} {comparacion.minimo}
        </small>
      )}
    </p>
  );
}

function Vista({ estado, pieza, paso, medio }: Props) {
  const { guion, vista } = estado;
  const { texto, fichas, nodos, lugar, pila, errores } = vista;
  const programa = useAsomar<HTMLDivElement>('[data-actual]', paso);
  const todos = guion.flatMap((suceso) => (suceso.tipo === 'nodo' ? [suceso.nodo] : []));
  const conErrores = errores.length > 0 || guion.some(({ tipo }) => tipo === 'error');
  const leyendo: Leyendo = {
    pieza,
    lugar,
    hechos: new Set(nodos.map(({ id }) => id)),
    ultimo: guion[estado.hechos - 1]?.tipo === 'nodo' ? (nodos.at(-1)?.id ?? null) : null,
  };
  return (
    <div
      className="descenso banco__desliza"
      data-con-errores={conErrores ? '' : undefined}
      data-en-papel={medio === 'papel' ? '' : undefined}
    >
      <div ref={programa} className="descenso__programa banco__desliza">
        <Renglones renglones={encajar(texto, fichas, todos)} nivel={0} {...leyendo} />
      </div>
      <div className="descenso__lado">
        <LaQueMira estado={estado} pieza={pieza} />
        <Escalera pila={pila} sitio={masHonda(guion)} pieza={pieza} />
      </div>
      {conErrores && (
        <div className="descenso__errores banco__desliza">
          {errores.map(({ mensaje, tramo }, i) => (
            <p key={i} {...pieza(`error-${i}`)}>
              Línea {tramo.inicio.linea}. <Marcado texto={mensaje} />
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

const AJUSTES: readonly Ajuste<Props['configuracion']>[] = [
  {
    id: 'programa',
    clase: 'texto',
    rotulo: 'El programa',
    ayuda: 'Prueba a quitar un paréntesis o un punto y coma.',
    renglones: 9,
    leer: ({ fuente }) => fuente,
    poner: (con, fuente) => (fuente.trim() === '' ? { error: 'Escribe algo que leer.' } : { ...con, fuente }),
  },
];

export default registrarVista(mesaDelDescenso, {
  Vista,
  ajustes: AJUSTES,
  ajustables: ['la-regla-suelo'],
  acciones: ({ vista }): readonly AccionDeGuion[] => (vista.pila.length > 0 ? ['salir'] : []),
});
