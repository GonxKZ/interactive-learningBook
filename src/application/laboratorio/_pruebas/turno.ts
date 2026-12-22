import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

/** Lo que se elige antes de empezar. */
interface Configuracion {
  readonly conCerrojo: boolean;
}

type Fase = 'antes' | 'dentro' | 'despues';

interface Estado {
  readonly conCerrojo: boolean;
  /** En qué fase está cada hilo: entra una vez en la sección crítica y sale. */
  readonly hilos: readonly Fase[];
  /** Los que más han llegado a coincidir dentro. */
  readonly coincidencia: number;
}

/** Lo que puede pasar con la máquina en marcha: que un hilo dé su siguiente paso. */
interface Accion {
  readonly hilo: number;
}

type Suceso =
  | { readonly tipo: 'entra'; readonly hilo: number; readonly dentro: number }
  | { readonly tipo: 'sale' | 'espera' | 'ha-terminado' | 'no-existe'; readonly hilo: number };

const cuantosDentro = (hilos: readonly Fase[]): number => hilos.filter((fase) => fase === 'dentro').length;

const tieneQueEsperar = ({ conCerrojo, hilos }: Estado, fase: Fase): boolean =>
  conCerrojo && fase === 'antes' && hilos.includes('dentro');

const alternativas = (estado: Estado): readonly Accion[] =>
  estado.hilos.flatMap((fase, lugar) =>
    fase === 'despues' || tieneQueEsperar(estado, fase) ? [] : [{ hilo: lugar + 1 }],
  );

function examinar(estado: Estado, id: string): PiezaViva | null {
  const dentro = estado.hilos.flatMap((fase, lugar) => (fase === 'dentro' ? [`hilo-${lugar + 1}`] : []));
  if (id === 'seccion') {
    return {
      id,
      padre: null,
      nombre: 'La sección crítica',
      valor: dentro.length === 0 ? 'vacía' : `${dentro.length} dentro`,
      explicacion: 'El trozo de programa que toca los datos compartidos.',
      partes: dentro,
      relaciones: [],
    };
  }
  const numero = Number(/^hilo-(\d+)$/u.exec(id)?.[1]);
  const fase = estado.hilos[numero - 1];
  if (fase === undefined) return null;
  const espera = tieneQueEsperar(estado, fase);
  const valores = { antes: espera ? 'espera' : 'va a entrar', dentro: 'dentro', despues: 'ha terminado' };
  return {
    id,
    // Al entrar cambia de sitio, y conserva su identificador: así se ve moverse.
    padre: fase === 'dentro' ? 'seccion' : null,
    nombre: `Hilo ${numero}`,
    valor: valores[fase],
    explicacion: 'Entra una vez en la sección crítica, hace su trabajo y sale.',
    partes: [],
    relaciones: espera
      ? [{ tipo: 'espera', hacia: 'seccion', explicacion: 'No entra hasta que salga quien está dentro.' }]
      : [],
  };
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-turno',
  iniciar: ({ conCerrojo }) => ({ conCerrojo, hilos: ['antes', 'antes'], coincidencia: 0 }),
  reducir: (estado, { hilo }) => {
    const fase = estado.hilos[hilo - 1];
    if (fase === undefined) return { estado, sucesos: [{ tipo: 'no-existe', hilo }] };
    if (fase === 'despues') return { estado, sucesos: [{ tipo: 'ha-terminado', hilo }] };
    if (tieneQueEsperar(estado, fase)) return { estado, sucesos: [{ tipo: 'espera', hilo }] };
    const nueva = fase === 'antes' ? 'dentro' : 'despues';
    const hilos = estado.hilos.map((otra, lugar) => (lugar === hilo - 1 ? nueva : otra));
    const dentro = cuantosDentro(hilos);
    return {
      estado: { ...estado, hilos, coincidencia: Math.max(estado.coincidencia, dentro) },
      sucesos: [nueva === 'dentro' ? { tipo: 'entra', hilo, dentro } : { tipo: 'sale', hilo }],
    };
  },
  // Entra quien pueda entrar: sin cerrojo, los dos a la vez.
  siguiente: (estado) => {
    const posibles = alternativas(estado);
    return posibles.find(({ hilo }) => estado.hilos[hilo - 1] === 'antes') ?? posibles[0] ?? null;
  },
  alternativas,
  describir: ({ hilo }, { hilos }) =>
    `El hilo ${hilo} ${hilos[hilo - 1] === 'dentro' ? 'sale de' : 'entra en'} la sección crítica`,
  narrar: (suceso) => {
    const piezas = [`hilo-${suceso.hilo}`, 'seccion'];
    switch (suceso.tipo) {
      case 'entra': {
        const compania = suceso.dentro > 1 ? ' y se encuentra con el otro dentro' : '';
        return { texto: `El hilo ${suceso.hilo} entra en la sección crítica${compania}.`, piezas };
      }
      case 'sale':
        return { texto: `El hilo ${suceso.hilo} sale de la sección crítica.`, piezas };
      case 'espera':
        return { texto: `El hilo ${suceso.hilo} no puede entrar: el cerrojo está echado.` };
      case 'ha-terminado':
        return { texto: `El hilo ${suceso.hilo} ya ha terminado.` };
      case 'no-existe':
        return { texto: `No hay ningún hilo ${suceso.hilo}.` };
    }
  },
  // Un hilo que está dentro cuelga de la sección crítica, así que aquí no sale.
  piezas: ({ hilos }) => [
    'seccion',
    ...hilos.flatMap((fase, lugar) => (fase === 'dentro' ? [] : [`hilo-${lugar + 1}`])),
  ],
  examinar,
  invariantes: [
    {
      nombre: 'nunca hay dos hilos dentro a la vez',
      seCumple: ({ hilos }) => cuantosDentro(hilos) <= 1,
      exigible: ({ conCerrojo }) => conCerrojo,
    },
  ],
};

export const mesaDelTurno: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-turno',
    titulo: 'Dos hilos y un cerrojo',
    resumen: 'Dos hilos quieren entrar en la misma sección crítica, con cerrojo y sin él.',
    representa: ['Quien llega con el cerrojo echado espera a que salga el que está dentro.'],
    omite: ['Coger el cerrojo es un solo paso. En una máquina hace falta una instrucción atómica.'],
    fuentes: [{ recurso: '03-libro-2023-ostep-28-threads-locks', lugar: '§28.1' }],
  },
  motor,
  escenarios: [
    {
      id: 'con-y-sin-cerrojo',
      titulo: 'Con cerrojo y sin él',
      invitacion: 'Los dos hilos quieren entrar. Mira qué hace el segundo en cada historia.',
      configuracion: { conCerrojo: true },
      comparar: { rotulos: ['Con cerrojo', 'Sin cerrojo'], configuracion: { conCerrojo: false } },
      horizonte: 6,
      fotogramas: [0, 1, 4],
      prediccion: {
        pregunta: '¿En qué historia coinciden los dos hilos dentro?',
        opciones: ['En ninguna', 'Solo con cerrojo', 'Solo sin cerrojo', 'En las dos'],
        segun: 'las-dos-historias',
        // El lugar que ocupa la respuesta en `opciones`, contando desde cero.
        correcta: ([con, sin]) =>
          (con.estado.coincidencia > 1 ? 1 : 0) + (sin.estado.coincidencia > 1 ? 2 : 0),
        explicacion: ([con, sin]) =>
          `Con cerrojo llega a haber ${con.estado.coincidencia} dentro, y sin él, ${sin.estado.coincidencia}.`,
      },
    },
  ],
};

export default registrar(mesaDelTurno);
