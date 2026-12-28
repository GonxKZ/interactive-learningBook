/**
 * La lista de parejas es una sarta: fichas con un agujero, y un hilo que pasa por aquellas en las que se busca, desde la
 * primera. Al lado, lo que está a medias, con cada parte cambiada por su valor en cuanto se sabe. La chapa de cada cálculo
 * dice por qué ficha empieza su hilo, y la lleva también una función que se haya guardado con su lista.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { comoExpresion } from '#dominio/instrumentos/ins-eval-de-1960/evaluador.ts';
import type { Apunte, Pareja, Valor } from '#dominio/instrumentos/ins-eval-de-1960/evaluador.ts';
import { mesaDelEval } from '#dominio/instrumentos/ins-eval-de-1960/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-eval-de-1960/motor.ts';
import { listaDe, parejasVivas, pilaDe, recorrer } from '#dominio/instrumentos/ins-eval-de-1960/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import { abreviar, aMedias } from './a-medias.ts';
import { ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof mesaDelEval>;
type Estado = Props['estado'];

/** Las letras que caben en media página: en un cálculo, en lo que vale un nombre y en el resultado. */
const CABEN = { calculo: 27, valor: 19, resultado: 20 } as const;

const medidas = (suyas: Readonly<Record<`--${string}`, number>>): CSSProperties => ({ ...suyas });
const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);
const idDePareja = (numero: number): IdPieza => `lista/pareja-${numero}`;
const idDeNivel = (lugar: number): IdPieza => `pila/nivel-${lugar}`;

/** De un funarg se escribe la función: que lleva su lista lo dice la chapa. */
const escribirValor = (valor: Valor, letras: number): string =>
  abreviar(valor.tipo === 'funarg' ? valor.funarg.funcion : comoExpresion(valor), letras);

const hechoDe = ({ historia, paso }: Estado): Apunte['hecho'] | undefined =>
  historia.apuntes[paso - 1]?.hecho;

/** Los que llega a haber en toda la historia, para guardarles el sitio. */
function sitios(estado: Estado): { readonly niveles: number; readonly parejas: number } {
  const { apuntes } = estado.historia;
  return {
    niveles: Math.max(1, ...apuntes.map(({ pila }) => pila.length)),
    parejas: Math.max(1, ...[...apuntes, null].map((_, paso) => parejasVivas({ ...estado, paso }).length)),
  };
}

/** Por qué ficha empieza el hilo de una lista. */
const Chapa = ({ desde }: { readonly desde: Pareja | null }) => (
  <i className="sarta-chapa" data-vacia={si(desde === null)}>
    {desde === null ? '' : desde.numero}
  </i>
);

/** Lo que vale algo. Una función guardada con su lista lleva la chapa de esa lista. */
const Dato = ({ valor, letras }: { readonly valor: Valor; readonly letras: number }) => (
  <b data-valor>
    {escribirValor(valor, letras)}
    {valor.tipo === 'funarg' && <Chapa desde={valor.funarg.suya} />}
  </b>
);

function Medias({ estado, sitio, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly sitio: number }) {
  const pila = pilaDe(estado);
  const falla = hechoDe(estado)?.tipo === 'falla';
  return (
    <div className="sarta-pila" style={medidas({ '--sitio': sitio })}>
      {pila.map((nivel, lugar) => {
        const ultimo = lugar === pila.length - 1;
        return (
          <div
            key={lugar}
            className="sarta-nivel"
            data-marca={ultimo ? (falla ? 'mal' : 'activa') : undefined}
            style={medidas({ '--lugar': lugar })}
            {...pieza(idDeNivel(lugar))}
          >
            <code>
              {aMedias(estado, lugar, CABEN.calculo).map(({ texto, como }, i) =>
                como === null ? (
                  texto
                ) : (
                  <span key={i} data-como={como}>
                    {como === 'hueco' ? '' : texto}
                  </span>
                ),
              )}
            </code>
            <Chapa desde={nivel.lista} />
          </div>
        );
      })}
    </div>
  );
}

/** Las fichas del hilo por las que se ha pasado al buscar, y si se ha encontrado el nombre en la última. */
function busqueda(hecho: Apunte['hecho'] | undefined, hilo: readonly Pareja[]): readonly [number, boolean] {
  if (hecho?.tipo === 'encuentra') return [hecho.saltadas + 1, true];
  return hecho?.tipo === 'falla' && hecho.fallo.tipo === 'sin-nombre' ? [hilo.length, false] : [0, false];
}

