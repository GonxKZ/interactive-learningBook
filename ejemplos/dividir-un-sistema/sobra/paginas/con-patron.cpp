#include <algorithm>
#include <iostream>
#include <memory>
#include <string>
#include <vector>

struct Capitulo {
    std::string titulo;
    int paginas;
};

// region: patron
struct Ordenador {
    virtual ~Ordenador() = default;
    virtual void ordenar(std::vector<Capitulo>& capitulos) const = 0;
};
struct OrdenadorPorPaginas : Ordenador {
    void ordenar(std::vector<Capitulo>& capitulos) const override {
        std::ranges::sort(capitulos, {}, &Capitulo::paginas);
    }
};
struct Fabrica {
    virtual ~Fabrica() = default;
    virtual std::unique_ptr<Ordenador> crear() const = 0;
};
struct FabricaPorPaginas : Fabrica {
    std::unique_ptr<Ordenador> crear() const override {
        return std::make_unique<OrdenadorPorPaginas>();
    }
};

void escribir(std::vector<Capitulo> capitulos, const Fabrica& fabrica) {
    fabrica.crear()->ordenar(capitulos);
    for (const Capitulo& c : capitulos) std::cout << c.titulo << '\n';
}
// endregion

int main() {
    escribir({{"procesos", 41}, {"hilos", 38}, {"memoria virtual", 52}},
             FabricaPorPaginas{});
}
