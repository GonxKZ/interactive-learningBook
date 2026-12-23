#include <cstdio>

// region: clases
struct Numerado {
    static inline int siguiente = 1;
    int id = siguiente++;
};

struct Nodo : Numerado {
    virtual double valor() const = 0;
    virtual ~Nodo() = default;
};

struct Observador : Numerado {
    virtual void avisar() = 0;
    virtual ~Observador() = default;
};

struct Celda : Nodo, Observador {
    double guardado = 2;
    double valor() const override { return guardado; }
    void avisar() override {}
};
// endregion

// region: usar
void calcular(const Nodo& nodo) { std::printf("calculo el %d\n", nodo.id); }
void cambiar(Observador& quien) { std::printf("aviso al %d\n", quien.id); }

int main() {
    Celda celda;
    calcular(celda);
    cambiar(celda);
}
// endregion

#ifdef A_SECAS
int numero(const Celda& celda) { return celda.id; }
const Numerado* numerado(const Celda& celda) { return &celda; }
#endif
#ifdef CON_NOMBRE
int numero(const Celda& celda) { return celda.Nodo::id; }
#endif
