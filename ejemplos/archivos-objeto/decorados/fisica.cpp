struct Particula { float y, vy; };

namespace fisica {
void avanza(Particula &p, float dt) { p.y += p.vy * dt; }
void avanza(Particula &p, double dt) { p.y += p.vy * dt; }
}
void avanza(Particula &p, float dt) { fisica::avanza(p, dt); }

extern "C" float altura(const Particula *p) { return p->y; }
