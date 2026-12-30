#include <print>

struct Todos {
    static inline int hechos = 0;
    Todos() { ++hechos; }
};
template <typename D>
struct Contado {
    static inline int hechos = 0;
    Contado() { ++hechos; }
};

struct Perro : Todos, Contado<Perro> {};
struct Gato : Todos, Contado<Gato> {};

int main() {
    Perro a, b, c;
    Gato d;
    std::println("{} {}", Contado<Perro>::hechos, Contado<Gato>::hechos);
    std::println("{} {}", static_cast<Todos&>(a).hechos,
                 static_cast<Todos&>(d).hechos);
}
