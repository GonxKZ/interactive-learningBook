import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grupo-de-control',
  nombre: 'grupo de control',
  ingles: 'control group',
  variantes: ['cgroup', 'control group', 'grupos de control', 'cgroup v2'],
  necesidad:
    'Un servicio son varios procesos que nacen y mueren. Ponerle un límite a cada uno no limita el total, y sumar lo que gastan a mano llega siempre tarde. Hace falta que el sistema operativo lleve la cuenta del conjunto.',
  definicion:
    'Conjunto de [[proceso|procesos]] de Linux al que el [[nucleo-del-sistema-operativo|núcleo del sistema operativo]] le lleva una cuenta común de memoria, procesador, disco y otros recursos, y al que se le pueden poner límites. Cada grupo es una carpeta dentro de `/sys/fs/cgroup`, y los hijos de un proceso nacen en el grupo de su padre.',
  frontera:
    'Un grupo de control mide y limita. No esconde nada ni aísla. Los procesos que están dentro ven los archivos, la red y los demás procesos igual que si estuvieran fuera, y para separarlos hacen falta los espacios de nombres, que son otro mecanismo.',
  falsosAmigos: [
    {
      palabra: 'group',
      idioma: 'en',
      aclaracion:
        'En Unix hay grupos de usuarios, que dan permisos sobre archivos, y grupos de procesos, que sirven para mandar una señal a varios a la vez. Ninguno de los dos cuenta memoria.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'proceso',
      vinculo: 'presupone',
      explicacion: 'Lo que se mete en un grupo son procesos, y cada uno está en uno solo.',
    },
    {
      termino: 'memoria-residente',
      vinculo: 'se-distingue-de',
      explicacion:
        'La cuenta de memoria de un grupo suma cada página una vez, incluye los archivos leídos y también lo que el sistema operativo gasta en nombre de sus procesos.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-kdoc-psi', lugar: '«Cgroup2 interface»' },
    { recurso: '03-especificacion-2025-kdoc-admin_mm_idle_page_tracking', lugar: '«Motivation»' },
  ],
});
