#include <print>
#include <utility>
#include <vector>

namespace cine {
struct Rollo {
    int metros;
    int* pesado = nullptr;
};
int cambios = 0;
void swap(Rollo& a, Rollo& b) {
    ++cambios;
    std::swap(a.metros, b.metros);
    std::swap(a.pesado, b.pesado);
}
}

template <typename Lista>
void dar_la_vuelta(Lista& lista) {
    using std::swap;
    for (std::size_t i = 0, j = lista.size(); i + 1 < j; ++i) {
        --j;
        swap(lista[i], lista[j]);
    }
}

int main() {
    std::vector<cine::Rollo> rollos{{300}, {120}, {90}};
    std::vector notas{7, 9, 4};
    dar_la_vuelta(rollos);
    dar_la_vuelta(notas);
    std::println("{} {} {}", rollos[0].metros, cine::cambios, notas);
}
