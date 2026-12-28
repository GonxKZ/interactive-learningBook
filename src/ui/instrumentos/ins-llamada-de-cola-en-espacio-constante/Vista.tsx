/**
 * La pila como un pincho de los que hay en los bares para las comandas: cada llamada clava un papel encima de los demás.
 * El papel lleva un talón con lo que hará cuando llegue el resultado, y el hueco es el sitio que se le guarda. En una
 * llamada de cola el talón es solo el hueco, y entonces basta con borrar el papel y volver a usarlo.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeLaCola } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/instrumento.ts';
import { CABEN } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/motor.ts';
import type { Marco, Suceso } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/motor.ts';
import {
  escribir,
  PROGRAMAS,
} from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/programas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import { ajustes } from './ajustes.ts';
import { funcionesDe } from './codigo.ts';
import type { Parte } from './codigo.ts';

type Props = PropsDeVista<typeof mesaDeLaCola>;
type Estado = Props['estado'];

const medidas = (suyas: Readonly<Record<`--${string}`, number>>): CSSProperties => ({ ...suyas });
const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);
const idDeMarco = (lugar: number): IdPieza => `pila/marco-${lugar}`;
const llamada = ({ funcion, argumentos }: Marco): string => `(${[funcion, ...argumentos].join(' ')})`;

/** Los papeles a los que se les guarda sitio. Si se reutiliza el de siempre, unos pocos, para que se vea que sobran. */
function sitioDe({ programa, n, reutiliza }: Estado): number {
  const sinCrecer = reutiliza && programa !== 'suma';
  return Math.min(n + 1, sinCrecer ? 6 : CABEN);
}

/** Lo que mide el papel más largo de toda la historia, con su talón, en emes: cada letra ocupa media. */
function anchuraDe({ programa, n }: Estado): number {
  const { entrada, argumentos, funciones } = PROGRAMAS[programa];
  let marco: Marco = { funcion: entrada, argumentos: argumentos(n), espera: null };
  let letras = 0;
  for (;;) {
    letras = Math.max(letras, llamada(marco).length);
    const [primero = 0, segundo = 0] = marco.argumentos;
    const paso = funciones[marco.funcion]?.da(primero, segundo);
    if (paso?.tipo !== 'llama') return letras / 2 + (programa === 'suma' ? 4.5 : 1.5);
    marco = { funcion: paso.funcion, argumentos: paso.argumentos, espera: null };
  }
}

/** Qué parte del programa se acaba de ejecutar, y en qué función. */
function deQuienEs(
  suceso: Suceso | undefined,
): { readonly funcion: string; readonly partes: readonly Parte[] } | null {
  switch (suceso?.tipo) {
    case 'llama':
      return { funcion: suceso.quien.funcion, partes: ['llama', 'queda'] };
    case 'acaba':
      return { funcion: suceso.quien.funcion, partes: ['acaba'] };
    case 'recoge':
      return { funcion: suceso.quien.funcion, partes: ['queda'] };
    case 'sin-sitio':
    case 'vuelve-a-empezar':
    case 'ya-esta':
    case undefined:
      return null;
  }
}

