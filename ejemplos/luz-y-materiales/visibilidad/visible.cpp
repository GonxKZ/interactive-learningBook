// Una malla dibujada de dos maneras: guardando la normal de cada muestra,
// y guardando solo qué triángulo se ve.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <numbers>
#include <print>
#include <set>
#include <vector>

constexpr int LADO = 512;

struct Vertice {
    double x, y, w;                // ya en la pantalla
    std::array<double, 3> normal;  // 32 bytes en un juego, con lo demás
};
struct Copia {  // la misma malla, colocada en varios sitios
    double x, y, lejos, giro;
};

// region: guardar
// 12 bits para la copia y 20 para el triángulo.
std::uint32_t junta(std::uint32_t copia, std::uint32_t triangulo) {
    return copia << 20 | triangulo;
}
// endregion

double arista(const Vertice& a, const Vertice& b, double x, double y) {
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
}

// region: pesos
// Los tres pesos de un punto, con la perspectiva. Los mismos en las dos.
std::array<double, 3> pesos(const std::array<Vertice, 3>& t, double x,
                            double y) {
    const auto& [a, b, c] = t;
    const double ea = arista(b, c, x, y) / a.w;
    const double eb = arista(c, a, x, y) / b.w;
    const double ec = arista(a, b, x, y) / c.w;
    const double suma = ea + eb + ec;
    return {ea / suma, eb / suma, ec / suma};
}
// endregion

std::array<double, 3> mezcla(const std::array<Vertice, 3>& t, const std::array<double, 3>& p) {
    std::array<double, 3> n{};
    for (std::size_t e = 0; e < 3; ++e)
        for (std::size_t v = 0; v < 3; ++v) n[e] += p[v] * t[v].normal[e];
    return n;
}

int main() {
    constexpr int VUELTA = 128, TUBO = 64;
    std::vector<std::array<int, 3>> triangulos;
    for (int i = 0; i < VUELTA; ++i)
        for (int j = 0; j < TUBO; ++j) {
            const auto de = [](int u, int v) { return (u % VUELTA) * TUBO + v % TUBO; };
            triangulos.push_back({de(i, j), de(i + 1, j), de(i + 1, j + 1)});
            triangulos.push_back({de(i, j), de(i + 1, j + 1), de(i, j + 1)});
        }
    std::vector<Copia> copias;
    for (int i = 0; i < 40; ++i)
        copias.push_back({-1.5 + 0.42 * (i % 8), -1.3 + 0.62 * (i / 8), 5.0 + (i * 7) % 5, i * 0.7});
    const auto coloca = [&copias](std::size_t copia, int n) {  // el sombreador de vértices
        const double u = 2 * std::numbers::pi * (n / TUBO) / VUELTA, v = 2 * std::numbers::pi * (n % TUBO) / TUBO;
        const Copia& k = copias[copia];
        const double r = 0.6 + 0.25 * std::cos(v), s = std::sin(k.giro), c = std::cos(k.giro);
        const std::array<double, 3> p{r * std::cos(u), r * std::sin(u), 0.25 * std::sin(v)};
        const std::array<double, 3> m{std::cos(v) * std::cos(u), std::cos(v) * std::sin(u), std::sin(v)};
        const double w = k.lejos - (p[1] * s + p[2] * c), e = LADO * 1.2;
        return Vertice{LADO / 2.0 + e * (k.x + p[0]) / w, LADO / 2.0 + e * (k.y + p[1] * c - p[2] * s) / w, w,
                       {m[0], m[1] * c - m[2] * s, m[1] * s + m[2] * c}};
    };
    const auto trae = [&](std::uint32_t id) {
        const auto& t = triangulos[id & 0xFFFFF];
        return std::array{coloca(id >> 20, t[0]), coloca(id >> 20, t[1]), coloca(id >> 20, t[2])};
    };

    constexpr std::uint32_t NADA = 0xFFFFFFFF;
    std::vector<double> fondo(LADO * LADO, 1e9);
    std::vector<std::uint32_t> visible(LADO * LADO, NADA);
    std::vector<std::array<double, 3>> gordo(LADO * LADO);  // lo que iría en el G-búfer
    long escritas = 0;
    for (std::uint32_t copia = 0; copia < copias.size(); ++copia)
        for (std::uint32_t n = 0; n < triangulos.size(); ++n) {
            const std::uint32_t id = junta(copia, n);
            const auto t = trae(id);
            if (arista(t[0], t[1], t[2].x, t[2].y) <= 0) continue;
            const auto [izq, der] = std::minmax({t[0].x, t[1].x, t[2].x});
            const auto [aba, arr] = std::minmax({t[0].y, t[1].y, t[2].y});
            for (int f = std::max(0, int(aba)); f <= std::min(LADO - 1, int(arr)); ++f)
                for (int c = std::max(0, int(izq)); c <= std::min(LADO - 1, int(der)); ++c) {
                    const double x = c + 0.5, y = f + 0.5;
                    if (arista(t[0], t[1], x, y) <= 0 || arista(t[1], t[2], x, y) <= 0 || arista(t[2], t[0], x, y) <= 0)
                        continue;
                    const auto p = pesos(t, x, y);
                    const double w = p[0] * t[0].w + p[1] * t[1].w + p[2] * t[2].w;
                    const std::size_t donde = std::size_t(f * LADO + c);
                    if (w >= fondo[donde]) continue;
                    fondo[donde] = w, visible[donde] = id, gordo[donde] = mezcla(t, p);
                    ++escritas;
                }
        }

    double lejos = 0;
    long cubiertos = 0;
    std::set<std::uint32_t> vistos;
    for (std::size_t i = 0; i < visible.size(); ++i) {
        if (visible[i] == NADA) continue;
        ++cubiertos, vistos.insert(visible[i]);
        // region: rehacer
        const auto t = trae(visible[i]);  // los tres vértices, otra vez
        const auto p = pesos(t, i % LADO + 0.5, i / LADO + 0.5);
        const auto normal = mezcla(t, p);
        // endregion
        for (std::size_t e = 0; e < 3; ++e) lejos = std::max(lejos, std::abs(normal[e] - gordo[i][e]));
    }
    std::println("{} píxeles cubiertos, escritos {} veces", cubiertos, escritas);
    std::println("normales calculadas al guardar     {:>7}", escritas);
    std::println("normales calculadas después        {:>7}", cubiertos);
    std::println("la mayor diferencia entre las dos  {:>7.1f}", lejos);
    std::println("\n{} triángulos, y se ven {}", copias.size() * triangulos.size(), vistos.size());
    std::println("con 24 bytes por muestra  {:>5.1f} MB", 24.0 * LADO * LADO / 1e6);
    std::println("con 4 bytes por muestra   {:>5.1f} MB", 4.0 * LADO * LADO / 1e6);
}
