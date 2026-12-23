#include <cstdio>
#include <memory>

struct Particula {
    double x, v;
};

// region: camara
struct Camara {
    std::weak_ptr<Particula> sigue;

    void enfocar() const {
        if (std::shared_ptr<Particula> p = sigue.lock())
            std::printf("enfoca %g\n", p->x);
        else
            std::puts("ya no hay a quién seguir");
    }
};
// endregion

int main() {
    // region: usar
    auto p = std::make_shared<Particula>(3.0, 1.0);
    Camara camara{p};
    camara.enfocar();
    std::printf("dueños: %ld\n", p.use_count());
    p.reset();
    camara.enfocar();
    // endregion
}
