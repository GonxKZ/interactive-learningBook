import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const TABLA_PEQUENA: Configuracion = {
  filas: 8,
  columnas: 8,
  porBloque: 4,
  caben: 4,
  recorrido: 'por-filas',
  semilla: 2026,
  ritmo: 'dato',
};

const TABLA_DEL_EJERCICIO: Configuracion = {
  ...TABLA_PEQUENA,
  filas: 16,
  columnas: 16,
  recorrido: 'por-columnas',
  ritmo: 'linea',
};

export const mesaDeLaMemoriaExterna: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-memoria-externa',
    titulo: 'Contar viajes',
    resumen: 'Una tabla de números en una memoria lejana, y los bloques que hay que traer para recorrerla.',
    representa: [
      'Que los datos viajan en bloques, y que leer lo que ya está cerca sale gratis.',
      'Que la tabla se guarda fila detrás de fila, como la guarda C.',
      'Una memoria cercana que, cuando está llena, olvida el bloque que lleva más tiempo sin usarse. El modelo deja elegir cuál se va, y con otra regla salen otras cuentas.',
      'Cuántos viajes cuesta cada recorrido, contados uno a uno.',
    ],
    omite: [
      'El tiempo. En el modelo todos los viajes cuestan lo mismo y se hacen de uno en uno. Un ordenador de verdad adelanta algunos y hace varios a la vez.',
      'Las demás memorias. En un ordenador hay varias, cada una más grande y más lenta que la anterior.',
      'Las escrituras. Un bloque que se ha cambiado cuesta otro viaje al olvidarlo, y aquí solo se lee.',
    ],
    fuentes: [
      { recurso: 'mit-6851-lec7', lugar: 'p. 1 y 2' },
      { recurso: 'slotin-2022-alg-08_external_memory_model', lugar: '«Cache-Aware Model»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'filas-o-columnas',
      titulo: 'La misma tabla, por filas y por columnas',
      invitacion:
        'La tabla tiene 8 filas de 8 números, y cerca caben 4 bloques de 4. Mira qué bloque se olvida cada vez.',
      configuracion: TABLA_PEQUENA,
      comparar: {
        rotulos: ['Por filas', 'Por columnas'],
        configuracion: { ...TABLA_PEQUENA, recorrido: 'por-columnas' },
      },
      horizonte: 64,
      fotogramas: [0, 5, 32, 64],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos viajes cuesta por columnas, si por filas son 16?',
        opciones: ['También 16, porque se leen los mismos datos', '32, el doble', '64, uno por dato'],
        correcta: ([, { estado }]) => [16, 32, 64].indexOf(estado.viajes),
        explicacion: ([, { estado }]) =>
          `Son ${String(estado.viajes)}. Al bajar por una columna, cada número está en un bloque distinto, y son 8 filas para 4 bloques. Cuando se vuelve arriba para empezar la columna siguiente, el bloque que hacía falta ya se ha olvidado.`,
      },
    },
    {
      id: 'barajados',
      titulo: 'La misma tabla, sin ningún orden',
      invitacion:
        'Los datos se piden barajados. De vez en cuando uno cae en un bloque que está cerca, y sale gratis por casualidad.',
      configuracion: { ...TABLA_PEQUENA, recorrido: 'barajado' },
      horizonte: 64,
      fotogramas: [0, 16, 64],
    },
    {
      id: 'cuanta-memoria-hace-falta',
      titulo: 'Cuánta memoria hace falta para ir por columnas',
      invitacion:
        'Cada avance lee una columna entera. Cambia cuántos bloques caben cerca y vuelve a contar los viajes.',
      configuracion: TABLA_DEL_EJERCICIO,
      horizonte: 16,
      fotogramas: [0, 1, 4, 16],
    },
  ],
};

export default registrar(mesaDeLaMemoriaExterna);
