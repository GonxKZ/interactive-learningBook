import type { CSSProperties } from 'react';
import { mesaDelContador } from '#dominio/instrumentos/ins-contador-compartido/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-contador-compartido/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  cableDe,
  centroDe,
  conMillares,
  cuentasDe,
  estaViejo,
  pasosDe,
  rivalesDe,
  viajesDe,
} from './geometria.ts';
import type { Hilo } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelContador>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Las medidas que la hoja de estilos necesita saber de una pieza. */
const con = (medidas: Medidas): Medidas => medidas;

/** Las vueltas de un hilo, una marca por cada una. */
const Vueltas = ({ hechas, vueltas }: { readonly hechas: number; readonly vueltas: number }) => (
  <span className="cnt-vueltas" aria-hidden>
    {Array.from({ length: vueltas }, (_, vuelta) => (
      <i key={vuelta} data-hecha={vuelta < hechas ? '' : undefined} />
    ))}
  </span>
);

/** Lo que lleva un hilo en su registro: de qué valor salió y cuánto vale ahora. */
function Registro({ estado, hilo, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly hilo: Hilo }) {
  const { registro } = hilo;
  return (
    <div
      className="cnt-registro"
      data-vacio={registro === null ? '' : undefined}
      data-viejo={estaViejo(estado, hilo) ? '' : undefined}
      {...pieza(`hilo-${hilo.numero}/registro`)}
    >
      <span className="cnt-registro__que">
        {registro === null ? 'registro' : `leyó ${conMillares(registro.leido)}`}
      </span>
      <b data-valor>{registro === null ? '–' : conMillares(registro.valor)}</b>
    </div>
  );
}

const INSTRUCCION: Readonly<Record<Configuracion['instruccion'], string>> = {
  separadas: '',
  unida: 'addl',
  atomica: 'lock addl',
};

function UnHilo({
  estado,
  configuracion,
  hilo,
  pieza,
}: Pick<Props, 'estado' | 'configuracion' | 'pieza'> & {
  readonly hilo: Hilo;
}) {
  const { numero, hechas } = hilo;
  const instruccion = INSTRUCCION[configuracion.instruccion];
  const acabado = hechas >= estado.vueltas;
  return (
    <div className="cnt-hilo" data-acabado={acabado ? '' : undefined} {...pieza(`hilo-${numero}`)}>
      <p className="cnt-nombre">
        Hilo {numero} <Vueltas hechas={hechas} vueltas={estado.vueltas} />
      </p>
      <div
        className="cnt-suma"
        data-entera={estado.sePuedePartir ? undefined : ''}
        data-una={instruccion === '' ? undefined : ''}
      >
        {instruccion !== '' && <code className="cnt-instruccion">{instruccion}</code>}
        <ol className="cnt-pasos">
          {pasosDe(estado, hilo).map(({ que, cuando }) => (
            <li key={que} data-cuando={estado.sePuedePartir || acabado ? cuando : 'ahora'}>
              {que}
            </li>
          ))}
        </ol>
      </div>
      <Registro estado={estado} hilo={hilo} pieza={pieza} />
    </div>
  );
}

