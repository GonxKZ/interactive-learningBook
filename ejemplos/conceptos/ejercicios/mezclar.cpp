#include <concepts>
#include <print>

template <typename V>
concept Mezclable = std::copyable<V> && requires(V a, V b, float t) {
    { a + b } -> std::same_as<V>;
    { a * t } -> std::same_as<V>;
};
// Axiomas: mezclar(a, b, 0) es a, y mezclar(a, b, 1) es b.

template <Mezclable V>
V mezclar(V a, V b, float t) { return a * (1 - t) + b * t; }

struct Color {
    double rojo, verde, azul;
    Color operator+(Color o) const {
        return {rojo + o.rojo, verde + o.verde, azul + o.azul};
    }
    Color operator*(float t) const {
        return {rojo * t, verde * t, azul * t};
    }
};
static_assert(Mezclable<Color> && Mezclable<double> && Mezclable<float>);
static_assert(!Mezclable<int>);

int main() {
    std::println("{}", mezclar(10.0, 20.0, 0.25f));
    Color c = mezclar(Color{1, 0, 0}, Color{0, 0, 1}, 0.5f);
    std::println("{} {} {}", c.rojo, c.verde, c.azul);
}
