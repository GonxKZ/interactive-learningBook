/**
 * El mapa de memoria del proceso, con las direcciones altas arriba, y los archivos del disco de los que sale. Entre dos
 * regiones que no se tocan hay un pliegue con lo que mide el hueco: a escala, el dibujo no cabría en ningún libro.
 */
import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import { mapaDelProceso } from '#dominio/instrumentos/ins-mapa-del-proceso/instrumento.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-mapa-del-proceso/instrumento.ts';
import { hexadecimal } from '#dominio/instrumentos/ins-mapa-del-proceso/memoria.ts';
import { DUENOS, kib } from '#dominio/instrumentos/ins-mapa-del-proceso/nombres.ts';
import type { Dueno } from '#dominio/instrumentos/ins-mapa-del-proceso/nombres.ts';
import { cabecerasDe } from '#dominio/instrumentos/ins-mapa-del-proceso/pasos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { useEfectoDeDibujo } from '../../laboratorio/Lienzos.tsx';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { anchoDe, asomar, filasDe, porNombrar, queGuarda } from './geometria.ts';
import type { Fila } from './geometria.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mapaDelProceso>;

const ARCHIVOS = [
  { archivo: 'programa', nombre: 'mapa' },
  { archivo: 'enlazador', nombre: 'ld-linux' },
  { archivo: 'biblioteca', nombre: 'libc.so.6' },
] as const;

