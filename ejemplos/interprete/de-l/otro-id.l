regla gravedad(p: Particula, dt: Num) -> Particula {
    devuelve p con { vy: p.vy - 9.8 * dt };
}

regla cambia(p: Particula, dt: Num) -> Particula {
    devuelve p con { id: p.id + 1, vy: 0.0 };
}
