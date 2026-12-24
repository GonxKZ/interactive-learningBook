#include <algorithm>
#include <iostream>
#include <memory>
#include <string>
#include <vector>

// region: patron
struct Ordenador {
    virtual ~Ordenador() = default;
    virtual void ordenar(std::vector<std::string>& titulos) const = 0;
};
struct OrdenadorAlfabetico : Ordenador {
    void ordenar(std::vector<std::string>& titulos) const override {
        std::ranges::sort(titulos);
    }
};
struct Fabrica {
    virtual ~Fabrica() = default;
    virtual std::unique_ptr<Ordenador> crear() const = 0;
};
struct FabricaAlfabetica : Fabrica {
    std::unique_ptr<Ordenador> crear() const override {
        return std::make_unique<OrdenadorAlfabetico>();
    }
};

void escribir(std::vector<std::string> titulos, const Fabrica& fabrica) {
    fabrica.crear()->ordenar(titulos);
    for (const std::string& t : titulos) std::cout << t << '\n';
}
// endregion

int main() {
    escribir({"procesos", "hilos", "memoria virtual"}, FabricaAlfabetica{});
}
