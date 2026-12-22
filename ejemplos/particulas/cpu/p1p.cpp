// P1′ · Con punteros. Un desvío: como P1, pero cada partícula vive en su propio trozo de memoria y el
// array solo guarda punteros. El reparto mueve los punteros y las partículas se quedan donde nacieron.
#include <memory>

#include "rejilla.hpp"

struct Particula {
    std::uint32_t id;
    float x, y, vx, vy;
    std::uint32_t color = 0, edad = 0;  // solo los lee el dibujo
    std::uint32_t resto[9] = {};
};
static_assert(sizeof(Particula) == 64);

class Caja {
    float lado_;
    Rejilla rejilla_;
    std::vector<std::unique_ptr<Particula>> p_, otra_;
    std::vector<float> fx_, fy_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int)
        : lado_{lado}, rejilla_(todas.size(), lado), otra_(todas.size()), fx_(todas.size()), fy_(todas.size()) {
        p_.reserve(todas.size());  // si el array creciera por medio, dejaría huecos entre las partículas
        for (const auto& [id, x, y, vx, vy] : todas)
            p_.push_back(std::make_unique<Particula>(id, x, y, vx, vy));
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
        for (const auto& p : p_) todas.push_back({p->id, p->x, p->y, p->vx, p->vy});
        return todas;
    }

private:
    // region: ordenar
    void ordenar() {
        rejilla_.repartir([&](int i) { return rejilla_.celda_de(p_[i]->x, p_[i]->y); });
        for (int i = 0; i < std::ssize(p_); ++i) otra_[rejilla_.sitio[i]] = std::move(p_[i]);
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
                    float dx = p_[i]->x - p_[j]->x, dy = p_[i]->y - p_[j]->y;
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
            Particula& p = *p_[i];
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