/** Las flechas mueven el papel que tiene el foco y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLElement>): void => {
  if (evento.target === evento.currentTarget && /^(?:Arrow(?:Up|Down)|Home|End|Page)/u.test(evento.key))
    evento.stopPropagation();
};

/** Los archivos del disco, cada uno con sus segmentos en el orden en que van dentro. */
function Archivos({ estado, pieza }: Props) {
  const hay = mapaDelProceso.motor.piezas(estado);
  return (
    <div className="mapa__archivos banco__desliza">
      {ARCHIVOS.filter(({ archivo }) => hay.includes(`archivo-${archivo}`)).map(({ archivo, nombre }) => (
        <div key={archivo} className="mapa__archivo" data-dueno={archivo} {...pieza(`archivo-${archivo}`)}>
          <strong>{nombre}</strong>
          <small>bytes</small>
          {cabecerasDe(archivo, estado.forma).cargas.map(({ permisos, enArchivo }, lugar) => (
            <span key={lugar} className="mapa__segmento" {...pieza(`archivo-${archivo}/carga-${lugar}`)}>
              <b data-valor>{permisos}</b>
              <small>{numeroEscrito(enArchivo)}</small>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Las regiones que ha tocado el último paso. */
const tocadasEn = (sucesos: readonly Suceso[]): readonly string[] =>
  sucesos.flatMap((suceso) => {
    if (suceso.tipo === 'paso') return suceso.regiones.map(({ id }) => id);
    return 'piezas' in suceso ? suceso.piezas : [];
  });

function Regiones({
  filas,
  preguntada,
  ...props
}: Props & { readonly filas: readonly Fila[]; readonly preguntada: string | undefined }) {
  const { estado, sucesos, pieza, medio } = props;
  const tocadas = tocadasEn(sucesos);
  const papel = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const suyo = papel.current;
    if (suyo === null) return;
    const colocar = (): void => {
      const origen = suyo.getBoundingClientRect().top - suyo.scrollTop;
      // Primero lo que ha cambiado y después la que se pregunta: si no caben las dos cosas, se ve la segunda.
      for (const cuales of ['[data-nueva]', '[data-preguntada]']) {
        const partes = [...suyo.querySelectorAll(cuales)];
        const [primera, ultima] = [partes[0], partes.at(-1)];
        if (primera === undefined || ultima === undefined) continue;
        const arriba = primera.getBoundingClientRect().top - origen - 4;
        const abajo = ultima.getBoundingClientRect().bottom - origen + 4;
        suyo.scrollTop = asomar(suyo.scrollTop, { arriba, abajo }, suyo.clientHeight);
      }
      suyo.tabIndex = suyo.scrollHeight > suyo.clientHeight + 1 ? 0 : -1;
    };
    colocar();
    const vigia = new ResizeObserver(colocar);
    vigia.observe(suyo);
    return () => {
      vigia.disconnect();
    };
  }, [estado, preguntada]);
  return (
    <div
      ref={papel}
      className="mapa__regiones banco__desliza"
      role={medio === 'papel' ? undefined : 'group'}
      aria-label={medio === 'papel' ? undefined : 'El mapa de memoria, con las direcciones altas arriba'}
      onKeyDown={conSusFlechas}
    >
      {filas.flatMap(({ region, dueno, hueco }) => {
        const { id, desde, permisos, archivo } = region;
        return [
          <span
            key={id}
            className="mapa__region"
            data-dueno={dueno ?? undefined}
            data-nueva={tocadas.includes(id) ? '' : undefined}
            data-preguntada={preguntada === id ? '' : undefined}
            {...pieza(id)}
          >
            <span>{hexadecimal(desde)}</span>
            <span>{permisos}</span>
            <b data-valor>{kib(region)}</b>
            <em>{dueno === null ? (archivo === null ? 'sin archivo' : 'un archivo') : queGuarda(id)}</em>
          </span>,
          ...(hueco > 0
            ? [
                <span key={`${id} hueco`} className="mapa__hueco">
                  {anchoDe(hueco)}
                </span>,
              ]
            : []),
        ];
      })}
    </div>
  );
}

/** La llamada al sistema que ha traído hasta aquí, como la escribe `strace`. */
function Llamada({ sucesos }: Props) {
  const paso = sucesos.find((suceso) => suceso.tipo === 'paso');
  if (paso === undefined || paso.llamada === null)
    return (
      <p className="mapa__llamada">
        <em>
          {paso === undefined
            ? 'Aún no se ha hecho ninguna llamada.'
            : 'Lo hace el núcleo dentro de execve. El programa no llama a nada.'}
        </em>
      </p>
    );
  const [nombre = ''] = paso.llamada.split('(', 1);
  return (
    <p className="mapa__llamada">
      <b>{nombre}</b>
      {paso.llamada.slice(nombre.length)}
    </p>
  );
}

/** Los nombres enteros no caben en una papeleta; se leen en voz alta y salen en la nota. */
const EN_CORTO: Readonly<Record<Dueno, string>> = {
  programa: 'ejecutable',
  biblioteca: 'biblioteca',
  enlazador: 'enlazador',
  hilo: 'hilo',
  monton: 'montón',
  pila: 'pila',
  nucleo: 'núcleo',
};

/** Los siete dueños posibles, para poner nombre a la región que se pregunta. */
function Nombres({
  region,
  actuar,
}: Pick<Props, 'actuar'> & { readonly region: Estado['regiones'][number] | undefined }) {
  return (
    <div className="mapa__nombres">
      <p>
        {region === undefined ? (
          'Ya tienen nombre todas.'
        ) : (
          <>
            ¿De quién es <b>{hexadecimal(region.desde)}</b>?
          </>
        )}
      </p>
      {DUENOS.map(({ id, rotulo }) => (
        <button
          key={id}
          type="button"
          aria-label={rotulo}
          disabled={actuar === null || region === undefined}
          onClick={() => {
            if (region !== undefined) actuar?.({ tipo: 'nombrar', region: region.id, dueno: id });
          }}
        >
          {EN_CORTO[id]}
        </button>
      ))}
    </div>
  );
}

const FORMAS = ['dinamico', 'sin-relro', 'estatico'] as const;

function Vista(props: Props) {
  const { estado, medio, pieza } = props;
  const filas = filasDe(estado);
  const conNombres = estado.adivinar && medio === 'pantalla';
  const elegida = filas.find(
    ({ region, dueno }) => dueno === null && pieza(region.id)['data-elegida'] !== undefined,
  );
  const preguntada = conNombres ? (elegida?.region ?? porNombrar(filas)) : undefined;
  return (
    <div className="mapa" data-en-papel={medio === 'papel' ? '' : undefined}>
      <Archivos {...props} />
      <Regiones {...props} filas={filas} preguntada={preguntada?.id} />
      {conNombres ? <Nombres region={preguntada} actuar={props.actuar} /> : <Llamada {...props} />}
    </div>
  );
}

export default registrarVista(mapaDelProceso, {
  Vista,
  altoFijo: true,
  viajes: viajesDe,
  ajustes: [
    {
      id: 'forma',
      rotulo: 'Cómo se enlazó',
      clase: 'elegir',
      opciones: [
        { valor: 'dinamico', rotulo: 'Sin opciones' },
        { valor: 'sin-relro', rotulo: 'Sin cerrar las tablas, con `-z norelro`' },
        { valor: 'estatico', rotulo: 'Con todo dentro, con `-static`' },
      ],
      leer: ({ forma }) => forma,
      poner: (configuracion, valor) => {
        const forma = FORMAS.find((una) => una === valor) ?? configuracion.forma;
        return { ...configuracion, forma };
      },
    },
    {
      id: 'lanzamiento',
      rotulo: 'Qué ejecución',
      ayuda: 'Cada ejecución cae en unas direcciones. En la primera se fijaron con `setarch -R`.',
      clase: 'numero',
      minimo: 0,
      maximo: 6,
      escribir: (valor) => (valor === 0 ? 'direcciones fijas' : `ejecución ${valor}`),
      leer: ({ lanzamiento }) => lanzamiento,
      poner: (configuracion, valor) => ({ ...configuracion, lanzamiento: valor }),
    },
  ],
});
