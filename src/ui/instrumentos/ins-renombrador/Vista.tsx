/**
 * Un nombre es una etiqueta y un registro es un cajón. La etiqueta cambia de cajón cada vez que se escribe en ella, y el
 * valor viejo se queda donde estaba hasta que nadie lo necesita. Arriba, el programa con sus nombres y, debajo de cada
 * línea, lo que queda sin ellos.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { porQueEspera } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import type { EnElNucleo, Estado } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import { mesaDelRenombrador } from '#dominio/instrumentos/ins-renombrador/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import {
  barraDe,
  CICLOS_A_LA_VISTA,
  COLUMNAS,
  desdeQueCiclo,
  filasDe,
  hiloDelNombre,
  hilosDe,
  HUECO,
  idDeInstruccion,
  idDeNombre,
  idDeRegistro,
  porDondeVa,
  renombrada,
  RENGLON,
  sinRegistro,
  situacionDe,
} from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelRenombrador>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;
type Suyo = Pick<Props, 'estado' | 'pieza'>;

const siEs = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** En el servidor no hay nada que medir, y React avisa si se le pide que mida. */
const useEfectoDeDibujo = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Con más instrucciones de las que caben, deja arriba la primera que sigue dentro. Mueve la lista, y no la página. */
function useSeguir(primera: number) {
  const lista = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const caja = lista.current;
    const renglon = caja?.querySelectorAll('.renombra-renglon')[Math.max(0, primera - 1)];
    if (caja === null || renglon === undefined) return;
    caja.scrollTop += renglon.getBoundingClientRect().top - caja.getBoundingClientRect().top;
  }, [primera]);
  return lista;
}

// — El programa —————————————————————————————————————————————————————————————————————————————

/** Lo que se lee a la derecha de una instrucción: en qué anda. */
function enQueAnda(estado: Estado, lugar: number, { fase, acaba, resultado }: EnElNucleo): string {
  switch (fase) {
    case 'fuera':
      return '';
    case 'espera':
      return porQueEspera(estado, lugar).length === 0 ? 'lista' : 'espera';
    case 'en-marcha':
      return `acaba en ${acaba ?? 0}`;
    case 'hecha':
      return `da ${resultado}`;
    case 'retirada':
      return `dio ${resultado}`;
  }
}

function Instruccion({ estado, lugar, pieza }: Suyo & { readonly lugar: number }) {
  const instruccion = estado.programa[lugar];
  const suya = estado.instrucciones[lugar];
  if (instruccion === undefined || suya === undefined) return null;
  const { fase, sustituye } = suya;
  const barra = barraDe(estado, lugar);
  const medidas: Medidas =
    barra === null ? {} : { '--desde': barra.desde, '--hasta': barra.hasta, '--hecho': barra.hecho };
  const enLaPuerta = sinRegistro(estado) === lugar;
  return (
    <div
      className="renombra-renglon"
      style={medidas}
      data-fase={fase}
      data-puerta={siEs(enLaPuerta)}
      {...pieza(idDeInstruccion(lugar))}
    >
      <i className="renombra-numero">{lugar + 1}</i>
      <code>{instruccion.texto}</code>
      <span className="renombra-anda">{enQueAnda(estado, lugar, suya)}</span>
      <code className="renombra-sin-nombres">
        {renombrada(instruccion, suya, estado.registros).map(({ texto, papel, falta }, cual) => (
          <span key={cual} data-papel={papel} data-falta={siEs(falta)}>
            {texto}
          </span>
        ))}
        {enLaPuerta && <em>no queda ningún registro libre</em>}
      </code>
      {sustituye !== null && (
        <small>
          {fase === 'retirada' ? 'soltó' : 'soltará'} P{sustituye}
        </small>
      )}
      {barra !== null && <span className="renombra-barra" />}
    </div>
  );
}

/** Los ciclos, de cinco en cinco, y encima la señal de por cuál se va. */
function Regla({ ciclo }: Pick<Estado, 'ciclo'>) {
  const primero = desdeQueCiclo(ciclo);
  return (
    <div className="renombra-regla" aria-hidden>
      {Array.from({ length: CICLOS_A_LA_VISTA }, (_, i) => primero + i)
        .filter((cual) => cual > 0 && cual % 5 === 0)
        .map((cual) => {
          const suSitio: Medidas = { '--ciclo': cual - primero };
          return (
            <span key={cual} style={suSitio}>
              {cual}
            </span>
          );
        })}
    </div>
  );
}

