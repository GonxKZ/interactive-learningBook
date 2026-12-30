#include <algorithm>
#include <cstdlib>
#include <print>
#include <utility>
#include "falla.hpp"

// region: nube
class Nube {
public:
    Nube(int n, double valor) : n_{n}, x_{new double[n]} { std::fill_n(x_, n, valor); }
    Nube(const Nube& otra) : n_{otra.n_}, x_{new double[otra.n_]} { std::copy_n(otra.x_, n_, x_); }
    ~Nube() { delete[] x_; }

#ifdef INTERCAMBIANDO
    Nube& operator=(Nube otra) {
        std::swap(n_, otra.n_);
        std::swap(x_, otra.x_);
        return *this;
    }
#else
    Nube& operator=(const Nube& otra) {
        delete[] x_;
        n_ = otra.n_;
        x_ = new double[n_];
        std::copy_n(otra.x_, n_, x_);
        return *this;
    }
#endif

    double primera() const { return x_[0]; }

private:
    int n_;
    double* x_;
};
// endregion

int main() {
    // region: probar
    Nube hoy{4, 1.5}, manana{8, 2.5};
    concedidas = 0;
    try {
        hoy = manana;
    } catch (const std::bad_alloc&) {
        concedidas = -1;
        std::println("no había memoria");
    }
    std::println("hoy empieza por {}", hoy.primera());
    // endregion
}
