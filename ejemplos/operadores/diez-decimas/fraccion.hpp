#pragma once
#include <compare>
#include <iostream>
#include <numeric>

// region: clase
class Fraccion {
public:
    // Quien la crea no pone un 0 debajo. Aquí no se comprueba.
    Fraccion(long long num = 0, long long den = 1) : num_(num), den_(den) { reducir(); }

    // region: compuesta
    Fraccion& operator+=(const Fraccion& otra) {
        num_ = num_ * otra.den_ + otra.num_ * den_;
        den_ *= otra.den_;
        reducir();
        return *this;
    }
    // endregion

    // region: suma
    friend Fraccion operator+(Fraccion a, const Fraccion& b) {
        a += b;
        return a;
    }
    // endregion

    // region: incremento
    Fraccion& operator++() {
        num_ += den_;
        return *this;
    }
    Fraccion operator++(int) {
        Fraccion antes = *this;
        ++*this;
        return antes;
    }
    // endregion

    // region: comparar
    friend bool operator==(const Fraccion&, const Fraccion&) = default;
    friend std::strong_ordering operator<=>(const Fraccion& a, const Fraccion& b) {
        return a.num_ * b.den_ <=> b.num_ * a.den_;
    }
    // endregion

    // region: escribir
    friend std::ostream& operator<<(std::ostream& salida, const Fraccion& f) {
        return salida << f.num_ << '/' << f.den_;
    }
    // endregion

private:
    long long num_;
    long long den_;

    // Deja 2/4 en 1/2, y el signo arriba.
    void reducir() {
        const long long divisor = den_ < 0 ? -std::gcd(num_, den_) : std::gcd(num_, den_);
        num_ /= divisor;
        den_ /= divisor;
    }
};
// endregion
