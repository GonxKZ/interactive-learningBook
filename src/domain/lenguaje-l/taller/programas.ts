/** Los programas que el taller trae puestos. Todos mueven partículas, y cada uno enseña algo distinto de L. */

/** Un cambio que el taller propone y hace él solo: quien lee desde un teléfono no tiene que escribirlo. */
export interface Variacion {
  readonly id: string;
  /** Detrás de «Prueba con»: «una suma», «más espacios». */
  readonly rotulo: string;
  /** Cada trozo que cambia y lo que se pone en su sitio. Los dos están una sola vez en el programa. */
  readonly cambia: readonly (readonly [de: string, a: string])[];
  /** El trozo que queda elegido, que es donde se ve la diferencia. */
  readonly elegido: string;
  /** Qué ha pasado en las etapas y en la caja. Cabe en tres renglones. */
  readonly queHaPasado: string;
  /** Si solo se nota con las partículas en el sitio del que salieron: las que ya se han parado no se enteran. */
  readonly desdeElPrincipio?: true;
}

export interface ProgramaDelTaller {
  readonly id: string;
  readonly titulo: string;
  readonly fuente: string;
  /** El trozo que aparece elegido. Está una sola vez en el programa. */
  readonly elegido: string;
  readonly variaciones: readonly Variacion[];
}

const CUADRADO = `fn cuadrado(n: Ent) -> Ent {
    devuelve n * n;
}

# Cada partícula va a su sitio de la curva.
regla dibuja(p: Particula, dt: Num) -> Particula {
    sea n = p.id % 101;
    sea alto = min(num(cuadrado(n)) / LADO, LADO);
    devuelve p con {
        x: p.x + (num(n) - p.x) * 3.0 * dt,
        y: p.y + (alto - p.y) * 3.0 * dt,
    };
}`;

const REBOTAN = `sea G = 9.8;
sea REBOTE = 0.8;

regla cae(p: Particula, dt: Num) -> Particula {
    devuelve p con { vy: p.vy - G * dt };
}

regla avanza(p: Particula, dt: Num) -> Particula {
    devuelve p con {
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
    };
}

regla suelo(p: Particula, dt: Num) -> Particula {
    si p.y < RADIO y p.vy < 0.0 {
        devuelve p con { y: RADIO, vy: -p.vy * REBOTE };
    }
    devuelve p;
}

regla paredes(p: Particula, dt: Num) -> Particula {
    si p.x < RADIO o p.x > LADO - RADIO {
        devuelve p con {
            x: max(RADIO, min(p.x, LADO - RADIO)),
            vx: -p.vx,
        };
    }
    devuelve p;
}`;

const GIRAN = `# Todas caen hacia el centro, como los planetas.
sea CENTRO = LADO / 2.0;
sea ATRAE = 9000.0;

regla atrae(p: Particula, dt: Num) -> Particula {
    sea dx = CENTRO - p.x;
    sea dy = CENTRO - p.y;
    sea lejos = max(4.0, raiz(dx * dx + dy * dy));
    sea tira = ATRAE / (lejos * lejos * lejos);
    devuelve p con {
        vx: p.vx + dx * tira * dt,
        vy: p.vy + dy * tira * dt,
    };
}

regla avanza(p: Particula, dt: Num) -> Particula {
    devuelve p con {
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
    };
}`;

const FUENTE = `# Cada partícula sale otra vez cuando toca el suelo.
fn reparte(id: Ent, cuantos: Ent) -> Num {
    devuelve num(id * 7919 % cuantos) / num(cuantos);
}

regla vuela(p: Particula, dt: Num) -> Particula {
    sea vy = p.vy - 9.8 * dt;
    devuelve p con {
        x: p.x + p.vx * dt,
        y: p.y + vy * dt,
        vy: vy,
    };
}

regla sale(p: Particula, dt: Num) -> Particula {
    si p.y > 0.0 {
        devuelve p;
    }
    sea lado = reparte(p.id, 101) - 0.5;
    devuelve p con {
        x: LADO / 2.0,
        y: 0.1,
        vx: 11.0 * lado,
        vy: 30.0 + 12.0 * reparte(p.id, 53),
    };
}`;

