// P0 · Todos contra todos. Cada partícula mira a todas las demás.
#include "comun.hpp"

// region: particula
struct Particula {
    std::uint32_t id;
    float x, y, vx, vy;
    std::uint32_t color, edad;  // solo los lee el dibujo
    std::uint32_t resto[9];
};
static_assert(sizeof(Particula) == 64);
// endregion

class Caja {
    float lado_;
    std::vector<Particula> p_;
    std::vector<float> fx_, fy_;

public:
    Caja(const std::vector<Movil>& todas, float lado, int) : lado_{lado}, fx_(todas.size()), fy_(todas.size()) {
        for (const auto& [id, x, y, vx, vy] : todas) p_.push_back({id, x, y, vx, vy, 0, 0, {}});
    }

    void avanzar(int pasos) {
        for (int k = 0; k < pasos; ++k) {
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
    // region: fuerzas
    void fuerzas() {
        int n = std::ssize(p_);
        for (int i = 0; i < n; ++i) {
            float fx = 0.0f, fy = 0.0f;
            for (int j = 0; j < n; ++j) {
                if (j == i) continue;
                float dx = p_[i].x - p_[j].x, dy = p_[i].y - p_[j].y;
                float r2 = dx * dx + dy * dy;
                if (r2 < 1.0f) {
                    float w = 1.0f - r2;
                    float f = RIGIDEZ * w * w;
                    fx = fx + f * dx;
                    fy = fy + f * dy;
                }
            }
            fx_[i] = fx;
            fy_[i] = fy;
        }
    }
    // endregion

    // region: mover
    void mover() {
        int n = std::ssize(p_);
        for (int i = 0; i < n; ++i) {
            Particula& p = p_[i];
            p.vx = p.vx + fx_[i] * DT;
            p.vy = p.vy + (fy_[i] - GRAVEDAD) * DT;
            p.x = p.x + p.vx * DT;
            p.y = p.y + p.vy * DT;
            rebotar(p.x, p.vx, lado_);
            rebotar(p.y, p.vy, lado_);
        }
    }
    // endregion
};

int main(int argc, char** argv) { return principal<Caja>(argc, argv); }
