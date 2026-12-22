// P6 · Las de una celda a la vez, escritas a mano. El mismo reparto del trabajo que en P5, con las máscaras
// de AVX-512 a la vista. Las cuentas están en avx512.hpp.
#include "avx512.hpp"

class Caja {
    float lado_;
    Rejilla rejilla_;
    Particulas p_, otra_;
    Columna<float> fx_, fy_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int)
        : lado_{lado}, rejilla_(todas.size(), lado), p_(todas), otra_(todas), fx_(todas.size()), fy_(todas.size()) {}

    void avanzar(int pasos) {
        for (int k = 0; k < pasos; ++k) {
            ordenar();
            for (int c = 0; c < rejilla_.celdas(); ++c) fuerzas_de_celda(rejilla_, c, p_, fx_.data(), fy_.data());
            mover_partes(p_, 0, p_.cuantas(), fx_.data(), fy_.data(), lado_);
        }
    }

    std::vector<Movil> moviles() const { return p_.moviles(); }

private:
    void ordenar() {
        rejilla_.repartir([&](int i) { return rejilla_.celda_de(p_.x[i], p_.y[i]); });
        for (int i = 0; i < p_.cuantas(); ++i) otra_.poner(rejilla_.sitio[i], p_, i);
        std::swap(p_, otra_);
    }
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
