struct Particula { float x, y, vx, vy; };

void avanza(Particula &p) { p.y += p.vy; }
