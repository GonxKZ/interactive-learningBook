/** Un aparato que no para de recibir paquetes y cuatro maneras de enterarse de que han llegado. */
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { MAYOR_AYUNO, dar, dejaCorrer, haTerminado, iniciar } from './maquina.ts';
import type { Configuracion, Estado, Hecho } from './maquina.ts';
import { PRIMER_NIVEL, TODAS, examinar } from './piezas.ts';
import { contarHecho, contarPaquetes, describirPaso, enMicrosegundos, enPorcentaje } from './textos.ts';

/** Todo lo decide el ritmo de llegada y la estrategia. El lector los elige y da los pasos. */
export interface Accion {
  readonly tipo: 'paso';
}

export interface Suceso {
  readonly que: Hecho;
  readonly piezas: readonly string[];
}

type MesaDeAvisos = Mesa<Configuracion, Estado, Accion, Suceso>;
type Escena = MesaDeAvisos['escenarios'][number];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-sondeo-o-interrupcion',
  iniciar,
  reducir: (estado) => {
    const { estado: despues, hecho } = dar(estado);
    const piezas = TODAS.filter((id) => haCambiado(examinar(estado, id), examinar(despues, id)));
    return { estado: despues, sucesos: [{ que: hecho, piezas }] };
  },
  siguiente: (estado) => (haTerminado(estado) ? null : { tipo: 'paso' }),
  describir: (_, estado) => describirPaso(estado),
  reloj: { momento: ({ ahora }) => ahora, describir: enMicrosegundos },
  narrar: ({ que, piezas }) => ({
    texto: contarHecho(que),
    ...(piezas.length === 0 ? {} : { piezas }),
  }),
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'cada paquete que ha llegado está tratado, esperando o perdido',
      seCumple: ({ llegados, tratados, perdidos, enElAparato, enElNucleo }) =>
        llegados === tratados + perdidos + enElAparato.length + enElNucleo.length,
    },
    {
      nombre: 'el procesador siempre está haciendo algo',
      seCumple: ({ ahora, tiempo }) =>
        ahora === tiempo.entrar + tiempo.preguntar + tiempo.tratar + tiempo.calcular,
    },
    {
      nombre: 'los programas no pasan mucho rato seguido sin correr',
      seCumple: ({ ayuno }) => ayuno <= MAYOR_AYUNO,
      exigible: ({ configuracion }) => dejaCorrer(configuracion),
    },
  ],
};

const libreEn = ({ tiempo, ahora }: Estado): string => enPorcentaje(tiempo.calcular, ahora);

const deTardeEnTarde: Escena = {
  id: 'de-tarde-en-tarde',
  titulo: 'Un paquete muy de vez en cuando',
  invitacion:
    'Llega un paquete cada 16 µs. En una máquina la tarjeta avisa, y en la otra el núcleo no hace más que preguntarle.',
  configuracion: { estrategia: 'interrupcion', cada: 64 },
  comparar: {
    rotulos: ['Con avisos', 'Preguntando'],
    configuracion: { estrategia: 'sondeo', cada: 64 },
  },
  horizonte: 24,
  fotogramas: [0, 1, 2, 3],
  prediccion: {
    pregunta: '¿Cuánto tiempo les queda a los programas si el núcleo pregunta sin parar?',
    opciones: ['Casi todo, porque casi nunca hay nada que hacer', 'Más o menos la mitad', 'Nada'],
    segun: 'las-dos-historias',
    correcta: ([, preguntando]) => {
      const { calcular } = preguntando.estado.tiempo;
      if (calcular === 0) return 2;
      return calcular * 4 > preguntando.estado.ahora * 3 ? 0 : 1;
    },
    explicacion: ([avisos, preguntando]) =>
      `Preguntar también ocupa el procesador, aunque la respuesta sea que no. Preguntando, los programas corren el ${libreEn(preguntando.estado)} del tiempo, y con avisos, el ${libreEn(avisos.estado)}. A cambio, el que pregunta se entera antes. Un paquete espera como mucho ${enMicrosegundos(preguntando.estado.mayorEspera)}, y con avisos, ${enMicrosegundos(avisos.estado.mayorEspera)}.`,
  },
};

