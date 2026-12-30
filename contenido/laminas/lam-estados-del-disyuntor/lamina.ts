import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const FOWLER: Cita = { recurso: '16_gui_2014_fowler_circuit_breaker', lugar: '«Circuit Breaker»' };
const SOLUCION: Cita = {
  recurso: '16_gui_2026_microsoft_cloud_pattern_circuit_breaker',
  lugar: '«Solution»',
};
const CUIDADO: Cita = {
  recurso: '16_gui_2026_microsoft_cloud_pattern_circuit_breaker',
  lugar: '«Problems and considerations»',
};

const piezas: readonly Pieza[] = [
  {
    id: 'cerrado',
    padre: null,
    nombre: 'Cerrado',
    ingles: 'closed',
    categoria: 'implementacion',
    queEs: 'El estado de casi siempre. Las llamadas pasan y solo se cuentan las que fallan.',
    porQue: 'Como en un interruptor, cerrado quiere decir que la corriente pasa.',
    termino: 'disyuntor',
    cita: SOLUCION,
  },
  {
    id: 'cerrado/fallos',
    padre: 'cerrado',
    nombre: 'Los fallos',
    ingles: 'failure count',
    categoria: 'implementacion',
    queEs: 'Cuántas llamadas han fallado. Las seguidas, en unos, y en otros las de los últimos segundos.',
    porQue: 'Un fallo suelto pasa todos los días y no significa nada.',
    sinElla: 'Se abriría con el primer error, o no se abriría nunca.',
    cita: SOLUCION,
  },
  {
    id: 'cerrado/umbral',
    padre: 'cerrado',
    nombre: 'El umbral',
    ingles: 'failure threshold',
    categoria: 'implementacion',
    queEs: 'Con cuántos fallos se abre. En el ejemplo de Fowler son cinco.',
    porQue: 'Lo elige quien llama, y puede ser distinto según el error que haya dado.',
    cita: FOWLER,
  },
  {
    id: 'abierto',
    padre: null,
    nombre: 'Abierto',
    ingles: 'open',
    categoria: 'implementacion',
    queEs: 'No se llama. Quien pide algo recibe un error en el acto.',
    porQue: 'Así no se queda un hilo esperando a quien no contesta, y al otro lado llega menos trabajo.',
    termino: 'disyuntor',
    cita: SOLUCION,
  },
  {
    id: 'abierto/pausa',
    padre: 'abierto',
    nombre: 'La pausa',
    ingles: 'reset timeout',
    categoria: 'implementacion',
    queEs: 'Cuánto se queda abierto antes de volver a probar.',
    porQue:
      'Si es corta, se molesta a un servicio que aún no está bien. Si es larga, se siguen dando errores cuando ya funciona.',
    sinElla: 'Tendría que venir alguien a cerrarlo a mano, como en el cuadro de luces de una casa.',
    cita: CUIDADO,
  },
  {
    id: 'medio-abierto',
    padre: null,
    nombre: 'Medio abierto',
    ingles: 'half-open',
    categoria: 'implementacion',
    queEs: 'Se deja pasar a unas pocas llamadas para ver qué ocurre. Las demás siguen recibiendo el error.',
    porQue: 'Un servicio que acaba de volver no puede con toda la gente que estaba esperando.',
    termino: 'disyuntor',
    cita: SOLUCION,
  },
  {
    id: 'medio-abierto/exitos',
    padre: 'medio-abierto',
    nombre: 'Las que salen bien',
    ingles: 'success count',
    categoria: 'implementacion',
    queEs: 'Cuántas pruebas seguidas han contestado. Fowler se conforma con una.',
    porQue: 'Con pedir dos o tres no basta con un golpe de suerte para darlo por arreglado.',
    cita: SOLUCION,
  },
  {
    id: 'quien-llama',
    padre: null,
    nombre: 'Quien llama',
    ingles: 'client',
    categoria: 'implementacion',
    queEs: 'El programa que le ha dado al disyuntor la llamada que quería hacer.',
    porQue: 'Tiene que saber qué hacer cuando le dicen que está abierto, y eso el disyuntor no lo decide.',
    cita: CUIDADO,
  },
  {
    id: 'servicio',
    padre: null,
    nombre: 'El servicio de pagos',
    ingles: 'supplier',
    categoria: 'ilustracion',
    queEs: 'Lo que hay al otro lado. Unos ratos contesta y otros no.',
    porQue: 'No sabe que hay un disyuntor. Solo nota que un rato no le llega nada de ese cliente.',
    cita: FOWLER,
  },
];

