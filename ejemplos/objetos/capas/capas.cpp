#include <cstddef>
#include <cstdio>

// region: a-mano
struct enlace {
  enlace *siguiente = nullptr;
};

struct cola {
  enlace *primero = nullptr;
  enlace **hueco = &primero;
  void mete(enlace &e) {
    *hueco = &e;
    hueco = &e.siguiente;
  }
  int cuantos() const {
    int n = 0;
    for (const enlace *e = primero; e != nullptr; e = e->siguiente) ++n;
    return n;
  }
};
// endregion

// region: prefijos
struct vehiculo : enlace {
  int ejes = 2;
};

struct camion : vehiculo {
  int toneladas = 0;
};

struct autobus : vehiculo {
  int viajeros = 0;
};
// endregion

int main() {
  // region: usa
  camion c;
  autobus a;
  c.ejes = 5;
  cola peaje;
  peaje.mete(c);
  peaje.mete(a);
  // endregion
  std::printf("en la cola hay %d\n", peaje.cuantos());
}
