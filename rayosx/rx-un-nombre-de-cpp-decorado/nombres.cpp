struct Particula { float y, vy; };

namespace fisica {
void avanza(Particula &p, float dt) { p.y += p.vy * dt; }
void avanza(Particula &p, double dt) { p.y += p.vy * dt; }
}

extern "C" float altura(const Particula *p);

float mira(const Particula &p) { return altura(&p); }
