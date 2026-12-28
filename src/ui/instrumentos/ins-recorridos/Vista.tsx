/**
 * La wiki es un mapa de hojas sueltas. La que se está leyendo está encima de la pila, y cada flecha lleva escrita su clase
 * desde que se mira. Debajo, el reloj: la raya de cada página, y el salto que da el último enlace que no lleva a nada
 * nuevo.
 */
import { mesaDelRecorrido } from '#dominio/instrumentos/ins-recorridos/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-recorridos/motor.ts';
import { deEnlace, dePagina } from '#dominio/instrumentos/ins-recorridos/piezas.ts';
import { porMirar } from '#dominio/instrumentos/ins-recorridos/recorrido.ts';
import type { Clase, Mirado } from '#dominio/instrumentos/ins-recorridos/recorrido.ts';
import { esPagina, NOMBRES, PAGINAS } from '#dominio/instrumentos/ins-recorridos/wiki.ts';
import type { Pagina } from '#dominio/instrumentos/ins-recorridos/wiki.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { FLECHAS, HOJA, SITIOS } from './mapa.ts';
import { bajadas, HORAS, rayasDe, saltoDe } from './rayas.ts';

type Props = PropsDeVista<typeof mesaDelRecorrido>;

const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

/** Lo que cabe encima de una flecha. */
const EN_CORTO: Readonly<Record<Clase, string>> = {
  arbol: 'árbol',
  atras: 'atrás',
  delante: 'delante',
  lado: 'lado',
};

/** El enlace que se ha mirado en este paso. */
const elDeAhora = ({ sucesos }: Pick<Props, 'sucesos'>): Mirado | undefined =>
  sucesos.flatMap((suceso) => (suceso.tipo === 'mira' ? [suceso] : []))[0];

// — El mapa —————————————————————————————————————————————————————————————————————————————————————

const claseDe = ({ mirados }: Estado, de: Pagina, a: Pagina): Clase | undefined =>
  mirados.find((mirado) => mirado.de === de && mirado.a === a)?.clase;

