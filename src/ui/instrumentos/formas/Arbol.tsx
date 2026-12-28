/**
 * Un árbol. Si cabe a lo ancho va de pie, con la raíz arriba. Si no, tendido: un nodo por renglón y cada hijo más
 * adentro que su padre, como el índice de un libro. Lo decide la hoja de estilos, sin medir nada con código.
 */
import { colocarArbol } from './arbol.ts';
import type { NodoColocado, NodoDeArbol } from './arbol.ts';
import { letrasDe, loMasLargo, siSeToca } from './comun.ts';
import type { Medidas, Reparte, Une } from './comun.ts';

const sitio = ({ x, nivel, renglon }: NodoColocado): Medidas => ({
  '--x': x,
  '--nivel': nivel,
  '--renglon': renglon,
});

const recorrido = (hijo: NodoColocado, padre: NodoColocado): Medidas => ({
  ...sitio(hijo),
  '--desde-x': Math.min(hijo.x, padre.x),
  '--largo-x': Math.abs(hijo.x - padre.x),
  '--baja': hijo.renglon - padre.renglon,
  '--letras-de-la-rama': letrasDe(hijo.nodo.rama ?? ''),
});

export function Arbol({
  raices,
  cifras,
  hojas,
  plantas,
  nodos: cuantos,
  letrasDeRama = 1,
  pieza,
  relacion,
}: {
  readonly raices: readonly NodoDeArbol[];
  /** Las letras que caben en cada nodo, las mismas en toda la historia. */
  readonly cifras: number;
  /** Lo que llega a haber en toda la historia. Sin ellas, el árbol cambia de alto al crecer. */
  readonly hojas?: number;
  readonly plantas?: number;
  readonly nodos?: number;
  /** Las letras de lo más largo que llega a decir una rama. Tendido, de ellas sale lo que se mete cada nivel. */
  readonly letrasDeRama?: number;
  readonly pieza: Reparte;
  /** Si el motor declara que cada padre se relaciona con sus hijos, la rama lo enseña al tocar uno de los dos. */
  readonly relacion?: Une;
}) {
  const colocado = colocarArbol(raices);
  const { nodos } = colocado;
  const medidas: Medidas = {
    '--cifras': cifras,
    '--ramas': Math.max(letrasDeRama, loMasLargo(nodos.map(({ nodo }) => nodo.rama ?? ''))),
    '--hojas': Math.max(1, hojas ?? 0, colocado.hojas),
    '--plantas': Math.max(plantas ?? 0, colocado.plantas),
    '--nodos': Math.max(cuantos ?? 0, nodos.length),
  };
  return (
    <div className="formas-arbol" style={medidas}>
      <div className="formas-arbol__copa">
        {nodos.map((hijo) => {
          const { nodo, padre } = hijo;
          return padre === null ? null : (
            <i
              key={`rama ${nodo.id}`}
              className="formas-rama"
              data-lado={hijo.x < padre.x ? 'izquierda' : hijo.x > padre.x ? 'derecha' : 'abajo'}
              style={recorrido(hijo, padre)}
              {...relacion?.(padre.nodo.id, nodo.id)}
            >
              {nodo.rama !== undefined && <small>{nodo.rama}</small>}
            </i>
          );
        })}
        {nodos.map((colocadoAsi) => {
          const { id, texto, marca } = colocadoAsi.nodo;
          return (
            <span
              key={id}
              className="formas-nodo formas-caja"
              data-marca={marca}
              style={sitio(colocadoAsi)}
              {...siSeToca(pieza, id)}
            >
              <b data-valor>{texto}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}
