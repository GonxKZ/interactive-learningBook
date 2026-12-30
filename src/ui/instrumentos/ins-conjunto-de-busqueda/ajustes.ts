/** Lo que se cambia sin tocar el dibujo: de qué tipo es el argumento y cómo se escribe la llamada. */
import type { Configuracion } from '#dominio/instrumentos/ins-conjunto-de-busqueda/instrumento.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const TIPOS = [
  { valor: 'punto', rotulo: '`geo::Punto`' },
  { valor: 'puntero', rotulo: '`geo::Punto*`' },
  { valor: 'vector', rotulo: '`std::vector<geo::Punto>`' },
  { valor: 'entero', rotulo: '`int`' },
] as const;
const LLAMADAS = [
  { valor: 'suelta', rotulo: '`avisar(p)`' },
  { valor: 'parentesis', rotulo: '`(avisar)(p)`' },
  { valor: 'global', rotulo: '`::avisar(p)`' },
] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'argumento',
    rotulo: 'El argumento es un',
    opciones: TIPOS,
    leer: ({ argumento }) => argumento,
    poner: (configuracion, valor) => ({
      ...configuracion,
      argumento: TIPOS.find((uno) => uno.valor === valor)?.valor ?? configuracion.argumento,
    }),
  },
  {
    clase: 'elegir',
    id: 'llamada',
    rotulo: 'Se escribe',
    opciones: LLAMADAS,
    leer: ({ llamada }) => llamada,
    poner: (configuracion, valor) => ({
      ...configuracion,
      llamada: LLAMADAS.find((una) => una.valor === valor)?.valor ?? configuracion.llamada,
    }),
  },
];
