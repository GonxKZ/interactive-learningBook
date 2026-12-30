regla mueve(p: Particula, dt: Num) -> Particula {
    devuelve p con { x: p.x + p.vx * dt };
}

# region: paredes
regla paredes(p: Particula, dt: Num) -> Particula {
    sea derecha = LADO - RADIO;
    si p.x < RADIO {
        devuelve p con { x: RADIO, vx: -p.vx };
    }
    si p.x > derecha {
        devuelve p con { x: derecha, vx: -p.vx };
    }
    devuelve p;
}
# endregion
