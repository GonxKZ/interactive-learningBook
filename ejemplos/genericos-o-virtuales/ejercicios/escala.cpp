#include <cstddef>
#include <print>
#include <vector>

int pasadas = 0;

template <typename I, typename D>
struct Suma {
    I const& izquierda;
    D const& derecha;
    double operator[](std::size_t i) const {
        return izquierda[i] + derecha[i];
    }
};
template <typename E>
struct Escala {
    E const& expresion;
    double factor;
    double operator[](std::size_t i) const {
        return expresion[i] * factor;
    }
};

struct Vector {
    std::vector<double> v;
    double operator[](std::size_t i) const { return v[i]; }
    template <typename E>
    Vector& operator=(E const& expresion) {
        ++pasadas;
        for (std::size_t i = 0; i < v.size(); ++i) v[i] = expresion[i];
        return *this;
    }
};

template <typename I, typename D>
Suma<I, D> operator+(I const& a, D const& b) { return {a, b}; }
template <typename E>
Escala<E> operator*(E const& e, double n) { return {e, n}; }

int main() {
    Vector a{{1, 2, 3}}, b{{10, 20, 30}}, d{{0, 0, 0}};
    d = (a + b * 2) * 10;
    std::println("{} con {} pasada(s)", d.v, pasadas);
}
