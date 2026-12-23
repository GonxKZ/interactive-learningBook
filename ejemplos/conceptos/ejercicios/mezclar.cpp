#include <concepts>
#include <print>

template <typename V>
concept Mezclable = std::copyable<V> && requires(V a, V b, double t) {
    { a + b } -> std::same_as<V>;
    { a - b } -> std::same_as<V>;
    { a * t } -> std::same_as<V>;
};
// Axiomas: mezclar(a, b, 0) es a, y mezclar(a, b, 1) es b.

template <Mezclable V>
V mezclar(V a, V b, double t) { return a + (b - a) * t; }

struct Color {
    double rojo, verde, azul;
    Color operator+(Color o) const {
        return {rojo + o.rojo, verde + o.verde, azul + o.azul};
    }
    Color operator-(Color o) const {
        return {rojo - o.rojo, verde - o.verde, azul - o.azul};
    }
    Color operator*(double t) const {
        return {rojo * t, verde * t, azul * t};
    }
};
static_assert(Mezclable<Color> && Mezclable<double>);
static_assert(!Mezclable<int>);

int main() {
    std::println("{}", mezclar(10.0, 20.0, 0.25));
    Color c = mezclar(Color{1, 0, 0}, Color{0, 0, 1}, 0.5);
    std::println("{} {} {}", c.rojo, c.verde, c.azul);
}
