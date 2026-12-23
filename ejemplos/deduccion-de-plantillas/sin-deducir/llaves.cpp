#include <algorithm>
#include <initializer_list>
#include <print>
#include <vector>

template <typename T>
void una_cosa(T) {}

template <typename T>
int cuantas(std::initializer_list<T> lista) { return static_cast<int>(lista.size()); }

int main() {
    auto lista = {7, 9, 4};
    std::println("{} {} {}", cuantas(lista), cuantas({7, 9, 4}), std::max({7, 9, 4}));
#ifdef SUELTAS
    una_cosa({7, 9, 4});
#endif
}