const VIENTO = `# Una función que devuelve otra: cada viento lleva su fuerza.
fn viento(fuerza: Num) -> fn(Num) -> Num {
    devuelve fn(altura: Num) -> Num {
        devuelve fuerza * (altura / LADO - 0.5);
    };
}
sea sopla = viento(30.0);

regla empuja(p: Particula, dt: Num) -> Particula {
    sea frena = 1.0 - 0.6 * dt;
    devuelve p con {
        vx: p.vx * frena + sopla(p.y) * dt,
        vy: p.vy * frena + (p.x / LADO - 0.5) * -20.0 * dt,
    };
}

regla avanza(p: Particula, dt: Num) -> Particula {
    devuelve p con {
        x: (p.x + p.vx * dt + LADO) % LADO,
        y: (p.y + p.vy * dt + LADO) % LADO,
    };
}`;

const SE_PARA = `# Una de cada diez partículas divide entre cero.
regla avanza(p: Particula, dt: Num) -> Particula {
    sea turno = 100 / (p.id % 10);
    devuelve p con {
        x: (p.x + 0.2 * num(turno) * dt) % LADO,
        edad: p.edad + 1,
    };
}`;

export const PROGRAMAS_DEL_TALLER: readonly ProgramaDelTaller[] = [
  {
    id: 'cuadrado',
    titulo: 'Cuadrado',
    fuente: CUADRADO,
    elegido: 'n * n',
    variaciones: [
      {
        id: 'espacios',
        rotulo: 'más espacios',
        cambia: [['n * n', 'n  *  n']],
        elegido: 'n  *  n',
        queHaPasado:
          'Significa lo mismo y hace lo mismo. Solo cambia un número: el `*` ha pasado de la columna 16 a la 17, y es ahí donde L avisa si el resultado no cabe.',
      },
      {
        id: 'suma',
        rotulo: 'una suma',
        cambia: [['n * n', 'n + n']],
        elegido: 'n + n',
        queHaPasado:
          'La curva se cae y queda una recta casi en el suelo, porque 100 por 100 son 10 000 y 100 más 100 no pasa de 200. En cada etapa solo ha cambiado la instrucción que hace la cuenta.',
      },
      {
        id: 'no-cabe',
        rotulo: 'un número que no cabe',
        cambia: [['n * n', 'n * 100000000000000000']],
        elegido: 'n * 100000000000000000',
        queHaPasado:
          'El mayor `Ent` es 9 223 372 036 854 775 807. Con `n` hasta 92 el producto cabe; de 93 en adelante no, y esas partículas se quedan donde estaban: son las que toman el salto `jo`.',
      },
      {
        id: 'decimales',
        rotulo: 'decimales',
        cambia: [
          ['n: Ent) -> Ent', 'n: Num) -> Num'],
          ['num(cuadrado(n))', 'cuadrado(num(n))'],
        ],
        elegido: 'n * n',
        queHaPasado:
          'Con `Num` no hay nada que vigilar, porque un producto que no cabe vale `inf`. De las ocho líneas de LLVM IR quedan tres, y las partículas no notan la diferencia.',
      },
    ],
  },
  {
    id: 'rebotan',
    titulo: 'Rebotan',
    fuente: REBOTAN,
    elegido: 'p.vy - G * dt',
    variaciones: [
      {
        id: 'luna',
        rotulo: 'la gravedad de la Luna',
        desdeElPrincipio: true,
        cambia: [['G = 9.8', 'G = 1.62']],
        elegido: '1.62',
        queHaPasado:
          'En la Luna todo pesa unas seis veces menos. En las etapas solo cambia la constante, y en x86-64 ni eso, porque ahí las instrucciones la leen de la memoria.',
      },
      {
        id: 'sin-perder',
        rotulo: 'un suelo que no quita fuerza',
        desdeElPrincipio: true,
        cambia: [['REBOTE = 0.8', 'REBOTE = 1.0']],
        elegido: '-p.vy * REBOTE',
        queHaPasado:
          'Ahora el suelo devuelve toda la velocidad y no se paran nunca. El producto por 1.0 sigue en todas las etapas, aunque no sirva de nada, porque nadie ha pasado a quitarlo.',
      },
    ],
  },
  {
    id: 'giran',
    titulo: 'Giran',
    fuente: GIRAN,
    elegido: 'raiz(dx * dx + dy * dy)',
    variaciones: [
      {
        id: 'doble',
        rotulo: 'el doble de fuerza',
        desdeElPrincipio: true,
        cambia: [['ATRAE = 9000.0', 'ATRAE = 18000.0']],
        elegido: '18000.0',
        queHaPasado:
          'Con tanta fuerza van demasiado despacio para seguir a la misma distancia, y todas caen hacia dentro antes de volver a salir.',
      },
      {
        id: 'muelle',
        rotulo: 'una fuerza de muelle',
        desdeElPrincipio: true,
        cambia: [['ATRAE / (lejos * lejos * lejos)', '0.8']],
        elegido: '0.8',
        queHaPasado:
          'Un muelle tira más cuanto más lejos se está, y así todas tardan lo mismo en dar la vuelta: el anillo se encoge y se ensancha entero.',
      },
    ],
  },
  {
    id: 'fuente',
    titulo: 'Fuente',
    fuente: FUENTE,
    elegido: 'p.vy - 9.8 * dt',
    variaciones: [
      {
        id: 'abierta',
        rotulo: 'un chorro más abierto',
        cambia: [['11.0 * lado', '30.0 * lado']],
        elegido: '30.0 * lado',
        queHaPasado:
          'Cada partícula sale con casi el triple de velocidad hacia los lados. Las que ya estaban en el aire siguen como iban, y se nota el cambio cuando vuelven a salir.',
      },
      {
        id: 'peso',
        rotulo: 'el doble de peso',
        cambia: [['p.vy - 9.8 * dt', 'p.vy - 19.6 * dt']],
        elegido: '19.6',
        queHaPasado:
          'Con el doble de gravedad, la fuente llega a la mitad de altura: lo que sube es el cuadrado de la velocidad partido por dos veces la gravedad.',
      },
    ],
  },
  {
    id: 'viento',
    titulo: 'Viento',
    fuente: VIENTO,
    elegido: 'sopla(p.y) * dt',
    variaciones: [
      {
        id: 'triple',
        rotulo: 'el triple de viento',
        cambia: [['viento(30.0)', 'viento(90.0)']],
        elegido: 'viento(90.0)',
        queHaPasado:
          'La función `viento` no se ha tocado. Lo que cambia es el número que `sopla` lleva guardado, y con él sopla tres veces más fuerte.',
      },
      {
        id: 'reves',
        rotulo: 'el viento del revés',
        cambia: [['viento(30.0)', 'viento(-30.0)']],
        elegido: 'viento(-30.0)',
        queHaPasado:
          'Arriba sopla ahora hacia la izquierda y abajo hacia la derecha. En cada etapa aparece una instrucción de más, la que cambia el signo de 30.0.',
      },
    ],
  },
  {
    id: 'se-para',
    titulo: 'Se paran',
    fuente: SE_PARA,
    elegido: '100 / (p.id % 10)',
    variaciones: [
      {
        id: 'nunca-cero',
        rotulo: 'un divisor que nunca es cero',
        cambia: [['p.id % 10)', 'p.id % 10 + 1)']],
        elegido: '100 / (p.id % 10 + 1)',
        queHaPasado:
          'Sumando 1, el divisor va de 1 a 10 y ya no se para ninguna. La comprobación sigue en todas las etapas: el compilador no sabe que `p.id` nunca es negativo, y con -1 saldría cero.',
      },
      {
        id: 'decimales',
        rotulo: 'decimales',
        cambia: [
          ['100 / (p.id % 10)', '100.0 / num(p.id % 10)'],
          ['0.2 * num(turno)', '0.2 * turno'],
        ],
        elegido: '100.0 / num(p.id % 10)',
        queHaPasado:
          'Con decimales, dividir entre cero da `inf` y el programa sigue. Pero el resto de `inf` es `nan`, y esas partículas ya no están en ningún sitio de la caja.',
      },
    ],
  },
];

type Cambios = Variacion['cambia'];

/** Cambia cada trozo por el suyo. Si alguno no está, o está dos veces, no se sabe qué hay que cambiar. */
function poner(texto: string, cambios: Cambios): string | null {
  let nuevo = texto;
  for (const [de, a] of cambios) {
    if (nuevo.split(de).length !== 2) return null;
    nuevo = nuevo.replace(de, () => a);
  }
  return nuevo;
}

/** El programa con esa variación. Lo que se haya tocado en otra parte se queda como está. */
export const variar = (texto: string, { cambia }: Variacion): string | null => poner(texto, cambia);

/** El programa sin ella. */
export const desvariar = (texto: string, { cambia }: Variacion): string | null =>
  poner(
    texto,
    cambia.toReversed().map(([de, a]) => [a, de] as const),
  );
