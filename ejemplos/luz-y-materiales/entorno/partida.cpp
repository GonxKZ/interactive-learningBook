// Lo que refleja un metal de una habitación con una ventana.
#include <print>

#include "luz.hpp"

double vuelta(unsigned i) {
    double r = 0, b = 0.5;
    for (; i != 0; i /= 2, b /= 2) r += b * (i % 2);
    return r;
}

// region: entorno
// La luz que llega desde cada dirección: paredes, techo y una ventana.
double llega(V l) {
    const bool ventana = l.x > 0.55 && std::abs(l.y) < 0.3 && l.z > 0.2;
    return ventana ? 20 : 0.4 + 0.6 * std::max(0.0, l.z);
}
// endregion

// Llama a `hacer` con espejitos elegidos según la rugosidad.
template <typename Hacer>
void espejitos(double a, Hacer hacer) {
    constexpr unsigned N = 16384;
    for (unsigned i = 0; i < N; ++i) {
        const double u = (i + 0.5) / N, giro = 2 * pi * vuelta(i);
        const double c = std::sqrt((1 - u) / (1 + (a * a - 1) * u)), s = std::sqrt(1 - c * c);
        hacer(V{s * std::cos(giro), s * std::sin(giro), c});
    }
}

double peso(V v, V h, V l, double a, double f0) {
    return fresnel(punto(v, h), f0) * vistos(l.z, a) * vistos(v.z, a) * punto(v, h) / (h.z * v.z);
}

int main() {
    const V v = unidad({-0.8, 0, 0.8}), n{0, 0, 1};
    const V espejo = n * (2 * punto(n, v)) - v;  // hacia dónde mira el reflejo
    // La base en la que el reflejo es el eje z, para emborronar alrededor.
    const V lado{espejo.z, 0, -espejo.x}, arriba{0, 1, 0};
    std::println("rugosidad   la suma entera   en dos mitades   diferencia");
    for (double r : {0.1, 0.3, 0.5, 0.7, 0.9}) {
        const double a = r * r;
        double entera = 0, tabla = 0, borrosa = 0, pesos = 0;
        int cuantos = 0;
        espejitos(a, [&](V h) {
            ++cuantos;
            // region: entera
            const V l = h * (2 * punto(v, h)) - v;
            if (l.z > 0) {
                entera += llega(l) * peso(v, h, l, a, 0.9);
                tabla += peso(v, h, l, a, 0.9);  // sin mirar la habitación
            }
            // endregion
            // region: borrosa
            // La habitación, borrosa, como si se mirara de frente.
            const V m = h * (2 * h.z) - n;
            if (m.z > 0) {
                const V hacia = lado * m.x + arriba * m.y + espejo * m.z;
                borrosa += llega(hacia) * m.z;
                pesos += m.z;
            }
            // endregion
        });
        // region: partida
        const double suma = entera / cuantos;
        const double partida = (borrosa / pesos) * (tabla / cuantos);
        // endregion
        std::println("{:9.1f}{:17.2f}{:17.2f}{:12.0f} %", r, suma, partida, std::round(100 * (partida / suma - 1)) + 0.0);
    }
}
