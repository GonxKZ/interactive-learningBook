#pragma once
#include <stdexcept>

class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {
        if (den_ == 0) throw std::invalid_argument{"denominador 0"};
    }

    int de(int total) const { return total * num_ / den_; }

    void repartir(int entre) {
        if (entre == 0) throw std::invalid_argument{"repartir entre 0"};
        den_ = den_ * entre;
    }

private:
    int num_;
    int den_;  // nunca vale 0
};
