// P8 · Entre varios hilos. En cada fase, cada hilo escribe solo en su parte, y todos se esperan antes de
// empezar la siguiente.
//
// Los hilos se crean al empezar a avanzar, y al medir se cuenta lo que cuesta. Dónde corre cada uno lo decide
// el sistema. Y donde acaba la parte de uno y empieza la del siguiente, los dos pueden escribir en la misma
// línea de caché: los bits no cambian, pero la línea va y viene.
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
                for (int c = mis_celdas.desde; c < mis_celdas.hasta; ++c) fuerzas(c);
                juntos.arrive_and_wait();  // nadie se mueve hasta que todos han leído las posiciones
                mover(rejilla_.inicio[mis_celdas.desde], rejilla_.inicio[mis_celdas.hasta]);
                juntos.arrive_and_wait();
            }
        });
    }
    // endregion

    std::vector<Movil> moviles() const { return p_.moviles(); }

private:
    void fuerzas(int c) {
        for (int i = rejilla_.inicio[c]; i < rejilla_.inicio[c + 1]; ++i) {
            float fx = 0.0f, fy = 0.0f;
            rejilla_.vecinas(c, [&](int j) {
                if (j == i) return;
                float dx = p_.x[i] - p_.x[j], dy = p_.y[i] - p_.y[j];
                float r2 = dx * dx + dy * dy;
                if (r2 < 1.0f) {
                    float w = 1.0f - r2;
                    float f = RIGIDEZ * w * w;
                    fx = fx + f * dx;
                    fy = fy + f * dy;
                }
            });
            fx_[i] = fx;
            fy_[i] = fy;
        }
    }

    void mover(int desde, int hasta) {
        for (int i = desde; i < hasta; ++i) {
            p_.vx[i] = p_.vx[i] + fx_[i] * DT;
            p_.vy[i] = p_.vy[i] + (fy_[i] - GRAVEDAD) * DT;
            p_.x[i] = p_.x[i] + p_.vx[i] * DT;
            p_.y[i] = p_.y[i] + p_.vy[i] * DT;
            rebotar(p_.x[i], p_.vx[i], lado_);
            rebotar(p_.y[i], p_.vy[i], lado_);
        }
    }
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv, 256); }
