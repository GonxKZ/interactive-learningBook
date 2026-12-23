/** Una vista bien hecha de la mesa de la guía y muchas con un solo defecto, para probar la revisión. */
import { useId } from 'react';
import { mesaDelTurno } from '#aplicacion/laboratorio/_pruebas/turno.ts';
import { registrarVista } from '../../vista.ts';
import type { Dibujo, PropsDeVista, VistaRegistrada } from '../../vista.ts';
import type { ReglaDeVista } from '../defectos.ts';

type Props = PropsDeVista<typeof mesaDelTurno>;
type Accion = Parameters<NonNullable<Props['actuar']>>[0];
type Configuracion = Props['configuracion'];
type SuDibujo = Dibujo<Configuracion, Props['estado'], Accion, Props['sucesos'][number]>;

const [comparada] = mesaDelTurno.escenarios;
const { comparar: _comparar, prediccion: _prediccion, ...sola } = comparada;

/** La mesa de la guía con una escena más en la que se pueden cambiar los ajustes. */
const mesa: typeof mesaDelTurno = {
  ...mesaDelTurno,
  escenarios: [comparada, { ...sola, id: 'libre', titulo: 'A tu manera' }],
};

const FASES = { antes: 'fuera', dentro: 'dentro', despues: 'ha salido' } as const;
const HILOS = [1, 2] as const;

function Hilo({ estado, pieza, cual }: Pick<Props, 'estado' | 'pieza'> & { readonly cual: number }) {
  const fase = estado.hilos[cual - 1];
  return (
    <p {...pieza(`hilo-${cual}`)} data-fase={fase}>
      Hilo {cual}: {fase === undefined ? '' : FASES[fase]}
    </p>
  );
}

function Turno({ estado, pieza, relacion, actuar, medio }: Props) {
  const punta = useId();
  const dentro = (cual: number) => estado.hilos[cual - 1] === 'dentro';
  const espera = (cual: number) =>
    estado.conCerrojo && estado.hilos[cual - 1] === 'antes' && estado.hilos.includes('dentro');
  return (
    <div className="turno">
      <div {...pieza('seccion')}>
        Sección crítica
        {HILOS.filter(dentro).map((cual) => (
          <Hilo key={cual} estado={estado} pieza={pieza} cual={cual} />
        ))}
      </div>
      {HILOS.filter((cual) => !dentro(cual)).map((cual) => (
        <Hilo key={cual} estado={estado} pieza={pieza} cual={cual} />
      ))}
      <svg viewBox="0 0 100 20">
        <marker id={punta} />
        {HILOS.filter(espera).map((cual) => (
          <path
            key={cual}
            {...relacion(`hilo-${cual}`, 'seccion')}
            d={`M0 ${cual}H100`}
            markerEnd={`url(#${punta})`}
          />
        ))}
      </svg>
      {medio === 'pantalla' && (
        <button type="button" disabled={actuar === null} onClick={() => actuar?.({ hilo: 1 })}>
          Que avance el hilo 1
        </button>
      )}
    </div>
  );
}

/** Las tres piezas, sin nada que diga cómo están. */
const SinEstado = ({ pieza }: Pick<Props, 'pieza'>) => (
  <>
    <div {...pieza('seccion')} />
    <p {...pieza('hilo-1')} />
    <p {...pieza('hilo-2')} />
  </>
);

const cerrojo = {
  clase: 'activar',
  id: 'cerrojo',
  rotulo: 'Con cerrojo',
  leer: ({ conCerrojo }: Configuracion) => conCerrojo,
  poner: (configuracion: Configuracion, conCerrojo: boolean) => ({ ...configuracion, conCerrojo }),
} as const;
const programa = {
  clase: 'texto',
  id: 'programa',
  rotulo: 'Programa',
  renglones: 2,
  leer: () => 'lock',
} as const;

const con = (cambios: Partial<SuDibujo>): VistaRegistrada =>
  registrarVista(mesa, { Vista: Turno, ajustes: [cerrojo], ...cambios });

/** La buena, con algo más al lado. */
const junto = (Algo: (props: Props) => React.ReactNode): VistaRegistrada =>
  con({
    Vista: (props) => (
      <>
        <Turno {...props} />
        <Algo {...props} />
      </>
    ),
  });

