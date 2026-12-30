module fisica;

void avanza(Particula &p, float dt) {
    p.vy -= GRAVEDAD * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
}
