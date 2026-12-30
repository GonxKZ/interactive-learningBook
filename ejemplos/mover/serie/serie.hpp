#pragma once
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <utility>

// region: clase
// Una lista de números que crece. Los tres punteros son los de un std::vector.
class Serie {
public:
    Serie() = default;
    ~Serie() { delete[] principio_; }

    // region: copiar
    Serie(const Serie& otra)
        : principio_(pedir(otra.cuantos())), fin_(principio_ + otra.cuantos()), tope_(fin_) {
        std::copy(otra.principio_, otra.fin_, principio_);
    }
    // endregion

    // region: mover
    Serie(Serie&& otra) noexcept
        : principio_(std::exchange(otra.principio_, nullptr)),
          fin_(std::exchange(otra.fin_, nullptr)),
          tope_(std::exchange(otra.tope_, nullptr)) {}
    // endregion

    // region: asignar
    Serie& operator=(const Serie& otra) {
        Serie copia(otra);
        cambiar(copia);
        return *this;
    }
    Serie& operator=(Serie&& otra) noexcept {
        Serie suya(std::move(otra));
        cambiar(suya);
        return *this;
    }
    // endregion

    // region: poner
    void poner(double x) {
        if (fin_ == tope_) crecer();
        *fin_++ = x;
    }
    // endregion
    std::size_t cuantos() const { return static_cast<std::size_t>(fin_ - principio_); }

private:
    double* principio_ = nullptr;
    double* fin_ = nullptr;
    double* tope_ = nullptr;

    static double* pedir(std::size_t n) {
        std::cout << "    pide " << n * sizeof(double) << " bytes\n";
        return new double[n];
    }
    void cambiar(Serie& otra) noexcept {
        std::swap(principio_, otra.principio_);
        std::swap(fin_, otra.fin_);
        std::swap(tope_, otra.tope_);
    }
    void crecer() {
        const std::size_t n = cuantos(), mas = n == 0 ? 4 : 2 * n;
        double* nuevo = pedir(mas);
        std::copy(principio_, fin_, nuevo);
        delete[] principio_;
        principio_ = nuevo;
        fin_ = nuevo + n;
        tope_ = nuevo + mas;
    }
};
// endregion
