#include <print>

// region: campos
#define CAMPOS(HAZ) HAZ(float, x) HAZ(float, y) HAZ(int, vecinas) HAZ(double, masa)

#define DECLARA(tipo, campo) tipo campo;
struct Particula {
    CAMPOS(DECLARA)
};

#define ESCRIBE(tipo, campo) std::println("{} {} = {}", #tipo, #campo, p.campo);
void escribir(const Particula& p) {
    CAMPOS(ESCRIBE)
}
// endregion

int main() { escribir({1, 2.5f, 7, 0.25}); }
