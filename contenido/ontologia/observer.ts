import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'observer',
  nombre: 'Observer',
  ingles: 'Observer',
  variantes: ['patrón Observer', 'patrón observador'],
  necesidad:
    'Cuando algo cambia, varias partes del programa tienen que enterarse, y quien cambia no debería conocerlas a todas por su nombre.',
  definicion:
    'Patrón en el que un objeto guarda la lista de quienes quieren enterarse de sus cambios y, cada vez que cambia, llama a una función de cada uno.',
  frontera:
    'La llamada es directa y espera a que cada uno acabe. Si entre medias hay una cola, o un hilo que reparte los avisos, ya es otra cosa, con otros costes y otros fallos.',
  falsosAmigos: [
    {
      palabra: 'observable',
      idioma: 'en',
      aclaracion:
        'En las bibliotecas de programación reactiva es una secuencia de valores que llegan con el tiempo. Se parece en que hay que apuntarse para recibirlos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'Separa a quien cambia de quien tiene que enterarse.',
    },
    {
      termino: 'puntero-a-funcion',
      vinculo: 'se-implementa-con',
      explicacion: 'En C, cada apuntado es una función y un puntero con sus datos.',
    },
  ],
  citas: [
    { recurso: '15_lib_2014_nystrom_gpp_observer', lugar: '«The subject» y «It’s too fast?»' },
    { recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§3.2, p. 6' },
  ],
});