/** Los hilos llegan al contador por aquí. El que lleva una copia tiene su cable encendido. */
function Cables({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const { hilos } = estado;
  const rivales = rivalesDe(estado);
  const [unicos] = rivales;
  const entre = (uno: number, otro: number): Medidas => ({
    '--desde': `${centroDe(uno, hilos.length)}%`,
    '--hasta': `${100 - centroDe(otro, hilos.length)}%`,
  });
  return (
    <div className="cnt-cables">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
        {hilos.map((hilo) => (
          <path
            key={hilo.numero}
            d={cableDe(hilo.numero, hilos.length)}
            data-copia={hilo.registro === null ? undefined : ''}
            data-viejo={estaViejo(estado, hilo) ? '' : undefined}
            {...relacion(`hilo-${hilo.numero}/registro`, 'contador')}
          />
        ))}
      </svg>
      {rivales.map(([uno, otro]) => (
        <span
          key={otro}
          className="cnt-rivales"
          style={entre(uno, otro)}
          {...relacion(`hilo-${uno}`, `hilo-${otro}`)}
        />
      ))}
      {/* Con más hilos, el rótulo taparía los cables de los de en medio. */}
      {hilos.length === 2 && unicos !== undefined && (
        <span className="cnt-aviso" style={entre(...unicos)}>
          la misma copia
        </span>
      )}
    </div>
  );
}

/** A partir de aquí las casillas de la regla ya no se distinguen. */
const CASILLAS_COMO_MUCHO = 24;

function Contador({ estado, sucesos, pieza }: Pick<Props, 'estado' | 'sucesos' | 'pieza'>) {
  const { contador, cuanto } = estado;
  const { sumado, perdido, total } = cuentasDe(estado);
  const casillas = total / cuanto;
  const sePierdeAhora = sucesos.some((suceso) => suceso.tipo === 'guarda' && suceso.leido !== suceso.antes);
  return (
    <div className="cnt-contador" {...pieza('contador')}>
      <p className="cnt-cifra">
        <span>contador</span> <b data-valor>{conMillares(contador)}</b>
      </p>
      <div
        className="cnt-regla"
        data-casillas={casillas <= CASILLAS_COMO_MUCHO ? '' : undefined}
        style={con({
          '--casillas': casillas,
          '--vale': `${(contador / total) * 100}%`,
          '--sumado': `${(sumado / total) * 100}%`,
        })}
      >
        <span className="cnt-perdido" data-ahora={sePierdeAhora ? '' : undefined} />
        <span className="cnt-vale" />
      </div>
      <p className="cnt-cuentas" data-largas={cuanto > 1 ? '' : undefined}>
        <span>
          llevan sumado <b>{conMillares(sumado)}</b>
        </span>
        <span data-perdido={perdido > 0 ? '' : undefined}>
          se {perdido === 1 ? 'ha' : 'han'} perdido <b>{conMillares(perdido)}</b>
        </span>
        <span>
          tiene que acabar en <b>{conMillares(total)}</b>
        </span>
      </p>
    </div>
  );
}

function Vista({ estado, configuracion, sucesos, paso, pieza, relacion }: Props) {
  return (
    <div className="cnt" style={con({ '--este-paso': paso, '--hilos': estado.hilos.length })}>
      <div className="cnt-hilos">
        {estado.hilos.map((hilo) => (
          <UnHilo key={hilo.numero} estado={estado} configuracion={configuracion} hilo={hilo} pieza={pieza} />
        ))}
      </div>
      <Cables estado={estado} relacion={relacion} />
      <Contador estado={estado} sucesos={sucesos} pieza={pieza} />
    </div>
  );
}

const INSTRUCCIONES: readonly { readonly valor: Configuracion['instruccion']; readonly rotulo: string }[] = [
  { valor: 'separadas', rotulo: 'tres instrucciones' },
  { valor: 'unida', rotulo: 'una, `addl`' },
  { valor: 'atomica', rotulo: 'una atómica, `lock addl`' },
];

export default registrarVista(mesaDelContador, {
  Vista,
  viajes: ({ sucesos }) => viajesDe(sucesos),
  ajustes: [
    {
      clase: 'numero',
      id: 'hilos',
      rotulo: 'Hilos',
      minimo: 1,
      maximo: 4,
      leer: ({ hilos }) => hilos,
      poner: (configuracion, hilos) => ({ ...configuracion, hilos }),
    },
    {
      clase: 'numero',
      id: 'vueltas',
      rotulo: 'Sumas de cada uno',
      minimo: 1,
      maximo: 5,
      leer: ({ vueltas }) => vueltas,
      poner: (configuracion, vueltas) => ({ ...configuracion, vueltas }),
    },
    {
      clase: 'elegir',
      id: 'instruccion',
      rotulo: 'Cómo suma',
      opciones: INSTRUCCIONES,
      leer: ({ instruccion }) => instruccion,
      poner: (configuracion, valor) => ({
        ...configuracion,
        instruccion: INSTRUCCIONES.find((una) => una.valor === valor)?.valor ?? configuracion.instruccion,
      }),
    },
    {
      clase: 'elegir',
      id: 'procesadores',
      rotulo: 'Procesadores',
      ayuda: 'Con uno, los hilos se turnan y nadie corta una instrucción por la mitad.',
      opciones: [
        { valor: '1', rotulo: 'uno' },
        { valor: '2', rotulo: 'dos' },
      ],
      leer: ({ procesadores }) => String(procesadores),
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        procesadores: valor === '1' ? 1 : 2,
      }),
    },
  ],
});
