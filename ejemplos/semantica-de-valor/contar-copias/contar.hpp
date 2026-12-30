#pragma once

inline int copias = 0;

struct Particula {
    double altura = 0;

    Particula() = default;
    explicit Particula(double y) : altura{y} {}
    Particula(const Particula& otra) : altura{otra.altura} { ++copias; }
    Particula& operator=(const Particula& otra) {
        altura = otra.altura;
        ++copias;
        return *this;
    }
};
