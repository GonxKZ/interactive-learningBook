#include <algorithm>
#include <cstddef>
#include <iterator>
#include <print>

struct Nodo {
    int valor;
    Nodo* siguiente;
};

struct Paso {
    using value_type = int;
    using difference_type = std::ptrdiff_t;

    Nodo* nodo = nullptr;

    int& operator*() const { return nodo->valor; }
    Paso& operator++() {
        nodo = nodo->siguiente;
        return *this;
    }
    Paso operator++(int) {
        Paso antes = *this;
        ++*this;
        return antes;
    }
    bool operator==(Paso const&) const = default;
};
static_assert(std::forward_iterator<Paso>);

int main() {
    Nodo c{1, nullptr}, b{9, &c}, a{3, &b};
    Paso desde{&a}, fin;
    std::println("{}", *std::find(desde, fin, 9));
    std::println("{}", *std::max_element(desde, fin));
    std::replace(desde, fin, 9, 4);
    for (Paso p = desde; p != fin; ++p) std::print("{} ", *p);
    std::println("");
#ifdef ORDENAR
    std::sort(desde, fin);
#endif
}
