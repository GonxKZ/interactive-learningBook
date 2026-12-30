#pragma once
#include <algorithm>
#include <vector>

// region: revuelta
// Los deja como llegan. Al sacar, hay que buscar el menor entre todos.
template <class T>
class Revuelta {
public:
    void meter(T x) { t_.push_back(x); }
    T sacar() {
        const auto donde = std::min_element(t_.begin(), t_.end());
        const T menor = *donde;
        *donde = t_.back();
        t_.pop_back();
        return menor;
    }

private:
    std::vector<T> t_;
};
// endregion

// region: ordenada
// Los tiene siempre ordenados, con el menor al final. Al meter, hay que hacer sitio.
template <class T>
class Ordenada {
public:
    void meter(T x) {
        t_.push_back(x);
        std::size_t i = t_.size() - 1;
        for (; i > 0 && t_[i - 1] < x; --i) t_[i] = t_[i - 1];
        t_[i] = x;
    }
    T sacar() {
        const T menor = t_.back();
        t_.pop_back();
        return menor;
    }

private:
    std::vector<T> t_;
};
// endregion
