/**
 * Lo mismo guardado de dos maneras, fila a fila. A la izquierda, los miembros de la `struct`; a la derecha, la línea en
 * la que duerme el hilo y sus variables. Cada cosa tiene enfrente a su pareja, y los bytes que faltan por llegar están
 * arriba.
 */
import { mesaDeEstadosOHilo } from '#dominio/instrumentos/ins-maquina-de-estados-o-hilo/instrumento.ts';
import type { Conversacion } from '#dominio/instrumentos/ins-maquina-de-estados-o-hilo/motor.ts';
import type { ReactNode } from 'react';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { casillasDe, leerBytes } from './bytes.ts';
import type { Casilla } from './bytes.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeEstadosOHilo>;
type Tocar = Pick<Props, 'pieza' | 'relacion'>;
type De = Tocar & { readonly raiz: string; readonly conversacion: Conversacion };

/* — Lo que hay en las dos hojas ————————————————————————————————————————————— */

/** Dos renglones, y una mano que señala uno: el valor de `estado` o la línea en la que está parado. */
function Dos({ cual, renglones }: { readonly cual: 0 | 1; readonly renglones: readonly [string, string] }) {
  return renglones.map((renglon, lugar) => (
    <code key={renglon} data-aqui={lugar === cual ? '' : undefined}>
      <span data-valor={lugar === cual ? '' : undefined}>{renglon}</span>
    </code>
  ));
}

function Texto({ casillas, rota }: { readonly casillas: readonly Casilla[]; readonly rota: boolean }) {
  return (
    <>
      {casillas.map(({ letra, como }, lugar) => (
        <i key={lugar} data-como={como}>
          {letra ?? '\u00a0'}
        </i>
      ))}
      {/* El sitio de al lado no es de `texto`. */}
      <i className="par__fuera" data-roto={rota ? '' : undefined}>
        {rota ? '✕' : '\u00a0'}
      </i>
    </>
  );
}

const Entregados = ({ mensajes }: { readonly mensajes: readonly string[] }) =>
  mensajes.length === 0 ? (
    <span className="par__nada">nada todavía</span>
  ) : (
    mensajes.map((mensaje, lugar) => (
      <b key={lugar} data-vacio={mensaje === '' ? '' : undefined}>
        {mensaje === '' ? 'vacío' : mensaje}
      </b>
    ))
  );

/** Una variable con su valor. Si ahora no existe, queda su hueco. */
function Variable({
  nombre,
  valor,
  id,
  pieza,
}: Pick<Props, 'pieza'> & { readonly nombre: string; readonly valor: string | null; readonly id: string }) {
  if (valor === null) {
    return (
      <span className="par__variable" data-no-existe="" aria-hidden>
        <code>{nombre}</code>
      </span>
    );
  }
  return (
    <span className="par__variable" {...pieza(id)}>
      <code>{nombre}</code> <b data-valor>{valor}</b>
    </span>
  );
}

/* — Las dos versiones ————————————————————————————————————————————————————————— */

function LaMaquina({ raiz, conversacion: { maquina }, pieza }: De) {
  const id = `${raiz}/maquina`;
  const { estado, faltan, tiene, rota, entregados } = maquina;
  const van = estado === 'ESPERA_LETRA' ? tiene : null;
  const casillas = casillasDe(maquina, van).map((casilla, lugar): Casilla =>
    van === null && lugar < tiene ? { ...casilla, como: 'suya' } : casilla,
  );
  return (
    <div className="par__lado" {...pieza(id)}>
      <p className="par__titulo">
        La máquina, en su <code>struct</code>
      </p>
      <div className="par__dos" {...pieza(`${id}/estado`)}>
        <Dos cual={estado === 'ESPERA_CIFRA' ? 0 : 1} renglones={['ESPERA_CIFRA', 'ESPERA_LETRA']} />
      </div>
      <div className="par__variables">
        <Variable nombre="faltan" valor={String(faltan)} id={`${id}/faltan`} pieza={pieza} />
        <Variable nombre="tiene" valor={String(tiene)} id={`${id}/tiene`} pieza={pieza} />
      </div>
      <div className="par__texto" {...pieza(`${id}/texto`)}>
        <Texto casillas={casillas} rota={rota} />
      </div>
      <div className="par__entregados banco__desliza" {...pieza(`${id}/entregados`)}>
        <Entregados mensajes={entregados} />
      </div>
    </div>
  );
}

