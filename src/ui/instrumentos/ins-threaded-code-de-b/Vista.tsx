/**
 * Una asignación ejecutada siguiendo un hilo. Con la lista, el hilo va cosiendo las direcciones con los trozos de código
 * a los que apuntan. Con el árbol, baja y sube por las ramas. Con instrucciones cae recto, porque no hay que ir a buscar
 * nada. Los saltos son los tirones que da.
 */
import { mesaDelHilo } from '#dominio/instrumentos/ins-threaded-code-de-b/instrumento.ts';
import { idDelTrozo, TROZOS } from '#dominio/instrumentos/ins-threaded-code-de-b/motor.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-threaded-code-de-b/motor.ts';
import {
  arbolDe,
  listaDe,
  nodosDe,
  pasosDe,
  PROGRAMAS,
} from '#dominio/instrumentos/ins-threaded-code-de-b/programas.ts';
import type { Rama } from '#dominio/instrumentos/ins-threaded-code-de-b/programas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { colocarArbol } from '../formas/arbol.ts';
import type { NodoDeArbol } from '../formas/arbol.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDelHilo>;
type Suceso = Props['sucesos'][number];
type Parte = Pick<Props, 'estado' | 'pieza' | 'relacion'>;

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

/** Si una orden está hecha, es la siguiente o aún espera. */
const comoVa = (lugar: number, hechos: number): 'hecha' | 'toca' | 'espera' =>
  lugar < hechos ? 'hecha' : lugar === hechos ? 'toca' : 'espera';

/** De un lado a otro, saliendo y llegando de frente. */
const curva = (x: number, y: number, hastaX: number, hastaY: number): string =>
  `M${x} ${y}C50 ${y} 50 ${hastaY} ${hastaX} ${hastaY}`;

const LOS_TROZOS = Object.entries(TROZOS);

/** Una marca por cada tirón del hilo. */
function Tirones({ cuantos }: { readonly cuantos: number }) {
  const medidas: Medidas = { '--tirones': cuantos };
  return <i className="hilo__tirones" style={medidas} />;
}

