// Un suelo de 10 por 10 metros, una tapia y el sol de lado.
#include <algorithm>
#include <cmath>
#include <numbers>
#include <print>
#include <string>
#include <vector>

// El sol baja hacia la derecha: por cada metro que baja avanza AVANCE.
constexpr double AVANCE = 1.2;
const double LARGO = std::sqrt(1 + AVANCE * AVANCE);

struct Punto {
    double x, y, alto;
};

// La tapia, de 2,5 metros de alto y medio de grueso, vista desde arriba.
constexpr double X0 = 3, X1 = 3.5, Y0 = 3, Y1 = 7, ALTA = 2.5;
bool debajo(double x, double y) { return x > X0 && x < X1 && y > Y0 && y < Y1; }

// Las dos coordenadas de un punto en el mapa del sol, y su distancia.
struct Desde {
    double u, v, lejos;
};
Desde sol(Punto p) {
    return {(p.x + p.alto * AVANCE) / LARGO, p.y, (p.x * AVANCE - p.alto) / LARGO + 20};
}

// Lo primero que encuentra el rayo del sol que cae en (u, v).
double primero(double u, double v) {
    const double x = u * LARGO;  // donde tocaría el suelo
    const double entra = std::min(ALTA, (x - X0) / AVANCE);
    const double sale = std::max(0.0, (x - X1) / AVANCE);
    const bool la_tapia = v > Y0 && v < Y1 && entra > sale;
    const double alto = la_tapia ? entra : 0;
    return sol({x - alto * AVANCE, v, alto}).lejos;
}

struct Mapa {
    int lado;
    std::vector<double> lejos;
    explicit Mapa(int n) : lado(n), lejos(std::size_t(n) * n) {
        for (int j = 0; j < n; ++j)
            for (int i = 0; i < n; ++i)
                lejos[std::size_t(j * n + i)] = primero((i + 0.5) / n * 10, (j + 0.5) / n * 10);
    }
    double lee(double u, double v) const {
        const auto casilla = [this](double t) { return std::clamp(int(t / 10 * lado), 0, lado - 1); };
        return lejos[std::size_t(casilla(v) * lado + casilla(u))];
    }
};

// region: tapado
// ¿Hay algo entre el sol y este punto?
bool tapado(const Mapa& mapa, Punto p, double sesgo) {
    const Desde d = sol(p);
    return d.lejos - sesgo > mapa.lee(d.u, d.v);
}
// endregion

bool de_verdad(double x, double y) {
    const Desde d = sol({x, y, 0});
    return primero(d.u, d.v) < d.lejos - 1e-9;
}

int main(int cuantos, char**) {
    constexpr int ANCHO = 22, ALTO = 10;
    if (cuantos == 1) {
        const Mapa mapa(24);
        std::println("{:<25}{:<25}{}", "sin ajustar", "restando 25 cm", "restando 2,5 m");
        for (int f = 0; f < ALTO; ++f) {
            std::string linea;
            for (double sesgo : {0.0, 0.25, 2.5}) {
                for (int c = 0; c < ANCHO; ++c) {
                    const double x = (c + 0.5) * 10 / ANCHO, y = (f + 0.5) * 10 / ALTO;
                    linea += debajo(x, y) ? 'T' : tapado(mapa, {x, y, 0}, sesgo) ? '#' : '.';
                }
                linea += "   ";
            }
            std::println("{}", linea.substr(0, linea.size() - 3));
        }
        return 0;
    }
    std::println("casillas del mapa   ancho de una   suelo mal, de cada mil");
    for (int lado : {16, 64, 256}) {
        const Mapa mapa(lado);
        int mal = 0;
        constexpr int N = 500;
        for (int j = 0; j < N; ++j)
            for (int i = 0; i < N; ++i) {
                const double x = (i + 0.5) / N * 10, y = (j + 0.5) / N * 10;
                mal += !debajo(x, y) && tapado(mapa, {x, y, 0}, 8.0 / lado) != de_verdad(x, y);
            }
        std::println("{:>7} × {:<9}{:>10.1f} cm{:>22.1f}", lado, lado, 1000.0 / lado, 1000.0 * mal / (N * N));
    }
}
