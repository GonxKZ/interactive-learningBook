/** Los programas que el taller trae puestos. Todos mueven partículas, y cada uno enseña algo distinto de L. */

export interface ProgramaDelTaller {
  readonly id: string;
  readonly titulo: string;
  readonly fuente: string;
  /** El trozo que aparece elegido. Está una sola vez en el programa. */
  readonly elegido: string;
}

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
}
`;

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
}
`;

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
}
`;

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
}
`;

const SE_PARA = `# Una de cada diez partículas divide entre cero.
regla avanza(p: Particula, dt: Num) -> Particula {
    sea turno = 100 / (p.id % 10);
    devuelve p con {
        x: (p.x + 0.2 * num(turno) * dt) % LADO,
        edad: p.edad + 1,
    };
}
`;

export const PROGRAMAS_DEL_TALLER: readonly ProgramaDelTaller[] = [
  { id: 'rebotan', titulo: 'Rebotan', fuente: REBOTAN, elegido: 'p.vy - G * dt' },
  { id: 'giran', titulo: 'Giran', fuente: GIRAN, elegido: 'raiz(dx * dx + dy * dy)' },
  { id: 'fuente', titulo: 'Una fuente', fuente: FUENTE, elegido: '30.0 + 12.0 * reparte(p.id, 53)' },
  { id: 'viento', titulo: 'Viento', fuente: VIENTO, elegido: 'sopla(p.y) * dt' },
  { id: 'se-para', titulo: 'Se paran', fuente: SE_PARA, elegido: '100 / (p.id % 10)' },
];
