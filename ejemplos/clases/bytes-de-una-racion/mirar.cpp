#include <cstddef>
#include <cstring>
#include <print>
#include <span>
#include <stdexcept>

class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {
        if (den_ == 0) throw std::invalid_argument{"denominador 0"};
    }

private:
    int num_;
    int den_;
};

class Racion {
public:
    Racion(Fraccion parte, int gramos) : parte_{parte}, gramos_{gramos} {
        if (gramos_ <= 0) throw std::invalid_argument{"sin gramos"};
        ++creadas_;
    }
    void servir() { servida_ = true; }
    static int creadas() { return creadas_; }

private:
    static inline int creadas_ = 0;
    Fraccion parte_;
    int gramos_;
    bool servida_ = false;
};

// region: uso
// Los trece bytes que son de algún miembro. En los tres del relleno puede haber cualquier cosa.
void mirar(const char* nombre, const Racion& una) {
    std::print("{:<8}", nombre);
    for (std::byte b : std::as_bytes(std::span{&una, 1}).first(13)) {
        std::print("{:02x} ", std::to_integer<int>(b));
    }
    std::println(" creadas: {}", Racion::creadas());
}

int main() {
    Racion comida{Fraccion{3, 4}, 250};
    mirar("comida", comida);

    Racion cena{Fraccion{1, 2}, 400};
    cena.servir();
    mirar("cena", cena);

    Racion otra = comida;
    mirar("otra", otra);

    try {
        Racion vacia{Fraccion{3, 4}, 0};
    } catch (const std::invalid_argument& e) {
        std::println("{:<48}creadas: {}", e.what(), Racion::creadas());
    }

    std::memset(static_cast<void*>(&comida), 0, sizeof comida);
    mirar("comida", comida);
}
// endregion
