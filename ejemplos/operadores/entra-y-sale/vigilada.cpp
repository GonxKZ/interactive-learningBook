#include <iostream>

struct Particula {
    double altura = 10;
    void caer(double metros) {
        altura -= metros;
        std::cout << "  cae hasta " << altura << '\n';
    }
};

// region: clase
class Vigilada {
public:
    class Visita {
    public:
        explicit Visita(Particula& p) : p_(p) { std::cout << "  entra\n"; }
        ~Visita() { std::cout << "  sale\n"; }
        Particula* operator->() const { return &p_; }

    private:
        Particula& p_;
    };

    Visita operator->() { return Visita(una_); }

private:
    Particula una_;
};
// endregion

int main() {
    // region: usar
    Vigilada v;
    v->caer(1);
    std::cout << "y otra vez\n";
    v->caer(2.5);
    // endregion
}
