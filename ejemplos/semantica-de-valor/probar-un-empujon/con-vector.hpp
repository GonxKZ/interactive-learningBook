#pragma once
#include <cstddef>
#include <initializer_list>
#include <vector>

// region: clase
class Estela {
public:
    Estela(std::initializer_list<double> alturas) : y_{alturas} {}

    std::size_t cuantas() const { return y_.size(); }
    double altura(std::size_t i) const { return y_[i]; }
    void corregir(std::size_t i, double y) { y_[i] = y; }

private:
    std::vector<double> y_;
};
// endregion
