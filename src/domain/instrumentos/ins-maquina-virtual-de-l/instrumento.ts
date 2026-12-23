/** La máquina virtual de L con los programas de su capítulo. El motor es el del lenguaje. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motorDeMaquina } from '#dominio/lenguaje-l/index.ts';
import type {
  AccionDeEjecucion,
  ConfiguracionDeEjecucion,
  DetalleDeInstruccion,
  EstadoDeEjecucion,
  Maquina,
  SucesoDeEjecucion,
} from '#dominio/lenguaje-l/index.ts';

const BUCLE = `fn principal() {
    var s = 0;
    para i en 0..3 {
        s = s + i * i;
    }
    escribe(texto(s));
}
`;

/** `escapa.l`, el del capítulo. */
const ESCAPA = `fn busca(limite: Ent) -> fn() -> Ent {
    para i en 0..limite {
        si i * i > 50 {
            devuelve fn() -> Ent { devuelve i; };
        }
    }
    devuelve fn() -> Ent { devuelve 0; };
}

fn principal() {
    sea primero = busca(100);
    escribe(texto(primero()));
}
`;

/** `comparte.l`, el del capítulo. */
const COMPARTE = `fn principal() {
    var n = 0;
    sea suma = fn() { n = n + 1; };
    suma();
    suma();
    escribe(texto(n));
}
`;

const pasos = (cuantos: number): readonly AccionDeEjecucion[] =>
  Array.from({ length: cuantos }, () => 'paso');

export const mesaDeLaMaquinaDeL: Mesa<
  ConfiguracionDeEjecucion,
  EstadoDeEjecucion<Maquina>,
  AccionDeEjecucion,
  SucesoDeEjecucion<DetalleDeInstruccion>
> = {
  ficha: {
    id: 'ins-maquina-virtual-de-l',
    titulo: 'La máquina virtual de L',
    resumen: 'El código de un programa de L, ejecutado instrucción a instrucción, con su pila a la vista.',
    representa: [
      'Es la máquina del lenguaje, con su compilador. El código es el que ejecuta, y la pila, la que tiene en ese momento.',
      'Una variable capturada está en la pila mientras dura su bloque, y después en su celda.',
    ],
    omite: [
      'Lo que ocupa cada valor en la memoria del ordenador, y quién recoge las celdas que ya no usa nadie.',
      'Cómo encuentra la máquina el código de cada instrucción, que es lo que más tarda.',
    ],
    fuentes: [
      { recurso: '06-2021-nystrom-crafting-interpreters-24-calls-and-functions', lugar: '§24.5.1' },
      { recurso: '06-2021-nystrom-crafting-interpreters-25-closures', lugar: '§25.2 y §25.4' },
    ],
  },
  motor: motorDeMaquina,
  escenarios: [
    {
      id: 'un-bucle',
      titulo: 'Tres vueltas de un bucle',
      invitacion: 'Cada operación saca de la pila lo que necesita y deja encima su resultado.',
      configuracion: { fuente: BUCLE },
      // Apuntar la función y llamarla.
      preparacion: pasos(2),
      horizonte: 160,
      fotogramas: [0, 12, 14, 21],
    },
    {
      id: 'una-variable-que-se-muda',
      titulo: 'Una función que se lleva la `i`',
      invitacion: '`busca` va por el 8. La función que devuelve usa `i`, que está en la pila de `busca`.',
      configuracion: { fuente: ESCAPA },
      preparacion: pasos(152),
      horizonte: 24,
      fotogramas: [0, 13, 14, 17],
    },
    {
      id: 'dos-que-comparten',
      titulo: 'Una variable en dos funciones',
      invitacion: '`principal` y la función de dentro usan la misma `n`. Escribe tu programa y ejecútalo.',
      configuracion: { fuente: COMPARTE },
      preparacion: pasos(2),
      horizonte: 160,
      fotogramas: [0, 3, 9, 12],
    },
  ],
};

export default registrar(mesaDeLaMaquinaDeL);