function Programa({ estado, pieza, relacion }: Suyo & Pick<Props, 'relacion'>) {
  const { ciclo, instrucciones, programa } = estado;
  const lista = useSeguir(porDondeVa(estado));
  const retiradas = instrucciones.filter(({ fase }) => fase === 'retirada').length;
  const ahora: Medidas = { '--ciclo': ciclo - desdeQueCiclo(ciclo) };
  return (
    <div className="renombra-programa">
      <p className="renombra-cabecera">
        <b>Ciclo {ciclo}</b>
        <span {...pieza('programa')}>
          {retiradas} de {programa.length} retiradas
        </span>
      </p>
      <Regla ciclo={ciclo} />
      <div className="renombra-lista banco__desliza" ref={lista}>
        <div className="renombra-renglones" style={ahora}>
          {programa.map((_, lugar) => (
            <Instruccion key={lugar} estado={estado} lugar={lugar} pieza={pieza} />
          ))}
          <svg
            className="renombra-hilos"
            viewBox={`0 0 10 ${programa.length * RENGLON}`}
            preserveAspectRatio="none"
            aria-hidden
          >
            {hilosDe(estado).map(({ de, a, camino }) => (
              <path key={`${de} ${a}`} d={camino} {...relacion(de, a)} />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}

// — La tabla y los registros ————————————————————————————————————————————————————————————————

function Registro({ estado, registro, pieza }: Suyo & { readonly registro: number }) {
  const situacion = situacionDe(estado, registro);
  const { valor, listo } = estado.registros[registro - 1] ?? { valor: 0, listo: false };
  const falta = situacion !== 'libre' && !listo;
  return (
    <span
      className="renombra-registro"
      data-situacion={situacion}
      data-falta={siEs(falta)}
      {...pieza(idDeRegistro(registro))}
    >
      <small>P{registro}</small>
      <b data-valor>{situacion === 'libre' ? 'libre' : falta ? '…' : valor}</b>
    </span>
  );
}

function Armario({ estado, pieza, relacion }: Suyo & Pick<Props, 'relacion'>) {
  const { registros, tabla } = estado;
  const nombres = Object.entries(tabla);
  const filas = filasDe(estado);
  return (
    <div className="renombra-armario">
      <div className="renombra-tabla">
        {nombres.map(([nombre, registro]) => (
          <span key={nombre} className="renombra-nombre" {...pieza(idDeNombre(nombre))}>
            <code>{nombre}</code>
            <b data-valor>P{registro}</b>
          </span>
        ))}
        <p className="renombra-titulos">
          <span {...pieza('tabla')}>Tabla</span>
          <span {...pieza('registros')}>Registros</span>
        </p>
      </div>
      <div className="renombra-cajones">
        {registros.map((_, i) => (
          <Registro key={i} estado={estado} registro={i + 1} pieza={pieza} />
        ))}
      </div>
      <svg
        className="renombra-hilos-de-nombre"
        viewBox={`0 0 ${COLUMNAS * HUECO.ancho} ${HUECO.paso + filas * HUECO.alto}`}
        preserveAspectRatio="none"
        aria-hidden
      >
        {nombres.map(([nombre, registro], columna) => (
          <path
            key={nombre}
            d={hiloDelNombre(columna, registro)}
            {...relacion(idDeNombre(nombre), idDeRegistro(registro))}
          />
        ))}
      </svg>
    </div>
  );
}

/** Los números libres, en fila: el de delante es el próximo que se da, y los que vuelven se ponen detrás. */
function Libres({ estado: { libres, renombra }, pieza }: Suyo) {
  return (
    <div className="renombra-libres" data-vacia={siEs(libres.length === 0)} {...pieza('libres')}>
      <b>Libres</b>
      {libres.map((registro) => (
        <span key={registro}>P{registro}</span>
      ))}
      {libres.length === 0 && <em>{renombra ? 'ninguno' : 'aquí no hay: cada nombre, el suyo'}</em>}
    </div>
  );
}

function Vista({ estado, pieza, relacion }: Props) {
  const nombres = Object.keys(estado.tabla).length;
  const medidas: Medidas = {
    '--instrucciones': estado.programa.length,
    '--filas': filasDe(estado),
    '--filas-de-libres': estado.registros.length - nombres > 8 ? 2 : 1,
  };
  return (
    <div className="renombra banco__desliza" style={medidas}>
      <Programa estado={estado} pieza={pieza} relacion={relacion} />
      <div className="renombra-almacen">
        <Armario estado={estado} pieza={pieza} relacion={relacion} />
        <Libres estado={estado} pieza={pieza} />
      </div>
    </div>
  );
}

export default registrarVista(mesaDelRenombrador, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['cuantos-bastan'],
});