/** La buena, con algo más dentro de una pieza. */
const enLaSeccion = (algo: React.ReactNode): VistaRegistrada =>
  con({
    Vista: ({ pieza, estado }) => (
      <>
        <div {...pieza('seccion')}>
          {algo}
          {JSON.stringify(estado)}
        </div>
        <p {...pieza('hilo-1')} />
        <p {...pieza('hilo-2')} />
      </>
    ),
  });

const cuantosDentro = ({ hilos }: Props['estado']) => hilos.filter((fase) => fase === 'dentro').length;

/** Todo está escrito fuera de las piezas, y la sección enseña además un dato. */
const conUnDato = (dato: (props: Props) => React.ReactNode): VistaRegistrada =>
  con({
    Vista: (props) => (
      <>
        {JSON.stringify(props.estado)}
        <p {...props.pieza('seccion')}>
          Hay <b data-valor>{dato(props)}</b>
        </p>
        <p {...props.pieza('hilo-1')} />
        <p {...props.pieza('hilo-2')} />
      </>
    ),
  });

export const vistaDelTurno = con({
  viajes: ({ sucesos }) =>
    sucesos.flatMap((suceso) =>
      suceso.tipo === 'entra' ? [{ desde: `hilo-${suceso.hilo}`, hacia: 'seccion', que: 'entra' }] : [],
    ),
});

/** La sección, cerrada: solo dice cuántos hay dentro. Los hilos que están en ella no se dibujan. */
const Cerrada = ({ pieza, estado }: Props) => (
  <>
    <p {...pieza('seccion')}>
      Sección, con <b data-valor>{cuantosDentro(estado)}</b> {String(estado.conCerrojo)}
    </p>
    {HILOS.filter((cual) => estado.hilos[cual - 1] !== 'dentro').map((cual) => (
      <Hilo key={cual} estado={estado} pieza={pieza} cual={cual} />
    ))}
  </>
);

const enLaSeccionCerrada: SuDibujo['guardadaEn'] = (id, { hilos }) =>
  HILOS.some((cual) => id === `hilo-${cual}` && hilos[cual - 1] === 'dentro') ? 'seccion' : null;

/** Lo que hay en una caja cerrada no se dibuja, y no es un olvido. */
export const CON_PIEZAS_GUARDADAS = con({ Vista: Cerrada, guardadaEn: enLaSeccionCerrada });

/**
 * Maneras de poner los mandos en el propio dibujo, como los pone el libro: una pieza que hace algo al tocarla, una
 * pieza que es un botón, botones con un icono y una tira que se desliza al lado de lo que mueve.
 */
export const CON_LOS_MANDOS_EN_EL_DIBUJO: readonly (readonly [que: string, vista: VistaRegistrada])[] = [
  [
    'una pieza que hace algo al tocarla',
    con({
      Vista: ({ pieza, actuar, estado }) => (
        <>
          <div {...pieza('seccion')}>
            {HILOS.filter((cual) => estado.hilos[cual - 1] === 'dentro').map((cual) => (
              <Hilo key={cual} estado={estado} pieza={pieza} cual={cual} />
            ))}
          </div>
          {HILOS.filter((cual) => estado.hilos[cual - 1] !== 'dentro').map((cual) => (
            <p key={cual} {...pieza(`hilo-${cual}`)} onClick={() => actuar?.({ hilo: cual })}>
              {JSON.stringify(estado)}
            </p>
          ))}
        </>
      ),
    }),
  ],
  [
    'una pieza que es un botón, y en papel solo tinta',
    con({
      Vista: ({ pieza, actuar, estado, medio }) => {
        const Tocable = medio === 'pantalla' ? 'button' : 'p';
        return (
          <>
            <p {...pieza('seccion')}>{JSON.stringify(estado)}</p>
            {HILOS.map((cual) => (
              <Tocable key={cual} {...pieza(`hilo-${cual}`)} onClick={() => actuar?.({ hilo: cual })}>
                Hilo {cual}
              </Tocable>
            ))}
          </>
        );
      },
    }),
  ],
  [
    'botones que dicen lo que hacen sin escribirlo',
    con({
      Vista: (props) => (
        <>
          <Turno {...props} />
          {props.medio === 'pantalla' && (
            <>
              <button type="button">
                <img src="avanza.svg" alt="Avanza" />
              </button>
              <button type="button" title="Avanza" />
              <button type="button" aria-label="">
                Avanza
              </button>
            </>
          )}
        </>
      ),
    }),
  ],
  [
    'una tira que se desliza',
    con({
      Vista: (props) => (
        <>
          <Turno {...props} />
          {props.medio === 'pantalla' && (
            <input type="range" aria-label="La tira del hilo 1" min={0} max={2} />
          )}
        </>
      ),
    }),
  ],
];

