#include <memory>

struct Particula {
    double x, v;
};

void usar(Particula& p);

void a_mano() {
    Particula* p = new Particula{};
    try {
        usar(*p);
    } catch (...) {
        delete p;
        throw;
    }
    delete p;
}

void con_dueno() {
    auto p = std::make_unique<Particula>();
    usar(*p);
}
