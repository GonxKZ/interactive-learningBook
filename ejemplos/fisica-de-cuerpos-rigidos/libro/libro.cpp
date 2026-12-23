// Un libro de 1 kg y 24 × 17 × 3 cm da una vuelta por segundo en el aire, y nadie lo toca.
#include <algorithm>
#include <numbers>
#include <print>
#include "tres.hpp"

constexpr double H = 1.0 / 60, VUELTA = 2 * std::numbers::pi;

// region: inercia
// Lo que cuesta hacerlo girar alrededor de cada uno de sus ejes, en kg·m².
constexpr double ALTO = 0.24, ANCHO = 0.17, GRUESO = 0.03;
constexpr Vec I{
    (ANCHO * ANCHO + GRUESO * GRUESO) / 12,  // el asador
    (ALTO * ALTO + GRUESO * GRUESO) / 12,    // la voltereta
    (ALTO * ALTO + ANCHO * ANCHO) / 12,      // la peonza
};
// endregion

struct Libro {
    Giro q;
    Vec w;  // velocidad de giro, en el mundo
};

// region: momento
Vec momento(const Libro& l) {
    Vec w = girar(al_reves(l.q), l.w);              // vista desde el libro
    return girar(l.q, {w.x * I.x, w.y * I.y, w.z * I.z});
}

Vec velocidad(Giro q, Vec momento) {
    Vec m = girar(al_reves(q), momento);
    return girar(q, {m.x / I.x, m.y / I.y, m.z / I.z});
}
// endregion

// region: paso
// El momento no cambia, porque nadie lo toca. La velocidad se vuelve a sacar de él.
void paso(Libro& l, Vec momento) {
    Giro mitad = avanzar(l.q, l.w, H / 2);
    l.q = avanzar(l.q, velocidad(mitad, momento), H);
    l.w = velocidad(l.q, momento);
}
// endregion

// region: motor
// Lo que hacen muchos motores: si nadie lo toca, la velocidad de giro se queda como estaba.
void paso_de_motor(Libro& l) { l.q = avanzar(l.q, l.w, H); }
// endregion

double energia(const Libro& l) { return punto(l.w, momento(l)) / 2; }

// Hacia dónde mira ahora el eje del libro alrededor del que se lanzó. 1 es igual que al empezar.
void lanzar(const char* como, Vec eje, Vec desvio, bool motor = false) {
    Libro l{{}, (eje + desvio * 0.01) * VUELTA};
    Vec m = momento(l);
    double e = energia(l), cambia = 0;
    std::print("{:12}", como);
    for (int k = 0; k <= 360; ++k) {
        if (k % 60 == 0) std::print("{:7.2f}", punto(girar(l.q, eje), eje));
        motor ? paso_de_motor(l) : paso(l, m);
        cambia = std::max(cambia, largo(momento(l) - m) / largo(m));
    }
    std::println("{:9.1e}{:10.1e}", energia(l) / e - 1, cambia);
}

int main(int argc, char**) {
    std::print("{:12}", "");
    for (int segundo = 0; segundo <= 6; ++segundo) std::print("{:5} s", segundo);
    std::println("   energía   momento");
    if (argc > 1) {
        lanzar("voltereta", {0, 1, 0}, {0, 0, 1}, true);
        return 0;
    }
    lanzar("asador", {1, 0, 0}, {0, 1, 0});
    lanzar("voltereta", {0, 1, 0}, {0, 0, 1});
    lanzar("peonza", {0, 0, 1}, {1, 0, 0});
}
