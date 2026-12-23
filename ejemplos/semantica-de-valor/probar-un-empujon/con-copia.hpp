#pragma once
#include <algorithm>
#include <cstddef>
#include <initializer_list>
#include <utility>

class Estela {
public:
    Estela(std::initializer_list<double> alturas) : n_{alturas.size()}, y_{new double[n_]} {
        std::ranges::copy(alturas, y_);
    }
    ~Estela() { delete[] y_; }

    // region: copias
    Estela(const Estela& otra) : n_{otra.n_}, y_{new double[n_]} {
        std::copy_n(otra.y_, n_, y_);
    }

    Estela& operator=(Estela otra) {
        std::swap(n_, otra.n_);
        std::swap(y_, otra.y_);
        return *this;
    }
    // endregion

    std::size_t cuantas() const { return n_; }
    double altura(std::size_t i) const { return y_[i]; }
    void corregir(std::size_t i, double y) { y_[i] = y; }

private:
    std::size_t n_;
    double* y_;
};
