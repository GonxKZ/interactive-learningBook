#include <format>
#include <print>
#include <random>
#include <string>

#include "gjk.hpp"

int main() {
    const Poligono triangulo{{0, 0}, {3, 0}, {1, 3}};
    const Poligono rombo{{4, 1}, {5, 2}, {4, 3}, {3, 2}};
    std::println("las esquinas del rombo menos las del triángulo");
    for (const Vec2 q : rombo) {
        for (const Vec2 t : triangulo) std::print("  ({}, {})", q.x - t.x, q.y - t.y);
        std::println("");
    }
    const Cercanos c =
        gjk(triangulo, rombo, [](int vuelta, const auto& antes, const auto& s, Vec2 p) {
            const auto lista = [](const auto& vertices) {
                std::string t;
                for (const Vertice& v : vertices)
                    t += std::format("({}, {}) ", v.r.x, v.r.y);
                return t;
            };
            std::println("vuelta {}: {}", vuelta, lista(antes));
            std::println("    sirven {}y el más próximo, ({:.2f}, {:.2f}), está a {:.3f}",
                         lista(s), p.x, p.y, largo(p));
        });
    std::println("distancia {:.3f}, entre ({:.2f}, {:.2f}) y ({:.2f}, {:.2f})",
                 c.distancia, c.a.x, c.a.y, c.b.x, c.b.y);

    // Dos ruedas de n lados cada una, en sitios al azar.
    std::mt19937 azar{7};
    const auto entre = [&](double a, double b) {
        return a + (b - a) * (azar() / 4294967296.0);
    };
    const auto rueda = [](Vec2 c, int n, double g) {
        Poligono p;
        for (int i = 0; i < n; ++i) {
            const double t = g + 6.283185307179586 * i / n;
            p.push_back({c.x + std::cos(t), c.y + std::sin(t)});
        }
        return p;
    };
    std::println("{:>7} {:>16} {:>14} {:>14}", "lados", "esquinas restadas",
                 "vueltas", "la que más");
    for (const int n : {4, 8, 16, 64, 256}) {
        long total = 0;
        int peor = 0;
        for (int k = 0; k < 10'000; ++k) {
            const double g = entre(0, 6.283185307179586), r = entre(2.05, 4);
            const Cercanos c =
                gjk(rueda({0, 0}, n, entre(0, 6)),
                    rueda({r * std::cos(g), r * std::sin(g)}, n, entre(0, 6)));
            total += c.vueltas;
            peor = std::max(peor, c.vueltas);
        }
        std::println("{:>7} {:>16} {:>14.1f} {:>14}", n, n * n,
                     static_cast<double>(total) / 10'000, peor);
    }
}
