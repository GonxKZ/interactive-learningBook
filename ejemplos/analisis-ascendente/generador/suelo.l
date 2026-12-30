estructura Particula { id: Ent, x: Num, y: Num, vx: Num, vy: Num }

# rebota contra el suelo y pierde un poco
regla suelo(p: Particula, dt: Num) -> Particula {
    si p.y < 0.0 y p.vy < 0.0 {
        devuelve p con { y: 0.0, vy: -0.9 * p.vy };
    }
    devuelve p;
}
