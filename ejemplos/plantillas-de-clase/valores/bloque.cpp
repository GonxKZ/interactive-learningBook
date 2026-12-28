#include <print>

template <typename T, int N>
struct Bloque {
    T datos[N];
    int cuantos() const { return N; }
};

int main() {
    Bloque<int, 3> tres{{7, 9, 4}};
    Bloque<int, 5> cinco{};
    std::println("{} {}", tres.cuantos(), cinco.cuantos());
    std::println("{} {}", sizeof tres, sizeof cinco);
#ifdef MEZCLAR
    cinco = tres;
#endif
#ifdef EJECUTAR
    int n = tres.datos[0];
    Bloque<int, n> otro{};
#endif
}
