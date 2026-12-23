#pragma once
#include <cstddef>
#include <utility>
#include <vector>

namespace temporales {
// region: temporales
class Vec {
public:
    explicit Vec(std::size_t n) : datos(n) {}
    std::size_t largo() const { return datos.size(); }
    double operator[](std::size_t i) const { return datos[i]; }
    double& operator[](std::size_t i) { return datos[i]; }

private:
    std::vector<double> datos;
};

inline Vec operator+(const Vec& a, const Vec& b) {
    Vec r(a.largo());
    for (std::size_t i = 0; i < r.largo(); ++i) r[i] = a[i] + b[i];
    return r;
}
// endregion
inline Vec operator-(const Vec& a, const Vec& b) {
    Vec r(a.largo());
    for (std::size_t i = 0; i < r.largo(); ++i) r[i] = a[i] - b[i];
    return r;
}
inline Vec operator/(const Vec& a, const Vec& b) {
    Vec r(a.largo());
    for (std::size_t i = 0; i < r.largo(); ++i) r[i] = a[i] / b[i];
    return r;
}
}  // namespace temporales

namespace plantillas {
// region: nodo
template <class E>
struct Expresion {  // lo que comparten un vector y una cuenta sin hacer
    const E& yo() const { return static_cast<const E&>(*this); }
};

template <class Op, class A, class B>
struct Cuenta : Expresion<Cuenta<Op, A, B>> {
    const A& a;
    const B& b;
    Cuenta(const A& a, const B& b) : a{a}, b{b} {}
    std::size_t largo() const { return a.largo(); }
    double operator[](std::size_t i) const { return Op::haz(a[i], b[i]); }
};
// endregion

// region: operadores
struct Suma { static auto haz(double x, double y) { return x + y; } };
struct Resta { static auto haz(double x, double y) { return x - y; } };
struct Division { static auto haz(double x, double y) { return x / y; } };

template <class A, class B>
Cuenta<Suma, A, B> operator+(const Expresion<A>& a,
                             const Expresion<B>& b) {
    return {a.yo(), b.yo()};
}
// endregion
template <class A, class B>
Cuenta<Resta, A, B> operator-(const Expresion<A>& a, const Expresion<B>& b) {
    return {a.yo(), b.yo()};
}
template <class A, class B>
Cuenta<Division, A, B> operator/(const Expresion<A>& a, const Expresion<B>& b) {
    return {a.yo(), b.yo()};
}

// region: vec
class Vec : public Expresion<Vec> {
public:
    explicit Vec(std::size_t n) : datos(n) {}
    std::size_t largo() const { return datos.size(); }
    double operator[](std::size_t i) const { return datos[i]; }
    double& operator[](std::size_t i) { return datos[i]; }

    template <class E>
    Vec& operator=(const Expresion<E>& e) {
        for (std::size_t i = 0; i < largo(); ++i) datos[i] = e.yo()[i];
        return *this;
    }

private:
    std::vector<double> datos;
};
// endregion
}  // namespace plantillas

namespace a_mano {
using temporales::Vec;  // el bucle lo escribe quien la usa
}