const avalancha: Escena = {
  id: 'avalancha',
  titulo: 'Un millón de paquetes por segundo',
  invitacion:
    'Llega un paquete cada microsegundo, que es justo lo que cuesta atender un aviso. En la segunda máquina, el primer aviso apaga los demás y el núcleo pasa a preguntar.',
  configuracion: { estrategia: 'interrupcion', cada: 4 },
  comparar: {
    rotulos: ['Un aviso por paquete', 'Un aviso y preguntar'],
    configuracion: { estrategia: 'mezcla', cada: 4 },
  },
  horizonte: 120,
  fotogramas: [0, 2, 6, 12],
  prediccion: {
    pregunta: '¿Cuánto tiempo les queda a los programas en la segunda máquina?',
    opciones: [
      'Casi nada, porque llegan los mismos paquetes',
      'Más o menos la cuarta parte',
      'Más o menos la mitad',
    ],
    segun: 'las-dos-historias',
    correcta: ([, mezcla]) => {
      const { tiempo, ahora } = mezcla.estado;
      if (tiempo.calcular * 8 < ahora) return 0;
      return tiempo.calcular * 8 < ahora * 3 ? 1 : 2;
    },
    explicacion: ([avisos, mezcla]) =>
      `El ${libreEn(mezcla.estado)}, y además trata ${mezcla.estado.tratados} de los ${contarPaquetes(mezcla.estado.llegados)}. Entrar en el núcleo cuesta lo mismo para recoger uno que para recoger varios, y esta máquina entra una vez y sigue preguntando. La primera entra por cada paquete. Cuando sale ya ha llegado otro, y de ${contarPaquetes(avisos.estado.llegados)} trata ${avisos.estado.tratados}.`,
  },
};

const agruparAvisos: Escena = {
  id: 'agrupar-los-avisos',
  titulo: 'Un aviso para cuatro paquetes',
  invitacion:
    'Llega un paquete cada 2 µs. En la segunda máquina la tarjeta se calla hasta que junta cuatro, o hasta que el primero lleva 10 µs esperando.',
  configuracion: { estrategia: 'interrupcion', cada: 8 },
  comparar: {
    rotulos: ['Un aviso por paquete', 'Un aviso por grupo'],
    configuracion: { estrategia: 'agrupar', cada: 8 },
  },
  horizonte: 80,
  fotogramas: [0, 4, 5, 9],
  prediccion: {
    pregunta: '¿Qué se pierde al agrupar los avisos?',
    opciones: [
      'Rapidez, porque los paquetes esperan más',
      'Paquetes, porque se acumulan en la tarjeta',
      'Tiempo de los programas',
    ],
    segun: 'las-dos-historias',
    correcta: ([uno, grupo]) => {
      if (grupo.estado.perdidos > uno.estado.perdidos) return 1;
      return grupo.estado.tiempo.calcular < uno.estado.tiempo.calcular ? 2 : 0;
    },
    explicacion: ([uno, grupo]) =>
      `Los programas ganan, y pasan del ${libreEn(uno.estado)} al ${libreEn(grupo.estado)} del tiempo, porque se entra muchas menos veces. El primer paquete de cada grupo espera a los otros tres. Lo que más ha esperado uno pasa de ${enMicrosegundos(uno.estado.mayorEspera)} a ${enMicrosegundos(grupo.estado.mayorEspera)}.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'Libre',
  invitacion:
    'Elige la estrategia y cada cuánto llega un paquete. Con avisos, sueltos o por grupos, hay un ritmo a partir del cual los programas se quedan sin tiempo. Búscalo, y prueba ese mismo con la mezcla.',
  configuracion: { estrategia: 'interrupcion', cada: 8 },
  horizonte: 170,
  fotogramas: [0],
};

const ficha: FichaDeMesa = {
  id: 'ins-sondeo-o-interrupcion',
  titulo: 'Preguntar o esperar a que avisen',
  resumen:
    'Una tarjeta de red recibe paquetes a un ritmo fijo y un solo procesador reparte su tiempo entre recogerlos, tratarlos y ejecutar programas. Se puede cambiar el ritmo y la manera de enterarse.',
  representa: [
    'Atender un aviso cuesta un microsegundo aunque no haya casi nada que recoger.',
    'Un aviso pasa por delante de los paquetes que quedan por tratar. Por eso puede haber una máquina muy ocupada que no acaba nada.',
    'La tarjeta tiene una memoria pequeña, y lo que llega con ella llena se pierde.',
  ],
  omite: [
    'Lo que cuesta tratar un paquete y preguntar a la tarjeta son cifras elegidas para que quepan en el dibujo. La de atender un aviso es la que dan los apuntes del MIT.',
    'Hay un solo procesador. Con varios, uno puede dedicarse a la tarjeta y los demás, a los programas.',
    'Los paquetes llegan a un ritmo fijo. Los de verdad llegan a ráfagas, y la memoria de la tarjeta está para eso.',
    'Aquí un aviso espera a que acabe el paquete que se está tratando. En un procesador de verdad lo corta a la mitad, y los resultados casi no cambian.',
    'La tarjeta deja los paquetes en la memoria del ordenador ella sola, con DMA. Lo que se llena entonces es la lista de sitios que le ha preparado el núcleo, y aquí se dibuja como si fuera memoria suya.',
  ],
  fuentes: [
    { recurso: '03-libro-2023-ostep-36-file-devices', lugar: '§36.4, págs. 5 y 6' },
    { recurso: '03-guia_curso-2024-mit-61810-l-interrupt', lugar: '«Interrupt evolution»' },
  ],
};

export const mesaDeAvisos: MesaDeAvisos = {
  ficha,
  motor,
  escenarios: [deTardeEnTarde, avalancha, agruparAvisos, libre],
};

export default registrar(mesaDeAvisos);