let veces = 0;

/** Cada una se aparta de la buena en una sola cosa. */
export const DEFECTUOSAS: readonly (readonly [
  que: string,
  regla: ReglaDeVista,
  dice: RegExp,
  vista: VistaRegistrada,
])[] = [
  [
    'falla en un estado',
    'dibujo',
    /La vista falla: no me lo esperaba/u,
    junto(({ estado }) => {
      if (estado.hilos[1] === 'despues') throw new Error('no me lo esperaba');
      return null;
    }),
  ],
  [
    'cambia el estado que recibe',
    'dibujo',
    /La vista falla: Cannot assign/u,
    junto(({ estado }) => {
      Object.assign(estado, { coincidencia: 7 });
      return null;
    }),
  ],
  [
    'cuenta cuántas veces la han llamado',
    'dibujo',
    /no se dibuja dos veces igual/u,
    junto(() => (veces += 1)),
  ],
  [
    'solo funciona si hay un paso anterior',
    'dibujo',
    /si ese estado es el de partida: La vista falla: ¿y antes\?/u,
    junto(({ anterior, estado }) => {
      if (anterior === null && estado.hilos.includes('dentro')) throw new Error('¿y antes?');
      return null;
    }),
  ],
  [
    'cuenta con poder actuar siempre',
    'dibujo',
    /con la pregunta sin contestar: La vista falla/u,
    junto(({ medio, actuar }) => {
      if (medio === 'pantalla' && actuar === null) throw new Error('sin actuar');
      return null;
    }),
  ],
  [
    'no dibuja lo que hay en una caja cerrada y no lo dice',
    'piezas',
    /No se dibuja «hilo-1» \(Hilo 1\), que existe$/mu,
    con({ Vista: Cerrada }),
  ],
  [
    'guarda una pieza en otra que tampoco se dibuja',
    'piezas',
    /No se dibuja «hilo-1» .*, que existe\. Está guardada en «seccion», que tampoco se dibuja/u,
    con({
      Vista: ({ pieza, estado }) => (
        <>
          {JSON.stringify(estado)}
          {HILOS.filter((cual) => estado.hilos[cual - 1] !== 'dentro').map((cual) => (
            <p key={cual} {...pieza(`hilo-${cual}`)} />
          ))}
        </>
      ),
      guardadaEn: enLaSeccionCerrada,
    }),
  ],
  [
    'olvida una pieza',
    'piezas',
    /No se dibuja «hilo-2» \(Hilo 2\), que existe/u,
    con({
      Vista: ({ estado, pieza }) => (
        <>
          <p {...pieza('seccion')}>{JSON.stringify(estado)}</p>
          <Hilo estado={estado} pieza={pieza} cual={1} />
        </>
      ),
    }),
  ],
  [
    'dibuja una pieza que no existe',
    'piezas',
    /Se dibuja «cerrojo», y en este estado no existe/u,
    junto(({ pieza }) => <i {...pieza('cerrojo')} />),
  ],
  [
    'dibuja dos veces la misma pieza',
    'piezas',
    /«seccion» está en 2 elementos/u,
    junto(({ pieza }) => <i {...pieza('seccion')} />),
  ],
  [
    'escribe el atributo a mano en lugar de repartir la pieza',
    'piezas',
    /«seccion» no conserva lo que reparte pieza\('seccion'\): role, tabindex, aria-label/u,
    con({
      Vista: (props) => (
        <Turno
          {...props}
          pieza={(id) => ({
            ...props.pieza(id),
            role: undefined,
            tabIndex: undefined,
            'aria-label': undefined,
          })}
        />
      ),
    }),
  ],
  [
    'cambia el nombre accesible que pone el banco',
    'piezas',
    /no conserva lo que reparte pieza\('seccion'\): aria-label$/mu,
    con({
      Vista: (props) => (
        <Turno {...props} pieza={(id) => ({ ...props.pieza(id), 'aria-label': 'Un dibujo' })} />
      ),
    }),
  ],
  [
    'no deja que se encienda lo que toca el lector',
    'piezas',
    /«hilo-1» no conserva lo que reparte pieza\('hilo-1'\): data-elegida, data-senalada$/mu,
    con({
      Vista: (props) => (
        <Turno
          {...props}
          pieza={(id) => ({ ...props.pieza(id), 'data-elegida': undefined, 'data-senalada': undefined })}
        />
      ),
    }),
  ],
  [
    'mete una pieza dentro de otra que no la declara',
    'piezas',
    /Dentro de «hilo-1», que no tiene partes, está «hilo-2»: no se llega con el teclado/u,
    con({
      Vista: ({ pieza, estado }) => (
        <>
          <p {...pieza('seccion')}>{JSON.stringify(estado)}</p>
          <div {...pieza('hilo-1')}>
            <p {...pieza('hilo-2')} />
          </div>
        </>
      ),
    }),
  ],
  [
    'mete un mando dentro de una pieza sin partes',
    'piezas',
    /Dentro de «hilo-1», que no tiene partes, está un <input>: no se llega con el teclado/u,
    con({
      Vista: ({ pieza, estado, medio }) => (
        <>
          <p {...pieza('seccion')}>{JSON.stringify(estado)}</p>
          <div {...pieza('hilo-1')}>{medio === 'pantalla' && <input type="range" aria-label="Avanza" />}</div>
          <p {...pieza('hilo-2')} />
        </>
      ),
    }),
  ],
  [
    'dibuja una flecha que el motor no declara',
    'relaciones',
    /una flecha de «hilo-1» a «hilo-2» que «hilo-1» no declara/u,
    junto(({ relacion }) => <b {...relacion('hilo-1', 'hilo-2')} />),
  ],
  [
    'señala un valor fuera de las piezas',
    'valores',
    /Hay un data-valor fuera de todas las piezas/u,
    junto(() => <b data-valor>4</b>),
  ],
  [
    'señala dos valores en la misma pieza',
    'valores',
    /«seccion» tiene más de un data-valor/u,
    enLaSeccion(
      <>
        <b data-valor>4</b>
        <b data-valor>5</b>
      </>,
    ),
  ],
  [
    'señala como valor algo que no empieza por un texto',
    'valores',
    /El data-valor de «seccion» no empieza por un texto/u,
    enLaSeccion(
      <b data-valor>
        <i>4</i>
      </b>,
    ),
  ],
  [
    'enseña un dato que no cambia, aunque cambie lo demás',
    'valores',
    /paso 1, en pantalla: El dato de «seccion» se ve igual que en escena .*, paso 0, y ha pasado de «vacía» a «1 dentro»/u,
    conUnDato(() => 0),
  ],
  [
    'enseña un dato con un paso de retraso',
    'valores',
    /El dato de «seccion» se ve igual que en/u,
    conUnDato(({ estado, anterior }) => cuantosDentro(anterior ?? estado)),
  ],
  [
    'hace salir un dato de una pieza que no existe',
    'viajes',
    /El viaje de «cerrojo» a «hilo-1» sale de una pieza que no estaba en el paso anterior/u,
    con({ viajes: () => [{ desde: 'cerrojo', hacia: 'hilo-1', que: 'libre' }] }),
  ],
  [
    'lleva un dato a una pieza que no existe',
    'viajes',
    /El viaje de «hilo-1» a «cerrojo» llega a una pieza que ya no está/u,
    con({ viajes: () => [{ desde: 'hilo-1', hacia: 'cerrojo', que: 'libre' }] }),
  ],
  [
    'mueve un dato sin nombre',
    'viajes',
    /El viaje de «hilo-1» a «seccion» no dice qué se mueve/u,
    con({ viajes: () => [{ desde: 'hilo-1', hacia: 'seccion', que: ' ' }] }),
  ],
  [
    'mueve un dato fuera de su paso',
    'viajes',
    /ocupa el tramo \[0\.5, 1\.5\], que no cabe en un paso/u,
    con({ viajes: () => [{ desde: 'hilo-1', hacia: 'seccion', que: 'x', tramo: [0.5, 1.5] }] }),
  ],
  [
    'falla al decir qué datos se mueven',
    'dibujo',
    /El dibujo falla: sin sucesos/u,
    con({
      viajes: () => {
        throw new Error('sin sucesos');
      },
    }),
  ],
  [
    'no enseña lo que cambia, y solo cambia el número de paso',
    'cambios',
    /Se dibuja igual que escena .*, paso 0, y no es lo mismo: «seccion»: «vacía» y «1 dentro»/u,
    con({
      Vista: ({ pieza, paso, pasos }) => (
        <>
          <SinEstado pieza={pieza} />
          Paso {paso} de {pasos}
        </>
      ),
    }),
  ],
  [
    'en papel no enseña lo que cambia',
    'cambios',
    /en papel: Se dibuja igual que/u,
    con({
      Vista: (props) =>
        props.medio === 'pantalla' ? <Turno {...props} /> : <SinEstado pieza={props.pieza} />,
    }),
  ],
  [
    'pone un id a mano',
    'identificadores',
    /El id «punta» está escrito a mano/u,
    junto(() => <b id="punta" />),
  ],
  [
    'repite un id de los buenos',
    'identificadores',
    /está dos veces en el dibujo/u,
    junto(function DosVeces() {
      const id = useId();
      return (
        <>
          <b id={id} />
          <b id={id} />
        </>
      );
    }),
  ],
  [
    'deja un botón en papel',
    'papel',
    /en papel: Queda un <button>/u,
    con({ Vista: (props) => <Turno {...props} medio="pantalla" /> }),
  ],
  [
    'tiene un botón que no dice qué hace',
    'controles',
    /Un <button> no dice qué hace/u,
    junto(({ medio }) => medio === 'pantalla' && <button type="button" />),
  ],
  [
    'tiene un ajuste que no cambia nada',
    'ajustes',
    /ajuste «cerrojo»: Al poner false, se lee true/u,
    con({ ajustes: [{ ...cerrojo, poner: (configuracion: Configuracion) => configuracion }] }),
  ],
  [
    'cambia la configuración que recibe un ajuste',
    'ajustes',
    /ajuste «cerrojo»: Falla: Cannot assign/u,
    con({
      ajustes: [
        {
          ...cerrojo,
          poner: (suya: Configuracion, conCerrojo: boolean) => Object.assign(suya, { conCerrojo }),
        },
      ],
    }),
  ],
  [
    'tiene dos ajustes con el mismo nombre',
    'ajustes',
    /ajuste «cerrojo»: Hay dos ajustes que se llaman igual/u,
    con({ ajustes: [cerrojo, cerrojo] }),
  ],
  [
    'enseña los ajustes en una escena que no existe',
    'ajustes',
    /La mesa no tiene ninguna escena que se llame «a-solas»/u,
    con({ ajustables: ['libre', 'a-solas'] }),
  ],
  [
    'tiene ajustes que no salen en ninguna escena',
    'ajustes',
    /Los ajustes no salen nunca: la mesa no tiene ninguna escena que se llame «libre»/u,
    registrarVista(mesaDelTurno, { Vista: Turno, ajustes: [cerrojo] }),
  ],
  [
    'parte de una opción que no está entre las que ofrece',
    'ajustes',
    /ajuste «modo»: De partida vale «si», que no es ninguna de sus opciones/u,
    con({
      ajustes: [
        {
          clase: 'elegir',
          id: 'modo',
          rotulo: 'Modo',
          opciones: [{ valor: 'no', rotulo: 'Sin cerrojo' }],
          leer: ({ conCerrojo }) => (conCerrojo ? 'si' : 'no'),
          poner: (_, valor) => ({ conCerrojo: valor === 'si' }),
        },
      ],
    }),
  ],
  [
    'parte de un número fuera de lo que deja elegir',
    'ajustes',
    /ajuste «cuantos»: De partida vale 1, fuera de lo que deja elegir \(de 2 a 4\)/u,
    con({
      ajustes: [
        {
          clase: 'numero',
          id: 'cuantos',
          rotulo: 'Cuántos',
          minimo: 2,
          maximo: 4,
          leer: ({ conCerrojo }) => (conCerrojo ? 1 : 2),
          poner: () => ({ conCerrojo: false }),
        },
      ],
    }),
  ],
  [
    'no admite el texto que enseña',
    'ajustes',
    /ajuste «programa»: No admite el texto que él mismo enseña/u,
    con({ ajustes: [{ ...programa, poner: () => ({ error: 'no lo entiendo' }) }] }),
  ],
  [
    'se rompe con un texto a medias',
    'ajustes',
    /ajuste «programa»: Falla: Línea incompleta/u,
    con({
      ajustes: [
        {
          ...programa,
          poner: (configuracion: Configuracion, valor: string) => {
            if (valor !== 'lock') throw new Error('Línea incompleta');
            return configuracion;
          },
        },
      ],
    }),
  ],
  [
    'ofrece un botón que ahora no hace nada',
    'acciones',
    /Se ofrece «El hilo 9 entra en la sección crítica», que ahora no cambia ninguna pieza/u,
    con({ acciones: () => [{ hilo: 9 }] }),
  ],
];
