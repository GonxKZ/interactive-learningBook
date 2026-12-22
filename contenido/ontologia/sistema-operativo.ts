import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sistema-operativo',
  nombre: 'sistema operativo',
  ingles: 'operating system',
  variantes: ['SO', 'OS', 'sistemas operativos'],
  necesidad:
    'Varios programas quieren usar a la vez una máquina que tiene un procesador, una memoria y unos dispositivos. Alguien tiene que decidir qué le toca a cada uno, y no puede ser uno de los que compiten, porque los demás no tendrían por qué hacerle caso.',
  definicion:
    'Conjunto de programas que reparte los recursos de una máquina entre todos los demás, impide que se estorben y les da operaciones comunes, como abrir un archivo o empezar otro programa.',
  frontera:
    'La parte que hace el reparto es el [[nucleo-del-sistema-operativo|núcleo]]. La terminal, los servicios que arrancan con la máquina y la biblioteca de C también se consideran parte del sistema, pero corren con los mismos permisos que tus programas. Hay sistemas, como los de muchas placas pequeñas, en los que esa separación no existe y todo el código puede tocarlo todo.',
  falsosAmigos: [
    {
      palabra: 'distribución',
      idioma: 'es',
      aclaracion:
        'Ubuntu o Fedora son distribuciones: un núcleo Linux acompañado de miles de programas elegidos y empaquetados por alguien. Dos distribuciones distintas pueden llevar el mismo núcleo.',
    },
    {
      palabra: 'Linux',
      idioma: 'en',
      aclaracion:
        'En sentido estricto es solo el núcleo. En el habla corriente se llama así al sistema entero, y en estas páginas se dice «el núcleo» cuando importa la diferencia.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'nucleo-del-sistema-operativo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El núcleo es una parte del sistema operativo, la única que corre en modo privilegiado en un sistema como Linux.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-02-intro', lugar: 'págs. 2 a 4' },
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: 'cap. 2, pág. 21' },
  ],
});
