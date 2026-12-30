#include <cstdint>
#include <print>
#include <vector>

// region: conjunto
class Conjunto { // de números menores que un tope
    std::vector<std::uint32_t> denso, esparcido;
    std::uint32_t cuantos = 0;

public:
    explicit Conjunto(std::uint32_t tope, std::uint32_t basura = 0)
        : denso(tope, basura), esparcido(tope, basura) {}

    bool tiene(std::uint32_t i) const {
        std::uint32_t donde = esparcido[i];
        return donde < cuantos && denso[donde] == i;
    }
    void mete(std::uint32_t i) {
        if (tiene(i)) return;
        denso[cuantos] = i;
        esparcido[i] = cuantos;
        cuantos += 1;
    }
    void saca(std::uint32_t i) {
        if (!tiene(i)) return;
        cuantos -= 1;
        std::uint32_t ultimo = denso[cuantos];
        denso[esparcido[i]] = ultimo; // el último pasa a su sitio
        esparcido[ultimo] = esparcido[i];
    }
    void vacia() { cuantos = 0; }

    auto begin() const { return denso.begin(); }
    auto end() const { return denso.begin() + cuantos; }
};
// endregion

void ensena(const char *cuando, const Conjunto &conjunto) {
    std::print("{}:", cuando);
    for (std::uint32_t i : conjunto) std::print(" {}", i);
    std::println("");
}

int main() {
    // region: principal
    Conjunto conjunto(16, 1); // todas las casillas empiezan con un 1
    for (std::uint32_t i : {5, 1, 4}) conjunto.mete(i);
    ensena("dentro", conjunto);
    std::println("¿está el 9? {}", conjunto.tiene(9));
    conjunto.saca(5);
    ensena("sin el 5", conjunto);
    conjunto.vacia();
    ensena("vacío", conjunto);
    std::println("¿está el 4? {}", conjunto.tiene(4));
    // endregion
}