function ElHilo({ raiz, conversacion: { hilo }, pieza }: De) {
  const id = `${raiz}/hilo`;
  const { espera, cifra, letras, i, rota, entregados } = hilo;
  return (
    <div className="par__lado" {...pieza(id)}>
      <p className="par__titulo">El hilo, en su pila</p>
      <div className="par__dos" {...pieza(`${id}/linea`)}>
        <Dos cual={espera === 'cifra' ? 0 : 1} renglones={['read(…, &cifra, 1)', 'read(…, &texto[i], 1)']} />
      </div>
      <div className="par__variables">
        <Variable
          nombre="letras"
          valor={letras === null ? null : String(letras)}
          id={`${id}/letras`}
          pieza={pieza}
        />
        <Variable nombre="i" valor={i === null ? null : String(i)} id={`${id}/i`} pieza={pieza} />
        <Variable nombre="cifra" valor={cifra ?? '–'} id={`${id}/cifra`} pieza={pieza} />
      </div>
      <div className="par__texto" {...pieza(`${id}/texto`)}>
        <Texto casillas={casillasDe(hilo, i)} rota={rota} />
      </div>
      <div className="par__entregados banco__desliza" {...pieza(`${id}/entregados`)}>
        <Entregados mensajes={entregados} />
      </div>
    </div>
  );
}

/* — Lo que une cada cosa con su pareja ———————————————————————————————————————— */

const IGUAL = 'M3 4C8 3.4 14 4.6 21 4M3 8.4C9 7.8 15 9 21 8.2';

function Parejas({ raiz, conversacion: { hilo }, relacion }: De) {
  const signo = (de: string, a: string, si = true): ReactNode => (
    <svg viewBox="0 0 24 12" aria-hidden data-suelta={si ? undefined : ''}>
      <path d={IGUAL} {...(si ? relacion(`${raiz}/maquina/${de}`, `${raiz}/hilo/${a}`) : {})} />
    </svg>
  );
  return (
    <div className="par__parejas" aria-hidden>
      <span>{signo('estado', 'linea')}</span>
      <span>
        {signo('faltan', 'letras', hilo.letras !== null)}
        {signo('tiene', 'i', hilo.i !== null)}
      </span>
      <span>{signo('texto', 'texto')}</span>
    </div>
  );
}

function Par(props: De) {
  const { raiz, conversacion, pieza } = props;
  return (
    <div className="par">
      <p className="par__llegan" {...pieza(raiz)}>
        <span>Por llegar</span>
        {[...conversacion.pendientes].map((byte, lugar, { length }) => (
          // El último es siempre el mismo: al coger uno, los demás se adelantan.
          <i key={length - lugar}>{byte}</i>
        ))}
        {conversacion.pendientes === '' && <span className="par__nada">nada más</span>}
      </p>
      <LaMaquina {...props} />
      <Parejas {...props} />
      <ElHilo {...props} />
    </div>
  );
}

function Vista({ estado, pieza, relacion }: Props) {
  return (
    <div className="pares banco__desliza">
      {estado.conversaciones.map((conversacion, lugar) => (
        <Par
          key={lugar}
          raiz={`conversacion-${lugar + 1}`}
          conversacion={conversacion}
          pieza={pieza}
          relacion={relacion}
        />
      ))}
    </div>
  );
}

export default registrarVista(mesaDeEstadosOHilo, {
  Vista,
  viajes,
  ajustables: ['una-conversacion', 'un-cero'],
  ajustes: [
    {
      clase: 'texto',
      id: 'llegan',
      rotulo: 'Los bytes que llegan',
      ayuda: 'Una cifra y detrás ese número de letras, y otra vez. También puedes no cumplirlo.',
      renglones: 1,
      leer: ({ llegan }) => llegan[0] ?? '',
      poner: (_, escrito) => {
        const bytes = leerBytes(escrito);
        return typeof bytes === 'string' ? { llegan: [bytes] } : bytes;
      },
    },
  ],
});
