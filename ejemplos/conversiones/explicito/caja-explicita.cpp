#include <print>

struct Caja {
    int monedas;
    explicit operator bool() const { return monedas > 0; }
};

bool vacia(Caja c) { return !c; }
#ifdef DEVOLVER
bool llena(Caja c) { return c; }
#endif

int main() {
    Caja roja{5};
    if (roja) std::println("hay monedas");
    std::println("{}", vacia(roja));
    std::println("{}", roja ? "llena" : "vacía");
#ifdef COMPARAR
    std::println("{}", roja == roja);
#endif
#ifdef GUARDAR
    bool b = roja;
#endif
}
