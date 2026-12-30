#include <cstddef>

// region: clase
struct Estela {
    std::size_t n;
    double* y;

    explicit Estela(std::size_t cuantas) : n{cuantas}, y{new double[cuantas]{}} {}
    ~Estela() { delete[] y; }
};
// endregion

int main() {
    Estela real{3};
    real.y[2] = 8.1;
    {
        Estela prueba = real;
        prueba.y[2] = 99;
    }
    real.n = 0;
}
