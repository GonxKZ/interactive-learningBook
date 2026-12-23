import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'complejidad-accidental',
  nombre: 'complejidad accidental',
  ingles: 'accidental complexity',
  variantes: ['accidental'],
  necesidad:
    'Buena parte de un programa no hace nada que haya pedido nadie. Guarda copias para ir más deprisa, libera memoria y convierte formatos. Es lo primero que conviene mirar cuando no se entiende.',
  definicion:
    'La que no viene del problema. La trae la manera de resolverlo, el lenguaje, la máquina o la prisa.',
  frontera:
    'Accidental no quiere decir que haya salido sin querer ni que sobre. Una caché es accidental y puede ser lo que hace que el programa se pueda usar. Quiere decir que se podría quitar sin que cambiara lo que el programa hace, solo lo que tarda.',
  falsosAmigos: [
    {
      palabra: 'accidental',
      idioma: 'en',
      aclaracion:
        'Brooks toma la palabra de Aristóteles, para quien un accidente es lo que una cosa tiene y podría no tener. No es un percance.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'complejidad-esencial',
      vinculo: 'se-distingue-de',
      explicacion: 'La esencial está en el problema, y ninguna herramienta la quita.',
    },
  ],
  citas: [
    { recurso: '16_pap_1986_brooks_no_silver_bullet_unc_tr86_020', lugar: 'p. 4 y 5' },
    { recurso: '16_pap_2006_moseley_marks_out_of_the_tar_pit', lugar: 'p. 21 a 26' },
  ],
});
