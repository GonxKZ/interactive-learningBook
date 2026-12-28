/**
 * La memoria de cada manera de guardar las figuras, a la misma escala. Un cuadro es una línea de 64 bytes, y dentro se ve lo
 * que hay: cada figura con su forma y su tamaño, la tabla que lleva delante, el relleno. Las líneas que están en la caché
 * tienen el borde firme. Al lado del nombre van las dos cuentas, los viajes a la memoria y los saltos que se han fallado.
 */
import {
  lineaDe,
  MEDIDO,
  tresPolimorfismos,
} from '#dominio/instrumentos/ins-tres-polimorfismos-medidos/instrumento.ts';
import {
  CUANTAS,
  DATOS,
  LINEA,
  lineasDe,
  MANERAS,
  PUNTERO,
  recorrido,
  zonasDe,
} from '#dominio/instrumentos/ins-tres-polimorfismos-medidos/memoria.ts';
import type { Manera, Puesto, Zona } from '#dominio/instrumentos/ins-tres-polimorfismos-medidos/memoria.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof tresPolimorfismos>;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Dónde cae una cosa dentro de su línea, en partes de línea. Lo que sigue en la de al lado se recorta. */
const enLaLinea = ({ desde, mide }: Pick<Puesto, 'desde' | 'mide'>, linea: number): Medidas => ({
  '--desde': (desde - linea * LINEA) / LINEA,
  '--mide': mide / LINEA,
});

type Trozo = readonly ['tabla' | 'datos' | 'cual' | 'nada', number];
/** De qué está hecha una figura, en bytes: el puntero a su tabla, sus datos, el número que dice cuál es y lo que sobra. */
function trozosDe({ clase, mide }: Puesto, manera: Manera): readonly Trozo[] {
  const datos = DATOS[clase];
  if (manera === 'plantilla') return [['datos', datos]];
  const sobra = mide - PUNTERO - datos;
  return manera === 'virtual'
    ? [
        ['tabla', PUNTERO],
        ['datos', datos],
        ['nada', sobra],
      ]
    : [
        ['datos', datos],
        ['nada', sobra],
        ['cual', PUNTERO],
      ];
}

interface EnElPaso {
  /** Lo que se está mirando en este paso. */
  readonly ahora: readonly Puesto[];
  /** Las figuras que ya se han mirado. */
  readonly vistas: ReadonlySet<number>;
}

function UnaLinea({
  zona,
  linea,
  manera,
  ahora,
  vistas,
}: EnElPaso & {
  readonly zona: Zona;
  readonly linea: number;
  readonly manera: Manera;
}) {
  return zona.puestos
    .filter((puesto) => lineasDe(puesto).includes(linea))
    .map((puesto) => {
      const activa = ahora.some((una) => una.que === puesto.que && una.figura === puesto.figura);
      const comun = { 'data-activa': si(activa), 'data-vista': si(vistas.has(puesto.figura)) };
      if (puesto.que === 'puntero')
        return <i key={puesto.figura} className="tres-puntero" style={enLaLinea(puesto, linea)} {...comun} />;
      return (
        <span key={puesto.figura} className="tres-figura" style={enLaLinea(puesto, linea)} {...comun}>
          {trozosDe(puesto, manera).map(([que, bytes]) => (
            <i
              key={que}
              data-que={que}
              data-clase={que === 'datos' ? puesto.clase : undefined}
              style={{ flexGrow: bytes }}
            />
          ))}
        </span>
      );
    });
}

function UnaManera({
  estado,
  sucesos,
  manera,
  pieza,
}: Pick<Props, 'estado' | 'sucesos' | 'pieza'> & {
  readonly manera: Manera;
}) {
  const { orden, van, cuentas } = estado;
  const { viajes, fallos, cache, traidas } = cuentas[manera];
  const [suceso] = sucesos;
  const hace = suceso?.tipo === 'figura' ? suceso.hace[manera] : null;
  const pasos = recorrido(manera, orden);
  const vistas = new Set(pasos.slice(0, van).map((toca) => toca.at(-1)?.figura ?? -1));
  return (
    <div className="tres-manera">
      <p {...pieza(manera)}>
        <code>{manera}</code>
        <span>
          <b data-valor>
            {viajes} {viajes === 1 ? 'viaje' : 'viajes'} y {fallos} {fallos === 1 ? 'fallo' : 'fallos'}
          </b>
        </span>
      </p>
      <div className="tres-memoria">
        {zonasDe(manera, orden).map((zona, cual) =>
          Array.from({ length: zona.lineas }, (_, i) => {
            const linea = zona.linea + i;
            return (
              <span
                key={linea}
                className="tres-linea"
                data-empieza={si(i === 0 && cual > 0 && manera === 'virtual')}
                data-esta={cache.includes(linea) ? 'dentro' : traidas.includes(linea) ? 'fuera' : undefined}
                data-llega={si(hace?.trae.includes(linea) ?? false)}
                {...pieza(lineaDe(manera, linea))}
              >
                <UnaLinea
                  zona={zona}
                  linea={linea}
                  manera={manera}
                  ahora={hace?.toca ?? []}
                  vistas={vistas}
                />
              </span>
            );
          }),
        )}
      </div>
    </div>
  );
}

const Vista = ({ estado, sucesos, paso, pieza }: Props) => (
  <Dibujo paso={paso} mira="[data-llega]">
    {MANERAS.map((manera) => (
      <UnaManera key={manera} estado={estado} sucesos={sucesos} manera={manera} pieza={pieza} />
    ))}
    <p className="tres-tiempos">
      <Marcado
        texto={
          estado.van < CUANTAS
            ? 'Al acabar sale lo que tardaron con un millón de figuras.'
            : `Con un millón, \`virtual\` tardó ${numeroEscrito(MEDIDO[estado.orden].virtual)} veces lo que la plantilla, y \`variant\`, ${numeroEscrito(MEDIDO[estado.orden].variant)}.`
        }
      />
    </p>
  </Dibujo>
);

export default registrarVista(tresPolimorfismos, { Vista, ajustes });
