// P9 · Entre varios hilos y de dieciséis en dieciséis. El reparto de P8 con las cuentas de P6.
#include "avx512.hpp"
#include "en-paralelo.hpp"

class Caja {
    float lado_;
    int hilos_;
    RejillaEnParalelo rejilla_;
    Particulas p_, otra_;
    Columna<float> fx_, fy_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int hilos)
        : lado_{lado}, hilos_{hilos}, rejilla_(todas.size(), lado, hilos), p_(todas), otra_(todas),
          fx_(todas.size()), fy_(todas.size()) {}

    // region: avanzar
    void avanzar(int pasos) {
        std::barrier juntos{hilos_};
        en_equipo(hilos_, [&](int h) {
            Tramo mias = tramo(p_.cuantas(), h, hilos_);
            Tramo mis_celdas = tramo(rejilla_.celdas(), h, hilos_);
            for (int k = 0; k < pasos; ++k) {
                rejilla_.contar(h, mias, [&](int i) { return rejilla_.celda_de(p_.x[i], p_.y[i]); });
                juntos.arrive_and_wait();
                if (h == 0) rejilla_.acumular();
                juntos.arrive_and_wait();
                for (int i = mias.desde; i < mias.hasta; ++i) otra_.poner(rejilla_.sitio_para(h, i), p_, i);
                juntos.arrive_and_wait();
                if (h == 0) std::swap(p_, otra_);
                juntos.arrive_and_wait();
                for (int c = mis_celdas.desde; c < mis_celdas.hasta; ++c)
                    fuerzas_de_celda(rejilla_, c, p_, fx_.data(), fy_.data());
                juntos.arrive_and_wait();  // nadie se mueve hasta que todos han leído las posiciones
                mover_partes(p_, rejilla_.inicio[mis_celdas.desde], rejilla_.inicio[mis_celdas.hasta], fx_.data(),
                             fy_.data(), lado_);
                juntos.arrive_and_wait();
            }
        });
    }
    // endregion

    std::vector<Movil> moviles() const { return p_.moviles(); }
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
