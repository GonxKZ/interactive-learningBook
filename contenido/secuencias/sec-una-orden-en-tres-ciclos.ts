import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';

/** Es la primera orden de la escena `dos-numeros` de `ins-cpu-minima`. */
const secuencia: Secuencia = {
  id: 'sec-una-orden-en-tres-ciclos',
  titulo: 'LOAD 10, de la memoria al acumulador',
  unidadDeTiempo: 'ciclos',
  participantes: [
    { id: 'contador', nombre: 'Contador', queEs: 'Empieza en 0.', termino: 'contador-de-programa' },
    {
      id: 'memoria',
      nombre: 'Memoria',
      queEs: 'En la celda 0 hay un 26 y en la 10, un 5.',
      termino: 'memoria',
    },
    {
      id: 'instruccion',
      nombre: 'Instrucción',
      queEs: 'El registro que guarda la orden.',
      termino: 'instruccion',
    },
    { id: 'dato', nombre: 'Dato', queEs: 'El registro que guarda lo que se trae para operar.' },
    { id: 'acumulador', nombre: 'Acumulador', queEs: 'El registro de las cuentas.', termino: 'registro' },
  ],
  intercambios: [
    {
      id: 'pide-orden',
      de: 'contador',
      a: 'memoria',
      sale: 0,
      llega: 0,
      texto: 'celda 0',
      explicacion: 'Empieza el primer ciclo. La dirección es la del contador.',
    },
    {
      id: 'llega-orden',
      de: 'memoria',
      a: 'instruccion',
      sale: 1,
      llega: 1,
      texto: 'el 26',
      explicacion: 'Al subir el reloj, el registro copia la orden, y el contador pasa a 1.',
    },
    {
      id: 'pide-dato',
      de: 'instruccion',
      a: 'memoria',
      sale: 1,
      llega: 1,
      texto: 'celda 10',
      explicacion: 'El control ha visto un LOAD, y la dirección es ahora la que trae la orden.',
    },
    {
      id: 'llega-dato',
      de: 'memoria',
      a: 'dato',
      sale: 2,
      llega: 2,
      texto: 'el 5',
      explicacion: 'Segundo flanco. El registro de dato copia el contenido de la celda 10.',
    },
    {
      id: 'al-acumulador',
      de: 'dato',
      a: 'acumulador',
      sale: 3,
      llega: 3,
      texto: 'el 5',
      explicacion: 'Tercer flanco. El dato ha atravesado la ALU sin cambiar y el acumulador lo copia.',
    },
  ],
  actividades: [
    {
      id: 'busca',
      de: 'memoria',
      desde: 0,
      hasta: 1,
      texto: 'busca la orden',
      explicacion: 'Tiene un ciclo entero para poner en la salida lo que hay en la celda 0.',
      espera: false,
    },
    {
      id: 'trae',
      de: 'memoria',
      desde: 1,
      hasta: 2,
      texto: 'trae el dato',
      explicacion: 'Lo mismo, con la celda 10.',
      espera: false,
    },
    {
      id: 'libre',
      de: 'memoria',
      desde: 2,
      hasta: 3,
      texto: 'no hace nada',
      explicacion: 'En la última fase de un LOAD nadie le pide nada.',
      espera: true,
    },
  ],
  citas: [{ recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.3' }],
};

export default secuencia;
