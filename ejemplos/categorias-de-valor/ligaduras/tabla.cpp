#include <cstdio>
#include <utility>

// region: preguntar
template <class Ref> void recibe(Ref);

template <class Ref>
void fila(const char* nombre) {
    const bool si[] = {
        requires(int n)       { recibe<Ref>(n); },
        requires(const int c) { recibe<Ref>(c); },
        requires(int n)       { recibe<Ref>(std::move(n)); },
        requires(const int c) { recibe<Ref>(std::move(c)); },
        requires              { recibe<Ref>(42); },
    };
    std::printf("%-12s", nombre);
    for (bool b : si) std::fputs(b ? "        sí      " : "        -       ", stdout);
    std::puts("");
}
// endregion

int main() {
    std::puts("                    n               c         std::move(n)    std::move(c)         42");
    // region: filas
    fila<int&>("int&");
    fila<const int&>("const int&");
    fila<int&&>("int&&");
    fila<const int&&>("const int&&");
    // endregion
}
