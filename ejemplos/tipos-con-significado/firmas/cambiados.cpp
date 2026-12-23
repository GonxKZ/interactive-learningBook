#include <print>

struct Particula {
    double x;
    double v;
};

// Pone la velocidad con la que recorrerá esa distancia en ese tiempo.
void mover(Particula& p, double distancia, double duracion) {
    p.v = distancia / duracion;
}

int main() {
    Particula p{0, 0};
    mover(p, 2, 10);   // diez metros en dos segundos
    std::println("va a {} metros por segundo", p.v);
}
