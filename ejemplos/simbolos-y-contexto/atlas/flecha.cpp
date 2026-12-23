#include <concepts>
#include <cstddef>
#include <print>
#include <string>

struct Punto {
    int x, y;
};

struct Contada {
    Punto* punto;
    int* veces;
    Punto* operator->() {
        ++*veces;
        return punto;
    }
};

struct Prestada {
    Contada contada;
    Contada operator->() { return contada; }
};

auto media(int a, int b) -> double { return (a + b) / 2.0; }

template <typename T>
struct Par {
    T a, b;
    Par(T uno, T otro) : a{uno}, b{otro} {}
};
Par(const char*, const char*) -> Par<std::string>;

template <typename T>
concept ConTamano = requires(T t) {
    { t.size() } -> std::convertible_to<std::size_t>;
};

int main() {
    Punto punto{3, 4};
    Punto* p = &punto;
    std::println("{}", p->x);

    int veces = 0;
    Prestada prestada{{p, &veces}};
    std::println("{} {}", prestada->x, prestada->y);
    std::println("{} veces", veces);

    std::println("{}", media(3, 4));
    Par par{"hola", "adiós"};
    std::println("{} {}", par.a.size(), ConTamano<decltype(par.b)>);
}
