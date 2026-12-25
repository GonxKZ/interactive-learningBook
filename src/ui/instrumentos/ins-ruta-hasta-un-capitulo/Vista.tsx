/**
 * Un plano plegado con los capítulos del volumen y los del primero de los que dependen. Al mirar uno aparece el camino
 * hasta los que pide, y su número va por él. Debajo está la hoja en la que se van apuntando, en el orden en que hay que
 * leerlos.
 */
import { CAPITULOS } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/capitulos.ts';
import { mesaDeRutas } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/instrumento.ts';
import { enOrden } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/motor.ts';
import type { Accion } from '#dominio/instrumentos/ins-ruta-hasta-un-capitulo/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { useSeguir } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { CELDAS, COLUMNAS, FILAS, dibujarCamino, hilosDe, tramosDe } from './mapa.ts';
import { numeroDe, piezaDe, viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeRutas>;

/** Cómo va un capítulo: si se ha pedido, falta mirar qué pide él; si se ha mirado, ya se sabe. */
type Como = 'destino' | 'leido' | 'pedido' | 'mirado' | 'fuera';

function comoVa({ destino, leidos, ruta, pendientes }: Props['estado'], capitulo: string): Como {
  if (capitulo === destino) return 'destino';
  if (leidos.includes(capitulo)) return 'leido';
  if (!ruta.includes(capitulo)) return 'fuera';
  return pendientes.includes(capitulo) ? 'pedido' : 'mirado';
}

/** Lo que acaba de pasar: el capítulo que se ha mirado y los que ha añadido. */
function loDeAhora({ destino }: Props['estado'], sucesos: Props['sucesos']) {
  const paso = sucesos.find((uno) => uno.tipo === 'pide');
  const mirado = paso?.capitulo ?? null;
  const nuevos = paso?.nuevos ?? [];
  // Lo que tiene que quedar a la vista si el dibujo no cabe entero.
  return { mirado, nuevos, hayQueVer: nuevos[0] ?? mirado ?? destino };
}

function Caminos({
  estado,
  mirado,
  relacion,
}: Pick<Props, 'estado' | 'relacion'> & { readonly mirado: string | null }) {
  return (
    <svg
      className="sendero__caminos"
      viewBox={`0.5 0.5 ${COLUMNAS} ${FILAS}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {hilosDe(estado).map((hilo) => {
        const trazo = dibujarCamino(tramosDe(hilo));
        return (
          <g key={`${hilo.de} ${hilo.a}`}>
            {/* Un borde del color del papel, para que al cruzarse se vea cuál pasa por encima. */}
            <path className="sendero__borde" d={trazo} />
            <path
              className="sendero__camino"
              d={trazo}
              data-nuevo={hilo.de === mirado ? '' : undefined}
              {...relacion(piezaDe(estado, hilo.a), piezaDe(estado, hilo.de))}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** Los números, que son además lo que explica los colores. */
const Cuenta = ({
  como,
  cuantos,
  que,
  ...suyo
}: { readonly como: Como; readonly cuantos: number; readonly que: string } & ReturnType<Props['pieza']>) => (
  <p className="sendero__cuenta" {...suyo}>
    <i data-como={como} />
    <b data-valor>{cuantos}</b>
    <span>{que}</span>
  </p>
);

function Plano({
  estado,
  sucesos,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'sucesos' | 'pieza' | 'relacion'>) {
  const { leidos, ruta, pendientes } = estado;
  const { mirado, hayQueVer } = loDeAhora(estado, sucesos);
  const medidas: Medidas = { '--filas': FILAS, '--columnas': COLUMNAS };
  return (
    <div className="sendero__plano" style={medidas}>
      <Caminos estado={estado} mirado={mirado} relacion={relacion} />
      {CAPITULOS.map(({ id }) => {
        const como = comoVa(estado, id);
        const { x, y } = CELDAS[id] ?? { x: 1, y: 1 };
        return (
          <span key={id} className="sendero__sitio" style={{ gridArea: `${y} / ${x}` }}>
            <span
              className="sendero__parada"
              data-como={como}
              data-mirado={id === mirado ? '' : undefined}
              data-actual={id === hayQueVer ? '' : undefined}
              {...(como === 'fuera' || como === 'leido' ? {} : pieza(piezaDe(estado, id)))}
            >
              <b>{numeroDe(id)}</b>
            </span>
          </span>
        );
      })}
      <div className="sendero__cuentas">
        <Cuenta como="mirado" cuantos={ruta.length} que="por leer" {...pieza('ruta')} />
        <Cuenta como="pedido" cuantos={pendientes.length} que="sin mirar" {...pieza('pendientes')} />
        <Cuenta
          como="leido"
          cuantos={leidos.length}
          que={leidos.length === 1 ? 'leído' : 'leídos'}
          {...pieza('leidos')}
        />
      </div>
    </div>
  );
}

const titulos = new Map(CAPITULOS.map(({ id, titulo }) => [id, titulo]));

/** Lo apuntado hasta ahora, en el orden del libro y con el destino al final. */
function Apuntes({ estado, sucesos, medio }: Pick<Props, 'estado' | 'sucesos' | 'medio'>) {
  const { nuevos, hayQueVer } = loDeAhora(estado, sucesos);
  const seDesliza = { role: 'group', tabIndex: 0, 'aria-label': 'Lo que hay que leer, en orden' } as const;
  return (
    <div className="sendero__apuntes banco__desliza" {...(medio === 'pantalla' && seDesliza)}>
      <ol>
        {[...enOrden(estado.ruta), estado.destino].map((id) => (
          <li
            key={id}
            data-como={comoVa(estado, id)}
            data-nuevo={nuevos.includes(id) ? '' : undefined}
            data-actual={id === hayQueVer ? '' : undefined}
          >
            <span>{numeroDe(id)}</span>
            <span>{titulos.get(id)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Vista({ estado, sucesos, paso, medio, pieza, relacion }: Props) {
  const entero = useSeguir<HTMLDivElement>('[data-actual]', paso);
  return (
    <div ref={entero} className="formas banco__desliza sendero">
      <Plano estado={estado} sucesos={sucesos} pieza={pieza} relacion={relacion} />
      <Apuntes estado={estado} sucesos={sucesos} medio={medio} />
    </div>
  );
}

const tituloDel = (lugar: number): string => CAPITULOS[lugar - 1]?.titulo ?? '';

export default registrarVista(mesaDeRutas, {
  Vista,
  viajes,
  // En la otra se comparan dos destinos, y elegir uno los haría iguales.
  ajustables: ['hasta-el-enlazador', 'con-el-primero-leido'],
  ajustes: [
    {
      clase: 'numero',
      id: 'destino',
      rotulo: 'Adónde vas',
      minimo: 1,
      maximo: CAPITULOS.length,
      escribir: tituloDel,
      leer: ({ destino }) => CAPITULOS.findIndex(({ id }) => id === destino) + 1,
      poner: (configuracion, lugar) => ({
        ...configuracion,
        destino: CAPITULOS[lugar - 1]?.id ?? configuracion.destino,
      }),
    },
    {
      clase: 'numero',
      id: 'leidos',
      rotulo: 'El último que has leído',
      ayuda: 'Se dan por leídos también los que van delante en el libro.',
      minimo: 0,
      maximo: CAPITULOS.length - 1,
      escribir: (lugar) => (lugar === 0 ? 'ninguno' : tituloDel(lugar)),
      leer: ({ leidos }) => leidos.length,
      poner: (configuracion, lugar) => ({
        ...configuracion,
        leidos: CAPITULOS.slice(0, lugar).map(({ id }) => id),
      }),
    },
  ],
  acciones: ({ destino, pendientes: [siguiente] }): readonly Accion[] =>
    siguiente === undefined || siguiente === destino ? [] : [{ tipo: 'ya-leido', capitulo: siguiente }],
});
