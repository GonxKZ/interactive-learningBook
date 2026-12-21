// P4 · Sin saltos. Las cuentas se hacen siempre, y al final se elige entre el resultado nuevo y el que
// había. Con densidad 4, unas dos de cada tres comparaciones de la rejilla son para nada.
#include "rejilla.hpp"

struct Particulas {
    Columna<std::uint32_t> id;
    Columna<float> x, y, vx, vy;
};

// region: rebotar
inline void rebotar_sin_saltos(float& x, float& v, float lado) {
    bool antes = x < 0.0f;
    x = antes ? -x : x;
    v = antes ? -v : v;
    bool despues = x > lado;
    x = despues ? (lado + lado) - x : x;
    v = despues ? -v : v;
}
// endregion

class Caja {
    float lado_;
    Rejilla rejilla_;
    Particulas p_, otra_;
    Columna<float> fx_, fy_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int)
        : lado_{lado}, rejilla_(todas.size(), lado), fx_(todas.size()), fy_(todas.size()) {
        for (const auto& [id, x, y, vx, vy] : todas) {
            p_.id.push_back(id);
            p_.x.push_back(x);
            p_.y.push_back(y);
            p_.vx.push_back(vx);
            p_.vy.push_back(vy);
        }
        otra_ = p_;
    }

    void avanzar(int pasos) {
        for (int k = 0; k < pasos; ++k) {
            ordenar();
            fuerzas();
            mover();
        }
    }

    std::vector<Movil> moviles() const {
        std::vector<Movil> todas;
        for (std::size_t i = 0; i < p_.id.size(); ++i)
            todas.push_back({p_.id[i], p_.x[i], p_.y[i], p_.vx[i], p_.vy[i]});
        return todas;
    }

private:
    void ordenar() {
        rejilla_.repartir([&](int i) { return rejilla_.celda_de(p_.x[i], p_.y[i]); });
        for (int i = 0; i < std::ssize(p_.id); ++i) {
            int sitio = rejilla_.sitio[i];
            otra_.id[sitio] = p_.id[i];
            otra_.x[sitio] = p_.x[i];
            otra_.y[sitio] = p_.y[i];
            otra_.vx[sitio] = p_.vx[i];
            otra_.vy[sitio] = p_.vy[i];
        }
        std::swap(p_, otra_);
    }

    // region: fuerzas
    void fuerzas() {
        for (int c = 0; c < rejilla_.celdas(); ++c)
            for (int i = rejilla_.inicio[c]; i < rejilla_.inicio[c + 1]; ++i) {
                float fx = 0.0f, fy = 0.0f;
                rejilla_.vecinas(c, [&](int j) {
                    float dx = p_.x[i] - p_.x[j], dy = p_.y[i] - p_.y[j];
                    float r2 = dx * dx + dy * dy;
                    float w = 1.0f - r2;
                    float f = RIGIDEZ * w * w;
                    bool cuenta = (r2 < 1.0f) & (j != i);
                    fx = cuenta ? fx + f * dx : fx;
                    fy = cuenta ? fy + f * dy : fy;
                });
                fx_[i] = fx;
                fy_[i] = fy;
            }
    }
    // endregion

    void mover() {
        for (int i = 0; i < std::ssize(p_.id); ++i) {
            p_.vx[i] = p_.vx[i] + fx_[i] * DT;
            p_.vy[i] = p_.vy[i] + (fy_[i] - GRAVEDAD) * DT;
            p_.x[i] = p_.x[i] + p_.vx[i] * DT;
            p_.y[i] = p_.y[i] + p_.vy[i] * DT;
            rebotar_sin_saltos(p_.x[i], p_.vx[i], lado_);
            rebotar_sin_saltos(p_.y[i], p_.vy[i], lado_);
        }
    }
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
