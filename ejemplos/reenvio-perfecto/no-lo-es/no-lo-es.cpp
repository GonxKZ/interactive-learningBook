#include <utility>
#include <vector>

template <typename T>
void constante(T const&&) {}

template <typename T>
void lista(std::vector<T>&&) {}

template <typename T>
struct Caja {
    void poner(T&&) {}
};

template <typename T>
struct Sobre {
    explicit Sobre(T&&) {}
};

int main() {
    int nota = 7;
    std::vector notas{7, 9};
    Caja<int> caja;
    constante(std::move(nota));
    lista(std::move(notas));
    caja.poner(std::move(nota));
    Sobre sobre(std::move(nota));
#ifdef CONSTANTE
    constante(nota);
#endif
#ifdef LISTA
    lista(notas);
#endif
#ifdef CAJA
    caja.poner(nota);
#endif
#ifdef SOBRE
    Sobre otro(nota);
#endif
}
