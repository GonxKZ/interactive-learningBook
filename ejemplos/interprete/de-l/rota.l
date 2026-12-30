regla envejece(p: Particula, dt: Num) -> Particula {
    devuelve p con { edad: 60 / (p.id - 1) };
}

regla mueve(p: Particula, dt: Num) -> Particula {
    devuelve p con { x: p.x + p.vx * dt };
}
