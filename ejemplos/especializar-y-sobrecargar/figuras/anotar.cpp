#include <concepts>
#include <print>

struct Figura { int lados; };
struct Triangulo : Figura {
    Triangulo() : Figura{3} {}
};

template <typename T>
#ifdef ARREGLO
    requires(!std::derived_from<T, Figura>)
#endif
void anotar(T const&) {
    std::println("otra cosa");
}

void anotar(Figura const& f) {
    std::println("una figura de {} lados", f.lados);
}

int main() {
    anotar(Figura{4});
    anotar(Triangulo{});
}