function Programa({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const ahora = deQuienEs(sucesos[0]);
  return (
    <div className="pincho-programa" {...pieza('codigo')}>
      {funcionesDe(estado.programa).map(({ nombre, renglones }) => (
        <code key={nombre}>
          {renglones.map((trozos, lugar) => (
            <span key={lugar}>
              {trozos.map(({ texto, parte }, i) =>
                parte === null ? (
                  texto
                ) : (
                  <b
                    key={i}
                    data-parte={parte}
                    data-ahora={si(ahora?.funcion === nombre && ahora.partes.includes(parte))}
                  >
                    {texto}
                  </b>
                ),
              )}
            </span>
          ))}
        </code>
      ))}
    </div>
  );
}

/** Lo que hará con el resultado, con un hueco donde irá. */
function Talon({ suma }: { readonly suma: number | null }) {
  const hueco = <i className="pincho-hueco" />;
  return suma === null ? (
    <span className="pincho-talon">{hueco}</span>
  ) : (
    <span className="pincho-talon" data-queda="">
      (+ {suma} {hueco})
    </span>
  );
}

function Papel({
  marco,
  lugar,
  borrado,
  pieza,
}: {
  readonly marco: Marco;
  readonly lugar: number;
  /** Lo que ponía en el papel antes de reutilizarlo. */
  readonly borrado: string | null;
  readonly pieza: Props['pieza'];
}) {
  const { espera } = marco;
  return (
    <div
      className="pincho-papel"
      data-marca={espera === null ? 'activa' : undefined}
      data-espera={espera === null ? undefined : espera.suma === null ? 'nada' : 'suma'}
      style={medidas({ '--lugar': lugar })}
      {...pieza(idDeMarco(lugar))}
    >
      <code>{llamada(marco)}</code>
      {espera !== null && <Talon suma={espera.suma} />}
      {borrado !== null && <del>{borrado}</del>}
    </div>
  );
}

/** Lo que se ha borrado al reutilizar el papel. El nombre sobra si sigue siendo el mismo. */
function borradoEn(suceso: Suceso | undefined): string | null {
  if (suceso?.tipo !== 'llama' || !suceso.reutilizado) return null;
  const { quien, nuevo } = suceso;
  return [...(quien.funcion === nuevo.funcion ? [] : [quien.funcion]), ...quien.argumentos].join(' ');
}

function Pincho({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const { pila, devuelto, maximo, fin } = estado;
  const lleno = fin === 'sin-sitio';
  const borrado = borradoEn(sucesos[0]);
  return (
    <div
      className="pincho"
      style={medidas({ '--sitio': sitioDe(estado), '--hay': pila.length, '--anchas': anchuraDe(estado) })}
    >
      <i className="pincho-aguja" aria-hidden />
      {pila.map((marco, lugar) => (
        <Papel
          key={lugar}
          marco={marco}
          lugar={lugar}
          borrado={lugar === pila.length - 1 ? borrado : null}
          pieza={pieza}
        />
      ))}
      <div
        className="pincho-suelto"
        data-vacio={si(devuelto === null)}
        data-lleno={si(lleno)}
        {...pieza('devuelto')}
      >
        <span>{lleno ? 'no cabe otro marco' : 'devuelve'}</span>
        <b data-valor>{devuelto === null ? '—' : escribir(devuelto)}</b>
      </div>
      <div className="pincho-base" {...pieza('pila')}>
        <b data-valor>{pila.length === 1 ? '1 marco' : `${pila.length} marcos`}</b>
        <span>{maximo === 1 ? 'nunca más de 1' : `ha llegado a ${maximo}`}</span>
      </div>
    </div>
  );
}

function Vista({ estado, sucesos, paso, pieza }: Props) {
  return (
    <Dibujo paso={paso}>
      <Programa estado={estado} sucesos={sucesos} pieza={pieza} />
      <Cede minimo={5}>
        <Pincho estado={estado} sucesos={sucesos} pieza={pieza} />
      </Cede>
    </Dibujo>
  );
}

/** El número baja al papel nuevo, y el resultado sale del que se va. */
function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
}): readonly Viaje[] {
  const desde = idDeMarco(anterior.pila.length - 1);
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'llama' && !suceso.reutilizado)
      return [{ desde, hacia: idDeMarco(anterior.pila.length), que: suceso.nuevo.argumentos.join(' ') }];
    if (suceso.tipo === 'acaba') return [{ desde, hacia: 'devuelto', que: escribir(suceso.valor) }];
    return suceso.tipo === 'recoge' ? [{ desde, hacia: 'devuelto', que: escribir(suceso.da) }] : [];
  });
}

export default registrarVista(mesaDeLaCola, { Vista, viajes, ajustes, ajustables: ['dos-que-se-llaman'] });
