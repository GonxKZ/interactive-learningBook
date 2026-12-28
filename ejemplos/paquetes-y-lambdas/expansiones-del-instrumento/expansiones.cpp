// Cada operación devuelve el texto de lo que ha hecho, así que lo que sale es lo que ha quedado al expandir.
#include <print>
#include <string>
#include <type_traits>

struct Txt { std::string dice; };
#define JUNTAR(op) \
    Txt operator op(Txt const& x, Txt const& y) { return {"(" + x.dice + " " #op " " + y.dice + ")"}; }
JUNTAR(+)
JUNTAR(-)
JUNTAR(*)
#define FUNCION(nombre)                                   \
    template <class... Ts>                                \
    Txt nombre(Ts const&... xs) {                         \
        std::string dentro;                               \
        ((dentro += (dentro.empty() ? "" : ", ") + xs.dice), ...); \
        return {#nombre "(" + dentro + ")"};              \
    }
FUNCION(f)
FUNCION(g)
FUNCION(h)

Txt const x{"x"};

// Un plegado del paquete vacío no compila con estos operadores, y entonces se dice.
#define VALE(...) [&](auto const&... n) { \
    if constexpr (requires { __VA_ARGS__; }) std::println("  {}: {}", #__VA_ARGS__, (__VA_ARGS__).dice); \
    else std::println("  {}: no compila", #__VA_ARGS__); }

template <class... Ts>
void con(char const* cuales, Ts const&... todos) {
    std::println("[{}]", cuales);
    auto probar = [&](auto linea) { linea(todos...); };
    probar(VALE(f(n...)));
    probar(VALE(f(g(n)...)));
    probar(VALE(f(g(n...))));
    probar(VALE(f(n + g(n...)...)));
    probar(VALE(f(g(n, x)..., x)));
    probar(VALE(f(g(h(n)...))));
    probar(VALE((... - n)));
    probar(VALE((n - ...)));
    probar(VALE((x - ... - n)));
    probar(VALE((n - ... - x)));
    probar(VALE((... + (n * x))));
    probar(VALE(f((... + n), n...)));
    probar(VALE(f(n * (... * n)...)));
}

int main() {
    Txt a{"a"}, b{"b"}, c{"c"}, d{"d"};
    con("");
    con("a", a);
    con("a b", a, b);
    con("a b c", a, b, c);
    con("a b c d", a, b, c, d);
}
