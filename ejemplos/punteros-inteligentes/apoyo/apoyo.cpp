#include <cstdio>
#include <stdexcept>

// region: apoyo
// Lo que hacen owner y not_null, en pequeño.
namespace gsl {

template <class T>
using owner = T;

template <class T>
class not_null {
public:
    not_null(T p) : p_(p) {
        if (p == nullptr) throw std::invalid_argument("un not_null no puede ser nulo");
    }
    not_null(std::nullptr_t) = delete;
    T operator->() const { return p_; }
    decltype(auto) operator*() const { return *p_; }

private:
    T p_;
};

}  // namespace gsl
// endregion

struct Particula {
    double x, v;
};

// region: usar
void avanzar(gsl::not_null<Particula*> p) { p->x += p->v; }

int main() {
    gsl::owner<Particula*> mia = new Particula{0, 2};
    avanzar(mia);
    std::printf("está en %g\n", mia->x);
    delete mia;
    mia = nullptr;
    try {
        avanzar(mia);
    } catch (const std::invalid_argument& e) {
        std::puts(e.what());
    }
#ifdef NULO
    avanzar(nullptr);
#endif
}
// endregion