function Flechas({
  estado,
  ahora,
  relacion,
}: Pick<Props, 'estado' | 'relacion'> & { readonly ahora: Mirado | undefined }) {
  return (
    <svg
      className="wiki__flechas"
      viewBox={`0 0 ${HOJA.ancho} ${HOJA.alto}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {FLECHAS.map(({ de, a, traza, punta: [x, y, grados] }) => (
        <g
          key={deEnlace(de, a)}
          data-clase={claseDe(estado, de, a)}
          data-ahora={si(ahora?.de === de && ahora.a === a)}
          {...relacion(dePagina(de), dePagina(a))}
        >
          <path d={traza} />
          <path
            className="wiki__punta"
            d="M0 0L-9 -4.5V4.5Z"
            transform={`translate(${x} ${y}) rotate(${grados})`}
          />
        </g>
      ))}
    </svg>
  );
}

function Letreros({
  estado,
  ahora,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly ahora: Mirado | undefined }) {
  const leyendo = estado.pila.at(-1);
  const quedan = leyendo === undefined ? [] : porMirar(estado, leyendo);
  return FLECHAS.map(({ de, a, letrero: [x, y] }) => {
    const clase = claseDe(estado, de, a);
    const suSitio: Medidas = { '--x': x, '--y': y };
    return (
      <span
        key={deEnlace(de, a)}
        className="wiki__enlace"
        data-clase={clase}
        data-a-mano={si(de === leyendo && quedan.includes(a))}
        data-ahora={si(ahora?.de === de && ahora.a === a)}
        style={suSitio}
        {...pieza(deEnlace(de, a))}
      >
        <b data-valor>{clase === undefined ? '?' : EN_CORTO[clase]}</b>
      </span>
    );
  });
}

function Paginas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { entrada, salida, pila } = estado;
  return PAGINAS.map((pagina) => {
    const [x, y] = SITIOS[pagina];
    const [entra, sale] = [entrada[pagina], salida[pagina]];
    const suSitio: Medidas = { '--x': x, '--y': y };
    return (
      <span
        key={pagina}
        className="wiki__pagina"
        data-esta={entra === null ? 'sin-abrir' : sale === null ? 'abierta' : 'cerrada'}
        data-leyendo={si(pila.at(-1) === pagina)}
        style={suSitio}
        {...pieza(dePagina(pagina))}
      >
        <b>{NOMBRES[pagina]}</b>
        <small>{entra === null ? '' : sale === null ? `desde ${entra}` : `${entra} a ${sale}`}</small>
      </span>
    );
  });
}

/** Las abiertas, una encima de otra. La de arriba es la que se está leyendo. */
const Pila = ({ estado: { pila }, pieza }: Pick<Props, 'estado' | 'pieza'>) => (
  <div className="wiki__pila" data-vacia={si(pila.length === 0)} {...pieza('pila')}>
    <small>pila</small>
    <div>
      {pila.map((pagina, lugar) => {
        const medidas: Medidas = { '--lugar': lugar };
        return (
          <span key={pagina} style={medidas}>
            {NOMBRES[pagina]}
          </span>
        );
      })}
    </div>
  </div>
);

// — El reloj ————————————————————————————————————————————————————————————————————————————————————

function Reloj({
  estado,
  ahora,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly ahora: Mirado | undefined }) {
  const rayas = rayasDe(estado);
  const salto = ahora === undefined ? null : saltoDe(estado, ahora);
  const dondeAcaba: Medidas = { '--x': salto?.x ?? 0, '--y': salto?.y ?? 0 };
  return (
    <div className="wiki__reloj" {...pieza('reloj')}>
      <b data-valor>{estado.hora === 0 ? 'hora' : `hora ${estado.hora}`}</b>
      <div className="wiki__horas">
        {Array.from({ length: HORAS }, (_, lugar) => (
          <span key={lugar} data-pasada={si(lugar < estado.hora)}>
            {lugar + 1}
          </span>
        ))}
      </div>
      <div className="wiki__nombres">
        {rayas.map(({ pagina, entra }) => (
          <span key={pagina} data-sin-abrir={si(entra === null)}>
            {NOMBRES[pagina]}
          </span>
        ))}
      </div>
      <div className="wiki__rayas">
        <svg viewBox={`0 0 ${HORAS} ${PAGINAS.length}`} preserveAspectRatio="none" aria-hidden="true">
          {bajadas(estado).map((traza) => (
            <path key={traza} className="wiki__bajada" d={traza} />
          ))}
          {salto !== null && <path className="wiki__salto" d={salto.traza} />}
        </svg>
        {rayas.map(({ pagina, entra, llega, abierta }, fila) => {
          if (entra === null) return null;
          const medidas: Medidas = { '--fila': fila, '--entra': entra, '--llega': llega };
          return <i key={pagina} data-abierta={si(abierta)} style={medidas} />;
        })}
        {salto !== null && <em data-mira={salto.mira} style={dondeAcaba} />}
      </div>
    </div>
  );
}

// — Todo junto ——————————————————————————————————————————————————————————————————————————————————

function Vista({ estado, sucesos, paso, pieza, relacion }: Props) {
  const ahora = elDeAhora({ sucesos });
  return (
    <Dibujo paso={paso} mira="[data-leyendo]">
      <div className="wiki">
        <div className="wiki__mapa">
          <Flechas estado={estado} ahora={ahora} relacion={relacion} />
          <Letreros estado={estado} ahora={ahora} pieza={pieza} />
          <Paginas estado={estado} pieza={pieza} />
          <Pila estado={estado} pieza={pieza} />
        </div>
        <Reloj estado={estado} ahora={ahora} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

const viajes = ({ sucesos }: { readonly sucesos: Props['sucesos'] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'mira') {
      const que = suceso.clase === 'arbol' ? `hora ${suceso.hora}` : EN_CORTO[suceso.clase];
      return [{ desde: dePagina(suceso.de), hacia: dePagina(suceso.a), que }];
    }
    if (suceso.tipo !== 'cierra' || suceso.vuelve === null) return [];
    return [{ desde: dePagina(suceso.pagina), hacia: dePagina(suceso.vuelve), que: `hora ${suceso.hora}` }];
  });

export default registrarVista(mesaDelRecorrido, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'empieza',
      rotulo: 'Por dónde se empieza',
      opciones: PAGINAS.map((pagina) => ({ valor: pagina, rotulo: NOMBRES[pagina] })),
      leer: ({ empieza }) => empieza,
      poner: (configuracion, valor) =>
        esPagina(valor) ? { ...configuracion, empieza: valor } : configuracion,
    },
  ],
});
