// El horno blanco: llega la misma luz de todas partes. ¿Cuánta sale?
#include <print>
#include <random>

#include "luz.hpp"

// El i-ésimo de n puntos bien repartidos en un cuadrado (Hammersley).
double vuelta(unsigned i) {
    double r = 0, b = 0.5;
    for (; i != 0; i /= 2, b /= 2) r += b * (i % 2);
    return r;
}

constexpr unsigned N = 65536;

// Uno de los N espejitos, elegido más a menudo si hay muchos como él.
V espejito(unsigned i, double a) {
    const double u = (i + 0.5) / N, giro = 2 * pi * vuelta(i);
    const double c = std::sqrt((1 - u) / (1 + (a * a - 1) * u)), s = std::sqrt(1 - c * c);
    return {s * std::cos(giro), s * std::sin(giro), c};
}

// region: horno
// La parte de la luz que sale hacia v. Con f0 = 1 el metal no absorbe.
double horno(double angulo, double rugosidad, double f0) {
    const double a = rugosidad * rugosidad;
    const V v{std::sin(angulo), 0, std::cos(angulo)}, n{0, 0, 1};
    double suma = 0;
    for (unsigned i = 0; i < N; ++i) {
        const V h = espejito(i, a);
        const V l = h * (2 * punto(v, h)) - v;  // la luz que él refleja a v
        if (punto(n, l) <= 0) continue;
        suma += fresnel(punto(v, h), f0) * vistos(punto(n, l), a) *
                vistos(v.z, a) * punto(v, h) / (h.z * v.z);
    }
    return suma / N;
}
// endregion

void metal() {
    std::println("un metal que no absorbe nada, en un horno que da 1");
    std::println("rugosidad   de frente   a 60 grados   a 80 grados");
    for (double r : {0.1, 0.3, 0.5, 0.7, 0.8, 0.9, 1.0})
        std::println("{:9.1f} {:11.3f} {:13.3f} {:13.3f}", r, horno(0, r, 1), horno(pi / 3, r, 1),
                     horno(pi * 4 / 9, r, 1));
}

int main(int cuantos, char**) {
    if (cuantos > 1) {
        metal();
        return 0;
    }
    // region: difuso
    double suma = 0;  // el difuso, sumando por franjas del cielo
    const double paso = pi / 2 / 1000;
    for (int i = 0; i < 1000; ++i) {
        const double t = (i + 0.5) * paso;
        suma += std::cos(t) * std::sin(t) * 2 * pi * paso;
    }
    // endregion
    std::println("una pared blanca, sin dividir entre pi   {:.3f}", suma);
    std::println("la misma, dividiendo                     {:.3f}", suma / pi);
    std::println("plástico blanco, a 60 grados, difuso y brillo sin más   {:.3f}", suma / pi + horno(pi / 3, 0.3, 0.04));
    std::println("quitando al difuso lo que ya es brillo                  {:.3f}",
                 (1 - horno(pi / 3, 0.3, 0.04)) * suma / pi + horno(pi / 3, 0.3, 0.04));

    // region: ida
    std::mt19937 azar(1986);
    std::uniform_real_distribution<double> d(-1, 1);
    double lejos = 0;
    for (int i = 0; i < 100'000; ++i) {
        const V l = unidad({d(azar), d(azar), std::abs(d(azar)) + 0.01});
        const V v = unidad({d(azar), d(azar), std::abs(d(azar)) + 0.01});
        const double ida = brillo({0, 0, 1}, l, v, 0.4, 0.04);
        const double vuelve = brillo({0, 0, 1}, v, l, 0.4, 0.04);
        lejos = std::max(lejos, std::abs(ida - vuelve) / ida);
    }
    // endregion
    std::println("\ncien mil parejas de luz y ojos, cambiadas de sitio");
    std::println("la mayor diferencia es {}", lejos < 1e-12 ? "menor que una billonésima" : "grande");
}
