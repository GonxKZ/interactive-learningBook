/**
 * Un ábaco con dos hilos, uno a cada lado. Cada trozo pedido al sistema es una varilla que ya no se quita, y su caja de
 * cuatro bloques se corre hacia el hilo que reparte sus huecos. La lista de cada hilo es un cordel que atraviesa los
 * bloques libres que son suyos, aunque estén en la caja del otro.
 */
import { useMemo } from 'react';
import { mesaDelProductor } from '#dominio/instrumentos/ins-productor-consumidor/instrumento.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-productor-consumidor/motor.ts';
import {
  BLOQUES_POR_TROZO,
  cuentaDe,
  demasiadoVacio,
  FRACCION_VACIA,
} from '#dominio/instrumentos/ins-productor-consumidor/reparto.ts';
import type { Hilo, Reparto, Trozo } from '#dominio/instrumentos/ins-productor-consumidor/reparto.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { tender } from '../comun/hilo.ts';
import type { Cabo } from '../comun/hilo.ts';
import { useUltimoTocado } from '../comun/tocado.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { ANCHO, BLANCO, cajaEn, eslabonesDe, HOJA, idDe, INICIO, listasDe, varillasDe } from './geometria.ts';
import type { Eslabon, Lista } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelProductor>;

/** Las varillas que se ven como poco. En la escena libre caben más, para no tener que deslizar enseguida. */
const VARILLAS = 4;
const VARILLAS_LIBRES = 6;
const LIBRE = 'libre';

const HILOS: readonly Hilo[] = [1, 2];
const montonDe = (de: Trozo['de']): string => (de === 'global' ? 'global' : `hilo-${de}`);

/** De dónde cuelga cada cordel, en la cabecera: la lista, pegada a su orilla, y el buzón, más adentro. */
const colgadaDe = ({ de, clase }: Lista): Cabo => {
  const alBorde = clase === 'lista' ? INICIO + 0.35 : INICIO + 2.6;
  return { fila: -1, x: de === 1 ? alBorde : ANCHO - alBorde + 0.5 };
};

// — La cabecera ———————————————————————————————————————————————————————————————————————

function Monton({ de, estado, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly de: Trozo['de'] }) {
  const { reparto } = estado;
  const cuenta = cuentaDe(estado, de);
  const { enUso, recibidos } = cuenta;
  const medida: Medidas = {
    '--lleno': recibidos === 0 ? 0 : enUso / recibidos,
    '--tope': 1 - FRACCION_VACIA,
  };
  return (
    <div className="abaco__monton" data-de={de} {...pieza(montonDe(de))}>
      <span className="abaco__nombre">{de === 'global' ? 'global' : `hilo ${de}`}</span>
      <span className="abaco__en-uso">
        <b data-valor>
          {enUso} de {recibidos}
        </b>
      </span>
      {reparto === 'hoard' && de !== 'global' && (
        <i className="abaco__medida" data-de-mas={demasiadoVacio(cuenta) ? '' : undefined} style={medida} />
      )}
      {listasDe(estado)
        .filter((lista) => lista.de === de)
        .map(({ id, clase, sitios }) => (
          <span key={id} className="abaco__cabeza" data-clase={clase} {...pieza(id)}>
            {clase === 'lista' ? 'lista' : 'buzón'} <b data-valor>{sitios.length}</b>
          </span>
        ))}
    </div>
  );
}

// — Las varillas ——————————————————————————————————————————————————————————————————————

/** De qué lista es cada hueco, para pintarlo como ella. */
function apuntadosEn(listas: readonly Lista[]): ReadonlyMap<string, Lista> {
  return new Map(listas.flatMap((lista) => lista.sitios.map((sitio) => [idDe(sitio), lista] as const)));
}