const pasaA = (desde: string, hacia: string, explicacion: string): Relacion => ({
  tipo: 'transforma',
  matiz: 'pasa-a',
  desde,
  hacia,
  explicacion,
});

const lamina: Lamina = {
  id: 'lam-estados-del-disyuntor',
  titulo: 'Los tres estados de un disyuntor',
  pregunta: '¿Cuándo se deja de llamar, y quién decide que ya se puede volver?',
  piezas,
  matices: [
    {
      id: 'pasa-a',
      verbo: 'transforma',
      directa: 'pasa a',
      inversa: 'viene de',
      detras: { directa: 'adonde se pasa desde aquí', inversa: 'desde donde se llega aquí' },
      queSignifica: 'El disyuntor cambia de estado.',
    },
  ],
  relaciones: [
    pasaA('cerrado', 'abierto', 'Los fallos llegan al umbral. Se apunta la hora y empieza la pausa.'),
    pasaA('abierto', 'medio-abierto', 'Se acaba la pausa y alguien quiere llamar.'),
    pasaA('medio-abierto', 'cerrado', 'Las pruebas salen bien. El contador de fallos vuelve a cero.'),
    pasaA('medio-abierto', 'abierto', 'Una prueba falla, y la pausa empieza otra vez.'),
    {
      tipo: 'alimenta',
      desde: 'quien-llama',
      hacia: 'cerrado',
      explicacion: 'Le da la llamada, y la llamada se hace.',
    },
    {
      tipo: 'alimenta',
      desde: 'abierto',
      hacia: 'quien-llama',
      explicacion: 'Un error, sin haber llamado a nadie.',
    },
    {
      tipo: 'alimenta',
      desde: 'cerrado',
      hacia: 'servicio',
      explicacion: 'Pasan todas.',
    },
    {
      tipo: 'alimenta',
      desde: 'medio-abierto',
      hacia: 'servicio',
      explicacion: 'Pasa una, o unas pocas.',
    },
    {
      tipo: 'protege',
      desde: 'abierto',
      hacia: 'servicio',
      explicacion: 'Mientras dura la pausa no le llega nada de este cliente.',
    },
    {
      tipo: 'controla',
      desde: 'cerrado/umbral',
      hacia: 'cerrado/fallos',
      explicacion: 'Con cada fallo se compara la cuenta con él.',
    },
    {
      tipo: 'controla',
      desde: 'abierto/pausa',
      hacia: 'medio-abierto',
      explicacion: 'Hasta que no se acaba no hay ninguna prueba.',
    },
    {
      tipo: 'controla',
      desde: 'medio-abierto/exitos',
      hacia: 'cerrado',
      explicacion: 'Cuando hay bastantes se da por arreglado.',
    },
  ],
  recorridos: [
    {
      id: 'vuelve',
      titulo: 'Un rato malo que se pasa',
      pasos: [
        { pieza: 'cerrado', texto: 'Todo va bien y las llamadas pasan.' },
        { pieza: 'cerrado/fallos', texto: 'El servicio de pagos deja de contestar. Uno, dos, tres fallos.' },
        { pieza: 'abierto', texto: 'Se abre. Durante la pausa nadie espera a pagos.' },
        { pieza: 'medio-abierto', texto: 'Se acaba la pausa y pasa una llamada.' },
        { pieza: 'cerrado', texto: 'Contesta. Vuelven a pasar todas.' },
      ],
    },
    {
      id: 'recae',
      titulo: 'Todavía no estaba bien',
      pasos: [
        { pieza: 'abierto/pausa', texto: 'Se cumplen los treinta segundos.' },
        { pieza: 'medio-abierto', texto: 'Pasa una llamada para probar.' },
        { pieza: 'servicio', texto: 'No contesta.' },
        { pieza: 'abierto', texto: 'Otra pausa entera. Ha esperado una persona y no todas.' },
      ],
    },
  ],
  omite: [
    'El plazo de cada llamada. Sin él, una llamada que no vuelve no cuenta nunca como fallo.',
    'Qué pasa cuando muchos hilos llegan a la vez al final de la pausa. Se ve en el programa.',
  ],
  fuentes: [FOWLER, SOLUCION, CUIDADO],
};

export default lamina;
