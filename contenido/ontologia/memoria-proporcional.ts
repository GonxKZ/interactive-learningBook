import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-proporcional',
  nombre: 'memoria proporcional',
  ingles: 'proportional set size',
  variantes: ['PSS', 'Pss', 'tamaño proporcional del conjunto residente'],
  necesidad:
    'Si varios procesos comparten memoria, la residente de cada uno la cuenta entera. Al sumarlas para saber cuánto gastan entre todos, lo compartido sale tantas veces como procesos haya.',
  definicion:
    'Parte de la [[memoria-residente|memoria residente]] que le toca a un [[proceso]] cuando cada [[pagina|página]] se divide entre el número de procesos que la tienen en su memoria. Las páginas que solo usa él cuentan enteras.',
  frontera:
    'No dice cuánta memoria se liberaría al cerrar el proceso, porque la parte compartida sigue ocupada mientras quede otro que la use. Tampoco depende solo de lo que haga el proceso. Si uno de sus hermanos muere, su memoria proporcional crece sin que él haya pedido nada.',
  falsosAmigos: [
    {
      palabra: 'proporcional',
      idioma: 'es',
      aclaracion:
        'No es un porcentaje de la memoria de la máquina, como la columna %MEM de `top`. Se mide en bytes, y lo que se reparte es cada página entre quienes la comparten.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-residente',
      vinculo: 'se-distingue-de',
      explicacion:
        'La residente cuenta entera cada página que el proceso tiene en la RAM, la comparta o no. La proporcional nunca es mayor.',
    },
    {
      termino: 'pagina',
      vinculo: 'presupone',
      explicacion:
        'El reparto se hace página a página, y cada una puede tener un número distinto de usuarios.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-linux-proc', lugar: 'apartado de smaps, «proportional set size»' },
    { recurso: '03-guia_curso-2018-gregg-wss', lugar: 'introducción' },
  ],
});
