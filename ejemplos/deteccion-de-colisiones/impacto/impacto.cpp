#include <algorithm>
#include <cmath>
#include <print>

// Un palo de un metro con una punta a `alto` del suelo y la otra levantada. Gira
// alrededor de la primera, y la que choca es la segunda.
struct Palo {
    double alto, giro;
    double lejana(double t) const { return alto + std::sin(0.5 - giro * t); }
    double distancia(double t) const { return std::min(alto, lejana(t)); }
};

constexpr double cerca = 0.0001;  // una décima de milímetro

// region: avance
int avanzando(const Palo& palo, double& t) {
    t = 0;
    int vueltas = 0;
    while (palo.distancia(t) > cerca) {
        // Ningún punto del palo se mueve más deprisa que la punta.
        t += palo.distancia(t) / palo.giro;
        ++vueltas;
    }
    return vueltas;
}
// endregion

// region: biseccion
int partiendo(const Palo& palo, double& t) {
    // En `antes` está por encima, y en `despues`, por debajo.
    double antes = 0, despues = 1;
    int vueltas = 0;
    for (;;) {
        t = (antes + despues) / 2;
        ++vueltas;
        const double s = palo.lejana(t);
        if (std::abs(s) < cerca) return vueltas;
        (s > 0 ? antes : despues) = t;
    }
}
// endregion

int main() {
    std::println("{:>16} {:>12} {:>12} {:>12}", "punta de apoyo", "avanzando",
                 "partiendo", "instante");
    for (const double mm : {40.0, 20.0, 10.0, 5.0, 2.5, 1.25}) {
        const Palo palo{mm / 1000, 1};
        double a = 0, b = 0;
        const int n = avanzando(palo, a), m = partiendo(palo, b);
        std::println("{:>13} mm {:>12} {:>12} {:>12.4f}", mm, n, m, b);
        if (std::abs(a - b) > 0.001) std::println("ERROR {} {}", a, b);
    }
    // region: rozar
    const Palo rapido{0.01, 5.5};
    std::println("a 5,5 radianes por paso: antes a {:.2f} m, después a {:.2f} m, "
                 "y a la mitad a {:.2f} m",
                 rapido.lejana(0), rapido.lejana(1), rapido.lejana(0.5));
    // endregion
}
