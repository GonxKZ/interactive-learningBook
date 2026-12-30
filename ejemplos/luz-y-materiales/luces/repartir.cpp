// Quinientas luces pequeñas, una arboleda delante y una pared al fondo.
#include <algorithm>
#include <array>
#include <cmath>
#include <map>
#include <print>
#include <random>
#include <string>
#include <vector>

constexpr int ANCHO = 1920, ALTO = 1080, LADO = 32, LUCES = 512;
constexpr int COLUMNAS = ANCHO / LADO, FILAS = (ALTO + LADO - 1) / LADO;
constexpr double MEDIO = 0.6, CERCA = 0.5;  // media altura a un metro, y el plano cercano

struct Luz {
    double x, y, z, radio;
};
struct Caja {
    std::array<double, 3> menor, mayor;
};

// region: escena
// A qué distancia está lo que se ve en cada píxel.
double fondo(int c, int f) {
    // Un tronco cada 210 píxeles, y el suelo metro y medio más abajo.
    const bool es_tronco = (c + f / 9) % 210 < 26;
    const double tronco = es_tronco ? 4 + 3 * ((c / 210) % 3) : 60;
    const double abajo = (f - ALTO / 2.0) / (ALTO / 2.0) * MEDIO;
    const double suelo = abajo > 0 ? 1.5 / abajo : 60;
    return std::min({tronco, suelo, 60.0});
}
// endregion

// La caja que envuelve un trozo de la pantalla entre dos distancias.
Caja caja(int i, int j, double desde, double hasta) {
    const auto en = [](double pixel, double cuantos) {
        return (pixel - cuantos / 2) / (ALTO / 2.0) * MEDIO;
    };
    Caja k{{1e9, 1e9, desde}, {-1e9, -1e9, hasta}};
    for (double z : {desde, hasta})
        for (int lado : {0, 1}) {
            const double x = en((i + lado) * LADO, ANCHO) * z, y = en((j + lado) * LADO, ALTO) * z;
            k.menor[0] = std::min(k.menor[0], x), k.mayor[0] = std::max(k.mayor[0], x);
            k.menor[1] = std::min(k.menor[1], y), k.mayor[1] = std::max(k.mayor[1], y);
        }
    return k;
}

// region: toca
// ¿Llega la luz hasta la caja? Se mira el punto de la caja más cercano.
bool toca(const Luz& l, const Caja& k) {
    const std::array<double, 3> centro{l.x, l.y, l.z};
    double lejos = 0;
    for (std::size_t e = 0; e < 3; ++e) {
        const double c = centro[e];
        const double d = c - std::clamp(c, k.menor[e], k.mayor[e]);
        lejos += d * d;
    }
    return lejos < l.radio * l.radio;
}
// endregion

// region: rodaja
// En qué rodaja cae una distancia. Cada una es un poco más larga que la
// anterior, para que las cajas salgan casi cúbicas.
int rodaja(double z) {
    const double crece = 1 + 2 * MEDIO / (ALTO / double(LADO));
    return int(std::log(z / CERCA) / std::log(crece));
}
double empieza(int k) {
    const double crece = 1 + 2 * MEDIO / (ALTO / double(LADO));
    return CERCA * std::pow(crece, k);
}
// endregion

int main() {
    std::mt19937 azar(2012);
    const auto al_azar = [&azar](double a, double b) { return a + (b - a) * (azar() / 4294967296.0); };
    std::vector<Luz> luces(LUCES);
    for (Luz& l : luces) {
        l.z = al_azar(2, 60);
        l.x = al_azar(-1, 1) * l.z * MEDIO * ANCHO / ALTO;
        l.y = al_azar(-1, 1.5);
        l.radio = al_azar(1.5, 4);
    }
    const auto cuantas = [&luces](const Caja& k) {
        return std::ranges::count_if(luces, [&k](const Luz& l) { return toca(l, k); });
    };
    struct Cuenta {
        double suma = 0;
        long peor = 0;
        void mas(long n) { suma += double(n), peor = std::max(peor, n); }
    } mosaicos, clusteres, justas;
    std::vector<long> de_mosaico(COLUMNAS * FILAS), de_cluster(COLUMNAS * FILAS);
    long cajas = 0;
    for (int j = 0; j < FILAS; ++j)
        for (int i = 0; i < COLUMNAS; ++i) {
            double cerca = 1e9, lejos = 0;
            std::map<int, long> rodajas;  // solo las que tienen algún píxel
            for (int f = j * LADO; f < std::min(ALTO, (j + 1) * LADO); ++f)
                for (int c = i * LADO; c < (i + 1) * LADO; ++c) {
                    const double z = fondo(c, f);
                    cerca = std::min(cerca, z), lejos = std::max(lejos, z);
                    rodajas[rodaja(z)] = 0;
                }
            const long m = cuantas(caja(i, j, cerca, lejos));
            for (auto& [k, n] : rodajas) n = cuantas(caja(i, j, empieza(k), empieza(k + 1)));
            cajas += long(rodajas.size());
            long peor = 0;
            for (int f = j * LADO; f < std::min(ALTO, (j + 1) * LADO); ++f)
                for (int c = i * LADO; c < (i + 1) * LADO; ++c) {
                    const double z = fondo(c, f);
                    const long n = rodajas[rodaja(z)];
                    peor = std::max(peor, n);
                    mosaicos.mas(m), clusteres.mas(n);
                    if ((f % 8) != 0 || (c % 8) != 0) continue;
                    const double x = (c + 0.5 - ANCHO / 2.0) / (ALTO / 2.0) * MEDIO * z;
                    const double y = (f + 0.5 - ALTO / 2.0) / (ALTO / 2.0) * MEDIO * z;
                    justas.mas(cuantas({{x, y, z}, {x, y, z}}));
                }
            de_mosaico[std::size_t(j * COLUMNAS + i)] = m;
            de_cluster[std::size_t(j * COLUMNAS + i)] = peor;
        }
    std::println("{:<34}{}", "por mosaicos", "por clústeres");
    for (int j = 0; j < FILAS; j += 3) {
        std::string linea;
        for (const auto& de : {de_mosaico, de_cluster}) {
            for (int i = 0; i < COLUMNAS; i += 2) {
                const long n = de[std::size_t(j * COLUMNAS + i)];
                linea += n < 4 ? '.' : n < 16 ? '+' : n < 32 ? 'o' : '#';
            }
            linea += "    ";
        }
        std::println("{}", linea.substr(0, linea.size() - 4));
    }
    std::println(". menos de 4 luces   + de 4 a 15   o de 16 a 31   # 32 o más");
    const double todos = double(ANCHO) * ALTO;
    std::println("\nluces que se calculan en cada píxel    media    la que más");
    std::println("{:<34}{:>10}{:>14}", "todas", LUCES, LUCES);
    std::println("{:<34}{:>10.1f}{:>14}", std::format("{} mosaicos", COLUMNAS * FILAS), mosaicos.suma / todos, mosaicos.peor);
    std::println("{:<34}{:>10.1f}{:>14}", std::format("{} clústeres", cajas), clusteres.suma / todos, clusteres.peor);
    std::println("{:<34}{:>10.1f}{:>14}", "las que llegan de verdad", justas.suma / (todos / 64), justas.peor);
}
