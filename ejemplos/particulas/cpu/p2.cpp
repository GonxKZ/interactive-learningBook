// P2 · Lo que se usa y lo que no, separado. Al calcular solo hacen falta 20 de los 64 bytes de cada
// partícula. Los otros 44 pasan a un array aparte, que no se mueve ni se lee en todo el paso.
#include "rejilla.hpp"

// region: particula
struct Particula {
    std::uint32_t id;
    float x, y, vx, vy;
};
struct ParaDibujar {
    std::uint32_t color, edad;
    std::uint32_t resto[9];
};
static_assert(sizeof(Particula) == 20 && sizeof(ParaDibujar) == 44);
// endregion

class Caja {
    float lado_;
    Rejilla rejilla_;
    std::vector<Particula> p_, otra_;
    std::vector<ParaDibujar> para_dibujar_;  // la de la partícula id está en para_dibujar_[id]
    std::vector<float> fx_, fy_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int)
        : lado_{lado}, rejilla_(todas.size(), lado), otra_(todas.size()), para_dibujar_(todas.size()),
          fx_(todas.size()), fy_(todas.size()) {
        for (const auto& [id, x, y, vx, vy] : todas) p_.push_back({id, x, y, vx, vy});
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
        for (const Particula& p : p_) todas.push_back({p.id, p.x, p.y, p.vx, p.vy});
        return todas;
    }

private:
    // region: ordenar
    void ordenar() {
        rejilla_.repartir([&](int i) { return rejilla_.celda_de(p_[i].x, p_[i].y); });
        for (int i = 0; i < std::ssize(p_); ++i) otra_[rejilla_.sitio[i]] = p_[i];
        std::swap(p_, otra_);
    }
    // endregion

    // region: fuerzas
    void fuerzas() {
        for (int c = 0; c < rejilla_.celdas(); ++c)
            for (int i = rejilla_.inicio[c]; i < rejilla_.inicio[c + 1]; ++i) {
                float fx = 0.0f, fy = 0.0f;
                rejilla_.vecinas(c, [&](int j) {
                    if (j == i) return;
                    float dx = p_[i].x - p_[j].x, dy = p_[i].y - p_[j].y;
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
    // endregion

    void mover() {
        for (int i = 0; i < std::ssize(p_); ++i) {
            Particula& p = p_[i];
            p.vx = p.vx + fx_[i] * DT;
            p.vy = p.vy + (fy_[i] - GRAVEDAD) * DT;
            p.x = p.x + p.vx * DT;
            p.y = p.y + p.vy * DT;
            rebotar(p.x, p.vx, lado_);
            rebotar(p.y, p.vy, lado_);
        }
    }
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
