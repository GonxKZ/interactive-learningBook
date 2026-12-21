// Decorator: capas que envuelven un archivo y cambian lo que se escribe antes de pasarlo hacia dentro.
//
// Guion:
//   «p k»  pone encima la capa k: 0 comprimir (deja la mitad), 1 cabecera (añade 8 bytes),
//          2 contar (cuenta las escrituras y no cambia nada)
//   «e b»  escribe b bytes por la capa de arriba
// El resultado de cada escritura es el total de bytes que han llegado al archivo.
// Forma: virtual (cada capa es un objeto con un puntero dueño a la de dentro) o plantilla (cada capa
// es un tipo que contiene la de dentro; la pila entera se decide al compilar, así que en esta forma
// todas las «p» van al principio del guion).
#include <cstring>
#include <memory>

#include "comun.hpp"

namespace {

int comprimido(int bytes) { return bytes / 2; }
int con_cabecera(int bytes) { return bytes + 8; }

namespace virtuales {
struct Flujo {
  virtual void escribir(int bytes) = 0;
  virtual ~Flujo() = default;
};
struct Archivo final : Flujo {
  long total = 0;
  void escribir(int bytes) override { total += bytes; }
};
struct Capa : Flujo {
  std::unique_ptr<Flujo> dentro;
  explicit Capa(std::unique_ptr<Flujo> d) : dentro(std::move(d)) {}
};
struct Comprimir final : Capa {
  using Capa::Capa;
  void escribir(int bytes) override { dentro->escribir(comprimido(bytes)); }
};
struct Cabecera final : Capa {
  using Capa::Capa;
  void escribir(int bytes) override { dentro->escribir(con_cabecera(bytes)); }
};
struct Contar final : Capa {
  using Capa::Capa;
  int veces = 0;
  void escribir(int bytes) override {
    ++veces;
    dentro->escribir(bytes);
  }
};

Archivo* archivo = nullptr;
std::unique_ptr<Flujo> flujo;

__attribute__((noinline)) void abrir() {
  auto nuevo = std::make_unique<Archivo>();
  archivo = nuevo.get();
  flujo = std::move(nuevo);
}
__attribute__((noinline)) void poner(int capa) {
  if (capa == 0) flujo = std::make_unique<Comprimir>(std::move(flujo));
  else if (capa == 1) flujo = std::make_unique<Cabecera>(std::move(flujo));
  else flujo = std::make_unique<Contar>(std::move(flujo));
}
__attribute__((noinline)) void escribir(int bytes) { flujo->escribir(bytes); }
}  // namespace virtuales

namespace plantillas {
struct Archivo {
  long total = 0;
  void escribir(int bytes) { total += bytes; }
};
template <class Dentro>
struct Comprimir {
  Dentro dentro;
  void escribir(int bytes) { dentro.escribir(comprimido(bytes)); }
};
template <class Dentro>
struct Cabecera {
  Dentro dentro;
  void escribir(int bytes) { dentro.escribir(con_cabecera(bytes)); }
};
template <class Dentro>
struct Contar {
  Dentro dentro;
  int veces = 0;
  void escribir(int bytes) {
    ++veces;
    dentro.escribir(bytes);
  }
};

template <class T>
long total_de(const T& flujo) {
  if constexpr (requires { flujo.dentro; }) return total_de(flujo.dentro);
  else return flujo.total;
}

template <class Pila>
Pila pila;

template <class Pila>
__attribute__((noinline)) void escribir(int bytes) {
  pila<Pila>.escribir(bytes);
}

contraste::Linea* lineas_de_la_pila = nullptr;

// Recorre las capas pedidas y elige, al compilar, el tipo de la pila entera.
template <class Pila, int Hondo>
void elegir(const int* capas, int cuantas, int desde, int total_de_lineas);

template <class Pila>
void correr(int desde, int total_de_lineas) {
  for (int i = desde; i < total_de_lineas; ++i) {
    const contraste::Linea& linea = lineas_de_la_pila[i];
    if (linea.orden != 'e') return;
    marca_inicio(i);
    escribir<Pila>(linea.argumentos[0]);
    marca_fin(i);
    contraste::anotar_resultado(i, total_de(pila<Pila>));
  }
}

template <class Pila, int Hondo>
void elegir(const int* capas, int cuantas, int desde, int total_de_lineas) {
  if (cuantas == 0) {
    correr<Pila>(desde, total_de_lineas);
    return;
  }
  if constexpr (Hondo < 4) {
    if (capas[0] == 0) elegir<Comprimir<Pila>, Hondo + 1>(capas + 1, cuantas - 1, desde, total_de_lineas);
    else if (capas[0] == 1) elegir<Cabecera<Pila>, Hondo + 1>(capas + 1, cuantas - 1, desde, total_de_lineas);
    else elegir<Contar<Pila>, Hondo + 1>(capas + 1, cuantas - 1, desde, total_de_lineas);
  }
}
}  // namespace plantillas

contraste::Linea lineas[4096];

}  // namespace

int main(int argc, char** argv) {
  if (argc < 2) return 2;
  const char* forma = argv[1];
  const int cuantas = contraste::leer_guion(lineas, 4096);
  if (std::strcmp(forma, "virtual") == 0) {
    virtuales::abrir();
    for (int i = 0; i < cuantas; ++i) {
      const contraste::Linea& linea = lineas[i];
      if (linea.orden == 'p') {
        marca_inicio(i);
        virtuales::poner(linea.argumentos[0]);
        marca_fin(i);
      } else {
        marca_inicio(i);
        virtuales::escribir(linea.argumentos[0]);
        marca_fin(i);
        contraste::anotar_resultado(i, virtuales::archivo->total);
      }
    }
  } else if (std::strcmp(forma, "plantilla") == 0) {
    int capas[4];
    int cuantas_capas = 0;
    int i = 0;
    for (; i < cuantas && lineas[i].orden == 'p' && cuantas_capas < 4; ++i) {
      capas[cuantas_capas++] = lineas[i].argumentos[0];
      marca_inicio(i);
      marca_fin(i);
    }
    plantillas::lineas_de_la_pila = lineas;
    plantillas::elegir<plantillas::Archivo, 0>(capas, cuantas_capas, i, cuantas);
  } else {
    return 2;
  }
  contraste::volcar_y_salir();
}
