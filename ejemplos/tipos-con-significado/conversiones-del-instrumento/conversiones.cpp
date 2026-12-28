// Qué duraciones se convierten solas, y qué da cada manera de pasar a una cuenta entera.
#include <chrono>
#include <cstdint>
#include <print>
#include <type_traits>

using namespace std::chrono;
template <class Periodo> using entera = duration<std::int64_t, Periodo>;
template <class Periodo> using decimal = duration<double, Periodo>;
using ms = std::milli;
using s = std::ratio<1>;
using min = std::ratio<60>;
using h = std::ratio<3600>;

template <class De, class A>
void fila(char const* de, char const* a) {
    std::println("{} a {}: {}", de, a, std::is_convertible_v<De, A> ? "sola" : "no compila");
}
#define A_TODAS(de) \
    fila<de, entera<ms>>(#de, "entera<ms>"); fila<de, entera<s>>(#de, "entera<s>"); \
    fila<de, entera<min>>(#de, "entera<min>"); fila<de, entera<h>>(#de, "entera<h>"); \
    fila<de, decimal<ms>>(#de, "decimal<ms>"); fila<de, decimal<s>>(#de, "decimal<s>"); \
    fila<de, decimal<min>>(#de, "decimal<min>"); fila<de, decimal<h>>(#de, "decimal<h>");

template <class De, class A>
void cortar(char const* de, char const* a, long cuenta) {
    entera<De> d{cuenta};
    std::println("{} {} a {}: {} {} {} {}", cuenta, de, a, duration_cast<entera<A>>(d).count(),
                 floor<entera<A>>(d).count(), round<entera<A>>(d).count(), ceil<entera<A>>(d).count());
}

int main() {
    A_TODAS(entera<ms>) A_TODAS(entera<s>) A_TODAS(entera<min>) A_TODAS(entera<h>)
    A_TODAS(decimal<ms>) A_TODAS(decimal<s>) A_TODAS(decimal<min>) A_TODAS(decimal<h>)
    for (long cuenta : {-2500, -1500, -1400, -500, 0, 400, 500, 1500, 1600, 2000, 2500, 3500})
        cortar<ms, s>("ms", "s", cuenta);
    for (long cuenta : {-90, -30, 29, 30, 90, 150}) cortar<s, min>("s", "min", cuenta);
    for (long cuenta : {-3, 2}) cortar<h, min>("h", "min", cuenta);
}