function Caja({
  numero,
  trozo: { de, bloques },
  apuntados,
  estado: { objetos },
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly numero: number;
  readonly trozo: Trozo;
  readonly apuntados: ReadonlyMap<string, Lista>;
}) {
  const suSitio: Medidas = { '--x': cajaEn(de), '--y': numero - 1 };
  return (
    <div className="abaco__caja" data-de={de} style={suSitio} {...pieza(`trozo-${numero}`)}>
      {bloques.map((objeto, lugar) => {
        const id = idDe({ trozo: numero, lugar });
        const lista = apuntados.get(id);
        return (
          <span
            key={id}
            className="abaco__bloque"
            data-de={objeto === null ? lista?.de : objetos.find(({ nombre }) => nombre === objeto)?.hilo}
            data-en={objeto === null ? (lista?.clase ?? 'suelto') : 'uso'}
            {...pieza(id)}
          >
            {objeto === null ? <i /> : <b data-valor>{objeto}</b>}
          </span>
        );
      })}
    </div>
  );
}

/** Los cordeles, y la punta con la que cada eslabón llega al siguiente bloque. */
function Cordeles({
  estado,
  relacion,
  varillas,
}: Pick<Props, 'estado' | 'relacion'> & { readonly varillas: number }) {
  const eslabones = listasDe(estado).flatMap((lista) => eslabonesDe(estado, lista, colgadaDe(lista)));
  const [derechos, porFuera] = [
    eslabones.filter(({ alLado }) => alLado),
    eslabones.filter(({ alLado }) => !alLado),
  ];
  const hilos = tender(porFuera, HOJA);
  const medio = BLANCO + (1 - BLANCO) / 2;
  const tendidos = [
    ...porFuera.flatMap((eslabon, cual) => {
      const hilo = hilos[cual];
      return hilo === undefined
        ? []
        : [{ eslabon, traza: hilo.traza, x: hilo.x, y: hilo.y, hacia: hilo.sube ? 'arriba' : 'abajo' }];
    }),
    ...derechos.map((eslabon) => {
      const { desde, hacia } = eslabon;
      const sentido = Math.sign(hacia.x - desde.x);
      const y = desde.fila + medio;
      const [sale, llega] = [desde.x + 0.26 * sentido, hacia.x - 0.26 * sentido];
      return {
        ...{ eslabon, traza: `M${sale} ${y}L${llega} ${y}`, x: llega, y },
        hacia: sentido > 0 ? 'derecha' : 'izquierda',
      };
    }),
  ];
  const clave = ({ de, a }: Eslabon): string => `${de} ${a}`;
  return (
    <>
      <svg
        className="abaco__cordeles"
        viewBox={`0 0 ${ANCHO} ${varillas + BLANCO}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {tendidos.map(({ eslabon, traza }) => (
          <path
            key={clave(eslabon)}
            data-de={eslabon.lista.de}
            data-clase={eslabon.lista.clase}
            d={traza}
            {...relacion(eslabon.de, eslabon.a)}
          />
        ))}
      </svg>
      {tendidos.map(({ eslabon, x, y, hacia }) => {
        const suSitio: Medidas = { '--x': x, '--y': y };
        return (
          <i
            key={clave(eslabon)}
            className="abaco__punta"
            data-de={eslabon.lista.de}
            data-mira={hacia}
            style={suSitio}
            {...relacion(eslabon.de, eslabon.a)}
          />
        );
      })}
    </>
  );
}

// — Los mandos de la escena libre —————————————————————————————————————————————————————————————

function Mandos({ estado, actuar, pieza }: Pick<Props, 'estado' | 'actuar' | 'pieza'>) {
  const vivos = estado.trozos.flatMap(({ bloques }, puesto) =>
    bloques.flatMap((nombre, lugar) =>
      nombre === null ? [] : [{ nombre, piezas: [idDe({ trozo: puesto + 1, lugar })] }],
    ),
  );
  const objeto = useUltimoTocado(vivos, pieza);
  const manda = (texto: string, accion: Accion | null, rotulo: string) => (
    <button
      type="button"
      aria-label={rotulo}
      disabled={actuar === null || accion === null}
      onClick={() => {
        if (accion !== null) actuar?.(accion);
      }}
    >
      {texto}
    </button>
  );
  return (
    <div className="abaco__mandos">
      {HILOS.map((hilo) => (
        <div key={hilo} data-de={hilo}>
          <span className="abaco__nombre">{hilo}</span>
          {manda('pide 1', { tipo: 'pedir', hilo, cuantos: 1 }, `El hilo ${hilo} pide un bloque`)}
          {manda('pide 4', { tipo: 'pedir', hilo, cuantos: 4 }, `El hilo ${hilo} pide cuatro bloques`)}
          {manda(
            objeto === undefined ? 'libera' : `libera ${objeto}`,
            objeto === undefined ? null : { tipo: 'liberar', hilo, objeto },
            objeto === undefined ? 'No hay nada que liberar' : `El hilo ${hilo} libera ${objeto}`,
          )}
          {manda(
            'todo',
            objeto === undefined ? null : { tipo: 'liberar-todos', hilo },
            `El hilo ${hilo} libera todo`,
          )}
        </div>
      ))}
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————————————

const plural = (cuantos: number, uno: string): string => `${cuantos} ${uno}${cuantos === 1 ? '' : 's'}`;

function Sistema({
  estado: { trozos, maximo },
  pieza,
}: {
  readonly estado: Estado;
  readonly pieza: Props['pieza'];
}) {
  return (
    <p className="abaco__sistema" {...pieza('sistema')}>
      <b data-valor>{plural(trozos.length, 'trozo')}</b> del sistema,{' '}
      {plural(trozos.length * BLOQUES_POR_TROZO, 'bloque')}. En uso a la vez, como mucho {maximo}.
    </p>
  );
}

function Vista(props: Props) {
  const { estado, configuracion, escena, medio, paso, pieza, relacion, actuar } = props;
  const { trozos, reparto } = estado;
  const seVen = useMemo(
    () => varillasDe(configuracion, escena === LIBRE ? VARILLAS_LIBRES : VARILLAS),
    [configuracion, escena],
  );
  const varillas = Math.max(seVen, trozos.length);
  const apuntados = apuntadosEn(listasDe(estado));
  const medidas: Medidas = {
    '--varillas': varillas,
    '--se-ven': seVen,
    '--ancho': ANCHO,
    '--inicio': INICIO,
    '--blanco': BLANCO,
    '--bloques': BLOQUES_POR_TROZO,
  };
  const montones: readonly Trozo['de'][] = reparto === 'hoard' ? [1, 'global', 2] : HILOS;
  return (
    <Dibujo paso={paso}>
      <div className="abaco" data-reparto={reparto} style={medidas}>
        <div className="abaco__cabecera">
          {montones.map((de) => (
            <Monton key={de} de={de} estado={estado} pieza={pieza} />
          ))}
        </div>
        <div className="abaco__ventana banco__desliza">
          <div className="abaco__varillas">
            {Array.from({ length: varillas }, (_, varilla) => {
              const suSitio: Medidas = { '--y': varilla };
              return (
                <span
                  key={varilla}
                  className="abaco__varilla"
                  data-puesta={varilla < trozos.length ? '' : undefined}
                  style={suSitio}
                >
                  {varilla < trozos.length ? varilla + 1 : ''}
                </span>
              );
            })}
            {trozos.map((trozo, puesto) => (
              <Caja
                key={`trozo-${String(puesto + 1)}`}
                {...{ trozo, apuntados, estado, pieza }}
                numero={puesto + 1}
              />
            ))}
            <Cordeles estado={estado} relacion={relacion} varillas={varillas} />
          </div>
        </div>
        <Sistema estado={estado} pieza={pieza} />
        {escena === LIBRE && medio === 'pantalla' && <Mandos {...{ estado, actuar, pieza }} />}
      </div>
    </Dibujo>
  );
}

const REPARTOS: readonly { readonly valor: Reparto; readonly rotulo: string }[] = [
  { valor: 'se-lo-queda', rotulo: 'Se lo queda quien libera' },
  { valor: 'a-su-dueno', rotulo: 'Vuelve a quien lo pidió' },
  { valor: 'hoard', rotulo: 'Hoard' },
];

export default registrarVista(mesaDelProductor, {
  Vista,
  altoFijo: true,
  ajustes: [
    {
      id: 'reparto',
      rotulo: 'A quién vuelve un bloque',
      clase: 'elegir',
      opciones: REPARTOS,
      leer: ({ reparto }) => reparto,
      poner: (configuracion, valor) => ({
        ...configuracion,
        reparto: REPARTOS.find((uno) => uno.valor === valor)?.valor ?? configuracion.reparto,
      }),
    },
  ],
});
