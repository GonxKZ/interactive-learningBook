#include <stdexcept>

class Fraccion {
public:
    Fraccion(int num, int den) : num_{num}, den_{den} {
        if (den_ == 0) throw std::invalid_argument{"denominador 0"};
    }

private:
    int num_;
    int den_;  // nunca vale 0
};

class Racion {
public:
    Racion(Fraccion parte, int gramos) : parte_{parte}, gramos_{gramos} {
        if (gramos_ <= 0) throw std::invalid_argument{"sin gramos"};
        ++creadas_;
    }
    void servir();
    bool servida() const;

private:
    static inline int creadas_ = 0;
    Fraccion parte_;
    int gramos_;  // siempre mayor que 0
    bool servida_ = false;
};

void Racion::servir() { servida_ = true; }
bool Racion::servida() const { return servida_; }

Racion comida{Fraccion{3, 4}, 250};
