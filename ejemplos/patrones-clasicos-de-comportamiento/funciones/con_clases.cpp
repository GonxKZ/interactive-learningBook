#include <algorithm>
#include <map>
#include <memory>
#include <print>
#include <string>
#include <vector>

struct Capa {
    std::string nombre;
    int pixeles;
};

// region: strategy
struct Orden {
    virtual ~Orden() = default;
    virtual bool antes(const Capa& a, const Capa& b) const = 0;
};
struct PorNombre : Orden {
    bool antes(const Capa& a, const Capa& b) const override {
        return a.nombre < b.nombre;
    }
};
struct PorPixeles : Orden {
    bool antes(const Capa& a, const Capa& b) const override {
        return a.pixeles > b.pixeles;
    }
};
void ordena(std::vector<Capa>& capas, const Orden& orden) {
    std::ranges::sort(capas, [&](const Capa& a, const Capa& b) {
        return orden.antes(a, b);
    });
}
// endregion

// region: command
struct Boton {
    virtual ~Boton() = default;
    virtual void pulsa() = 0;
};
struct Ordenar : Boton {
    Ordenar(std::vector<Capa>& c, std::unique_ptr<Orden> o)
        : capas{c}, orden{std::move(o)} {}
    void pulsa() override { ordena(capas, *orden); }
    std::vector<Capa>& capas;
    std::unique_ptr<Orden> orden;
};
struct Quitar : Boton {
    explicit Quitar(std::vector<Capa>& c) : capas{c} {}
    void pulsa() override { capas.pop_back(); }
    std::vector<Capa>& capas;
};
// endregion

// region: plantilla
struct Lista {
    virtual ~Lista() = default;
    void escribe(const std::vector<Capa>& capas) const {
        for (const Capa& c : capas) std::print("{} ", linea(c));
        std::println("");
    }

protected:
    virtual std::string linea(const Capa& c) const = 0;
};
struct Corta : Lista {
    std::string linea(const Capa& c) const override { return c.nombre; }
};
struct Larga : Lista {
    std::string linea(const Capa& c) const override {
        return std::format("{}:{}", c.nombre, c.pixeles);
    }
};
// endregion

int main() {
    std::vector<Capa> capas{{"fondo", 900}, {"cielo", 400}, {"mar", 650}};
    std::map<char, std::unique_ptr<Boton>> botones;
    botones['n'] =
        std::make_unique<Ordenar>(capas, std::make_unique<PorNombre>());
    botones['p'] =
        std::make_unique<Ordenar>(capas, std::make_unique<PorPixeles>());
    botones['q'] = std::make_unique<Quitar>(capas);
    for (const char tecla : {'n', 'p', 'q'}) {
        botones.at(tecla)->pulsa();
        Corta{}.escribe(capas);
        Larga{}.escribe(capas);
    }
}
