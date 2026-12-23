#pragma once
#include <cstddef>
#include <utility>
#include <vector>

// region: vecinos
constexpr std::size_t padre(std::size_t i) { return (i - 1) / 2; }
constexpr std::size_t izquierdo(std::size_t i) { return 2 * i + 1; }
constexpr std::size_t derecho(std::size_t i) { return 2 * i + 2; }
// endregion

// Una cola de la que siempre sale el menor.
template <class T>
class Monticulo {
public:
    // region: meter
    void meter(T x) {
        t_.push_back(std::move(x));
        subir(t_.size() - 1);
    }
    // endregion

    const T& menor() const { return t_.front(); }

    // region: sacar
    T sacar() {
        T menor = std::move(t_.front());
        T ultimo = std::move(t_.back());
        t_.pop_back();
        if (!t_.empty()) {
            t_.front() = std::move(ultimo);
            bajar(0);
        }
        return menor;
    }
    // endregion

    // region: cumple
    bool cumple() const {
        for (std::size_t i = 1; i < t_.size(); ++i)
            if (t_[i] < t_[padre(i)]) return false;
        return true;
    }
    // endregion

    std::size_t cuantos() const { return t_.size(); }
    const std::vector<T>& casillas() const { return t_; }

private:
    std::vector<T> t_;

    // region: subir
    void subir(std::size_t i) {
        while (i > 0 && t_[i] < t_[padre(i)]) {
            std::swap(t_[i], t_[padre(i)]);
            i = padre(i);
        }
    }
    // endregion

    // region: bajar
    void bajar(std::size_t i) {
        while (izquierdo(i) < t_.size()) {
            std::size_t hijo = izquierdo(i);
            if (derecho(i) < t_.size() && t_[derecho(i)] < t_[hijo]) hijo = derecho(i);
            if (!(t_[hijo] < t_[i])) break;
            std::swap(t_[i], t_[hijo]);
            i = hijo;
        }
    }
    // endregion
};
