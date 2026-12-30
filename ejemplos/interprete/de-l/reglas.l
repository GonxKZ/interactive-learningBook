sea G = 9.8;
sea REBOTE = 0.9;

regla gravedad(p: Particula, dt: Num) -> Particula {
    devuelve p con { vy: p.vy - G * dt };
}

regla mueve(p: Particula, dt: Num) -> Particula {
    devuelve p con {
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        edad: p.edad + 1,
    };
}

regla suelo(p: Particula, dt: Num) -> Particula {
    si p.y < RADIO {
        devuelve p con { y: RADIO, vy: -p.vy * REBOTE };
    }
    devuelve p;
}