function Lista({
  estado,
  sitio,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'pieza' | 'relacion'> & { readonly sitio: number }) {
  const vivas = parejasVivas(estado);
  const hilo = [...recorrer(listaDe(estado))];
  const [pasadas, hallada] = busqueda(hechoDe(estado), hilo);
  const vistos = new Set<string>();
  const tapadas = new Set(hilo.filter(({ nombre }) => vistos.size === vistos.add(nombre).size));
  const renglon = (pareja: Pareja): number => vivas.indexOf(pareja);
  const [primera] = hilo;
  return (
    <div className="sarta-lista" style={medidas({ '--sitio': sitio })}>
      {primera === undefined ? null : (
        <i
          className="sarta-cabo"
          style={medidas({ '--lugar': renglon(primera) })}
          {...relacion('lista', idDePareja(primera.numero))}
        />
      )}
      {hilo.slice(0, -1).map((pareja, i) => {
        const siguiente = hilo[i + 1] ?? pareja;
        return (
          <i
            key={pareja.numero}
            className="sarta-hilo"
            data-pasa={si(i + 1 < pasadas)}
            style={medidas({
              '--lugar': renglon(siguiente),
              '--salta': renglon(pareja) - renglon(siguiente),
            })}
            {...relacion(idDePareja(pareja.numero), idDePareja(siguiente.numero))}
          />
        );
      })}
      {vivas.map((pareja, lugar) => {
        const { numero, nombre, valor } = pareja;
        const enElHilo = hilo.indexOf(pareja);
        const mirada = enElHilo !== -1 && enElHilo < pasadas;
        return (
          <div
            key={numero}
            className="sarta-ficha"
            data-marca={mirada ? (hallada && enElHilo === pasadas - 1 ? 'activa' : 'usada') : undefined}
            data-suelta={si(enElHilo === -1)}
            data-tapada={si(tapadas.has(pareja))}
            style={medidas({ '--lugar': lugar })}
            {...pieza(idDePareja(numero))}
          >
            <i className="sarta-chapa">{numero}</i>
            <code>{nombre}</code>
            <Dato valor={valor} letras={CABEN.valor} />
          </div>
        );
      })}
      {vivas.length === 0 && <span className="sarta-vacia">vacía</span>}
    </div>
  );
}

function Vista({ estado, paso, pieza, relacion }: Props) {
  const { historia } = estado;
  const ultimo = historia.apuntes[estado.paso - 1]?.ultimo ?? null;
  const { niveles, parejas } = sitios(estado);
  return (
    <Dibujo paso={paso}>
      <p className="sarta-programa">
        <code {...pieza('programa')}>{estado.programa}</code>
      </p>
      <p className="sarta-cabeza" data-de="pila">
        <span {...pieza('pila')}>a medias</span>
        <span
          className="sarta-vale"
          data-vacio={si(ultimo === null)}
          data-final={si(estado.paso === historia.apuntes.length && ultimo !== null)}
          {...pieza('ultimo')}
        >
          vale {ultimo === null ? <b data-valor>—</b> : <Dato valor={ultimo} letras={CABEN.resultado} />}
        </span>
      </p>
      <Cede minimo={3}>
        <Medias estado={estado} sitio={niveles} pieza={pieza} />
      </Cede>
      <p className="sarta-cabeza" data-de="lista">
        <span {...pieza('lista')}>la lista de parejas</span>
      </p>
      <Lista estado={estado} sitio={parejas} pieza={pieza} relacion={relacion} />
    </Dibujo>
  );
}

/** El valor va de la ficha en la que estaba al cálculo que lo pedía, y del que acaba al que lo esperaba. */
function viajes({
  sucesos,
  anterior,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const [antes, ahora] = [pilaDe(anterior).length, pilaDe(estado).length];
  const encima = ahora === 0 ? 'ultimo' : idDeNivel(ahora - 1);
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'apunte') return [];
    const { hecho } = suceso.apunte;
    switch (hecho.tipo) {
      case 'encuentra':
        return [
          {
            desde: idDePareja(hecho.pareja.numero),
            hacia: encima,
            que: escribirValor(hecho.pareja.valor, CABEN.valor),
          },
        ];
      case 'calcula':
      case 'sale':
        return antes === 0
          ? []
          : [{ desde: idDeNivel(antes - 1), hacia: encima, que: escribirValor(hecho.valor, CABEN.valor) }];
      case 'entra': {
        const nuevas = [...recorrer(listaDe(estado))].slice(0, hecho.nombres.length);
        return nuevas.map(({ numero, valor }) => ({
          desde: idDeNivel(antes - 1),
          hacia: idDePareja(numero),
          que: escribirValor(valor, CABEN.valor),
        }));
      }
      case 'empieza':
      case 'falla':
      case 'prueba':
      case 'se-lleva-la-lista':
      case 'tal-cual':
        return [];
    }
  });
}

export default registrarVista(mesaDelEval, { Vista, viajes, ajustes, ajustables: ['se-llama-a-si-misma'] });
