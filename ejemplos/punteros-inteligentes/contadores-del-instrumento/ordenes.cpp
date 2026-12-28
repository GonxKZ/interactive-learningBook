// Dos nodos, cada uno con un puntero al otro, y dos variables. Se sueltan los cuatro punteros en todos los órdenes en que
// se puede, y se escribe quién muere y de quién es la memoria que se devuelve.
#include <cstdio>
#include <cstdlib>
#include <memory>
#include <new>
#include <string>

// Dónde está cada nodo, para poner nombre a lo que se devuelve.
struct Sitio {
    char nombre;
    char const* donde;
};
Sitio sitios[] = {{'a', nullptr}, {'b', nullptr}};

void* operator new(std::size_t n) {
    if (void* p = std::malloc(n)) return p;
    throw std::bad_alloc{};
}
void operator delete(void* p) noexcept { std::free(p); }
void operator delete(void* p, std::size_t n) noexcept {
    auto const* desde = static_cast<char const*>(p);
    for (auto& [nombre, donde] : sitios) {
        if (donde == nullptr || donde < desde || donde >= desde + n) continue;
        std::printf(", devuelve %c", nombre);
        donde = nullptr;
    }
    std::free(p);
}

// `a` es dueño de `b`. Lo que es `b` de `a` lo dice `Vuelta`.
template <template <class> class Vuelta>
struct Nodos {
    struct B;
    struct A {
        char nombre = 'a';
        std::shared_ptr<B> otro;
        ~A() { std::printf(", muere a"); }
    };
    struct B {
        char nombre = 'b';
        Vuelta<A> otro;
        ~B() { std::printf(", muere b"); }
    };
};

template <template <class> class Vuelta>
void soltar(char const* como, std::string const& orden) {
    using N = Nodos<Vuelta>;
    auto a = std::make_shared<typename N::A>();
    auto b = std::make_shared<typename N::B>();
    a->otro = b;
    b->otro = a;
    sitios[0].donde = &a->nombre;
    sitios[1].donde = &b->nombre;
    std::printf("%s", como);
    for (char uno : orden) {
        switch (uno) {
            case 'a': std::printf(" | a"), a.reset(); break;
            case 'b': std::printf(" | b"), b.reset(); break;
            case 'A': std::printf(" | a->otro"), a->otro.reset(); break;
            case 'B': std::printf(" | b->otro"), b->otro.reset(); break;
        }
    }
    std::puts("");
}

// A un miembro solo se llega mientras su variable lleve el nodo.
void en_todos_los_ordenes(std::string const& hechos) {
    auto falta = [&](char uno) { return hechos.find(uno) == std::string::npos; };
    if (!falta('a') && !falta('b')) {
        soltar<std::weak_ptr>("observador", hechos);
        soltar<std::shared_ptr>("dueno", hechos);
        return;
    }
    if (falta('a')) en_todos_los_ordenes(hechos + 'a');
    if (falta('b')) en_todos_los_ordenes(hechos + 'b');
    if (falta('a') && falta('A')) en_todos_los_ordenes(hechos + 'A');
    if (falta('b') && falta('B')) en_todos_los_ordenes(hechos + 'B');
}

int main() { en_todos_los_ordenes(""); }