/** La lista a un lado y los trozos al otro. El hilo entra en cada trozo por arriba y sale por abajo. */
function ConLista({ estado, pieza, relacion }: Parte) {
  const { programa, hechos } = estado;
  const lista = listaDe(programa);
  const deLaOrden = (lugar: number): number => ((lugar + 0.5) * 100) / lista.length;
  const delTrozo = (id: string): number =>
    ((LOS_TROZOS.findIndex(([, cual]) => id === `trozos/${cual}`) + 0.5) * 100) / LOS_TROZOS.length;
  const enUso = hechos === 0 ? undefined : lista[hechos - 1];
  return (
    <div className="hilo__telar">
      <div className="hilo__lista">
        {lista.map((orden, lugar) => (
          <span
            key={lugar}
            className="hilo__orden"
            data-va={comoVa(lugar, hechos)}
            data-actual={si(lugar === hechos - 1)}
            {...pieza(`programa/${lugar}`)}
          >
            <i>{lugar + 1}</i>
            <b data-valor>{orden.trozo}</b>
            {orden.dato !== null && <code>{orden.dato}</code>}
          </span>
        ))}
      </div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {lista.map((orden, lugar) => {
          const trozo = delTrozo(idDelTrozo(orden));
          const hecho = lugar < hechos;
          return (
            <g key={lugar} data-hecho={si(hecho)} data-ahora={si(lugar === hechos - 1)}>
              {hecho && lugar + 1 < lista.length && (
                <path d={curva(100, trozo + 1.75, 0, deLaOrden(lugar + 1))} />
              )}
              <path
                d={curva(0, deLaOrden(lugar), 100, trozo - 1.75)}
                {...relacion(`programa/${lugar}`, idDelTrozo(orden))}
              />
            </g>
          );
        })}
      </svg>
      <div className="hilo__trozos">
        {LOS_TROZOS.map(([trozo, cual]) => {
          const id = `trozos/${cual}`;
          const sirve = lista.some((orden) => idDelTrozo(orden) === id);
          const marca: Marca | undefined =
            enUso !== undefined && idDelTrozo(enUso) === id ? 'activa' : sirve ? undefined : 'apagada';
          const veces = lista.filter((orden, lugar) => lugar < hechos && idDelTrozo(orden) === id).length;
          return (
            <span key={cual} className="formas-caja" data-marca={marca} {...pieza(id)}>
              <b data-valor>{trozo}</b>
              <Tirones cuantos={veces} />
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Las instrucciones, una detrás de otra. El hilo las atraviesa sin salirse. */
function ConInstrucciones({ estado, pieza }: Parte) {
  const { programa, hechos } = estado;
  const { instrucciones } = PROGRAMAS[programa];
  const medidas: Medidas = { '--hechas': hechos / instrucciones.length };
  return (
    <div className="hilo__seguidas" style={medidas}>
      {instrucciones.map(({ texto }, lugar) => (
        <span
          key={texto}
          className="hilo__instruccion"
          data-va={comoVa(lugar, hechos)}
          data-actual={si(lugar === hechos - 1)}
          {...pieza(`programa/${lugar}`)}
        >
          <code data-valor>{texto}</code>
        </span>
      ))}
    </div>
  );
}

/** Lo que hay de una planta a otra y lo que mide un nodo, en `rem`. */
const PLANTA = 2.75;
const NODO = 1.625;

const alArbol = ({ camino, texto, hijos }: Rama): NodoDeArbol => ({
  id: `programa/${camino}`,
  texto,
  hijos: hijos.map(alArbol),
});

/** El árbol, y el paseo que hay que dar por él cada vez. Al bajar, el hilo va por un lado de la rama, y al subir, por el otro. */
function ConArbol({ estado, pieza, relacion }: Parte) {
  const { programa, hechos } = estado;
  const arbol = arbolDe(programa);
  const { nodos, plantas } = colocarArbol([alArbol(arbol)]);
  const alto = (plantas - 1) * PLANTA + NODO;
  const dados = pasosDe(programa, 'arbol').slice(0, hechos);
  const ultimo = dados.at(-1);
  const puestos = new Map(nodosDe(arbol).map(({ camino, orden }) => [`programa/${camino}`, orden + 1]));
  const ha = (tipo: 'entra' | 'sale', id: string): boolean =>
    dados.some((paso) => paso.tipo === tipo && `programa/${paso.rama.camino}` === id);
  const esAhora = (tipo: 'entra' | 'sale', id: string): boolean =>
    ultimo?.tipo === tipo && `programa/${ultimo.rama.camino}` === id;
  /** Las ramas, de cada nodo al que cuelga de él. */
  const ramas = nodos.flatMap(({ nodo: { id }, x, nivel, padre }) =>
    padre === null
      ? []
      : [
          {
            id,
            padre: padre.nodo.id,
            raya: `M${padre.x * 100} ${padre.nivel * PLANTA + NODO / 2}L${x * 100} ${nivel * PLANTA + NODO / 2}`,
          },
        ],
  );
  const marcaDe = (id: string): Marca | undefined => {
    if (esAhora('entra', id) || esAhora('sale', id)) return 'activa';
    if (!ha('entra', id)) return 'vacia';
    return ha('sale', id) ? undefined : 'usada';
  };
  const medidas: Medidas = { '--alto': `${alto}rem` };
  return (
    <div className="hilo__arbol" style={medidas}>
      <svg viewBox={`0 0 100 ${alto}`} preserveAspectRatio="none" aria-hidden="true">
        {ramas.map(({ id, padre, raya }) => (
          <path key={id} d={raya} {...relacion(padre, id)} />
        ))}
      </svg>
      {(['entra', 'sale'] as const).map((tipo) => (
        <svg
          key={tipo}
          data-paseo={tipo}
          viewBox={`0 0 100 ${alto}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {ramas
            .filter(({ id }) => ha(tipo, id))
            .map(({ id, raya }) => (
              <path key={id} d={raya} data-ahora={si(esAhora(tipo, id))} />
            ))}
        </svg>
      ))}
      {nodos.map(({ nodo: { id, texto }, x, nivel }) => {
        const sitio: Medidas = { '--x': x, '--y': `${nivel * PLANTA}rem` };
        return (
          <span key={id} className="hilo__nodo" style={sitio} {...pieza(id)}>
            <b className="formas-caja" data-marca={marcaDe(id)} data-valor>
              {texto}
            </b>
            {ha('sale', id) && <i>{puestos.get(id)}</i>}
          </span>
        );
      })}
    </div>
  );
}

const MANERAS = { lista: ConLista, arbol: ConArbol, instrucciones: ConInstrucciones };

/** Las casillas que llega a haber en la pila con cada programa. */
const EN_LA_PILA = { 'una-suma': 3, 'una-cuenta': 4 } as const;

function Cuentas({ estado, pieza }: Parte) {
  const { programa, manera, pila, registro, marco, saltos } = estado;
  const sitio = Math.max(EN_LA_PILA[programa], pila.length);
  return (
    <div className="hilo__cuentas">
      {manera === 'instrucciones' ? (
        <p {...pieza('registro')}>
          <span>Registro</span>
          <b className="formas-caja" data-marca={registro === null ? 'vacia' : undefined} data-valor>
            {registro ?? '\u00a0'}
          </b>
        </p>
      ) : (
        <p {...pieza('pila')}>
          <span>Pila</span>
          {Array.from({ length: sitio }, (_, lugar) => {
            const casilla = pila[lugar];
            return (
              <b key={lugar} className="formas-caja" data-marca={casilla === undefined ? 'vacia' : undefined}>
                {casilla === undefined ? '\u00a0' : typeof casilla === 'number' ? casilla : `→${casilla}`}
              </b>
            );
          })}
        </p>
      )}
      <p {...pieza('marco')}>
        <span>Variables</span>
        {(['a', 'x', 'y'] as const).map((nombre) => (
          <span key={nombre} className="hilo__variable">
            {nombre} <b data-valor={nombre === 'a' ? '' : undefined}>{marco[nombre]}</b>
          </span>
        ))}
      </p>
      <p {...pieza('saltos')}>
        <span>Saltos</span>
        <b data-valor>{saltos}</b>
        <Tirones cuantos={saltos} />
      </p>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, paso, pieza } = props;
  const Suya = MANERAS[estado.manera];
  return (
    <Dibujo paso={paso}>
      <p className="hilo__programa">
        <code {...pieza('programa')}>{PROGRAMAS[estado.programa].texto}</code>
        {estado.manera === 'lista' && <span {...pieza('trozos')}>trozos</span>}
      </p>
      <Cede minimo={6}>
        <div className="hilo__sitio">
          <Suya {...props} />
        </div>
      </Cede>
      <Cuentas {...props} />
    </Dibujo>
  );
}

/** Los datos que se mueven: de las variables o del programa a la pila o al registro, y al final a la variable. */
function viajesDe(suceso: Suceso, { hechos, marco }: Estado): readonly Viaje[] {
  if (suceso.tipo === 'hace' && suceso.orden !== null) {
    const { orden, paso } = suceso;
    const desde = paso.tipo === 'sale' ? `programa/${paso.rama.camino}` : `programa/${hechos - 1}`;
    switch (orden.trozo) {
      case 'dirección':
        return [{ desde, hacia: 'pila', que: `→${orden.dato}` }];
      case 'valor':
        return [{ desde: 'marco', hacia: 'pila', que: String(marco[orden.dato]) }];
      case 'número':
        return [{ desde, hacia: 'pila', que: String(orden.dato) }];
      case 'guarda':
        return [{ desde: 'pila', hacia: 'marco', que: String(marco.a) }];
      case 'más':
      case 'menos':
      case 'por':
        return [];
    }
  }
  if (suceso.tipo !== 'ejecuta') return [];
  const { orden = '', de = '' } = /^(?<orden>\w+) (?<de>\S+),/u.exec(suceso.texto)?.groups ?? {};
  if (de === 'r0') return [{ desde: 'registro', hacia: 'marco', que: String(marco.a) }];
  if (de === 'x' || de === 'y')
    return [{ desde: 'marco', hacia: 'registro', que: `${orden === 'mul' ? '× ' : ''}${marco[de]}` }];
  return [{ desde: `programa/${hechos - 1}`, hacia: 'registro', que: de.replace('$', '') }];
}

export default registrarVista(mesaDelHilo, {
  Vista,
  viajes: ({ sucesos, estado }) => sucesos.flatMap((suceso) => viajesDe(suceso, estado)),
  acciones: ({ programa, manera }): readonly Accion[] => [
    ...(['lista', 'arbol', 'instrucciones'] as const)
      .filter((otra) => otra !== manera)
      .map((otra): Accion => ({ tipo: 'cambia-la-manera', manera: otra })),
    { tipo: 'cambia-el-programa', programa: programa === 'una-suma' ? 'una-cuenta' : 'una-suma' },
  ],
});
