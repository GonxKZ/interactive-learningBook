#include <cstddef>

class Estela {
public:
    explicit Estela(std::size_t n) : n_{n}, y_{new double[n]{}} {}
    ~Estela() { delete[] y_; }

    // region: prohibir
    Estela(const Estela&) = delete;
    Estela& operator=(const Estela&) = delete;
    // endregion

    std::size_t cuantas() const { return n_; }

private:
    std::size_t n_;
    double* y_;
};

std::size_t mirar(const Estela& e) { return e.cuantas(); }

int main() {
    Estela real(3);
#ifdef COPIAR
    Estela prueba = real;
    return int(mirar(prueba));
#else
    return int(mirar(real)) - 3;
#endif
}
