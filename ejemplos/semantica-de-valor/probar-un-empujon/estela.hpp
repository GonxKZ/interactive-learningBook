#pragma once
#include <algorithm>
#include <cstddef>
#include <initializer_list>

// region: clase
// Las alturas por las que ha pasado una partícula.
class Estela {
public:
    Estela(std::initializer_list<double> alturas) : n_{alturas.size()}, y_{new double[n_]} {
        std::ranges::copy(alturas, y_);
    }
    ~Estela() { delete[] y_; }

    std::size_t cuantas() const { return n_; }
    double altura(std::size_t i) const { return y_[i]; }
    void corregir(std::size_t i, double y) { y_[i] = y; }

private:
    std::size_t n_;
    double* y_;
};
// endregion
