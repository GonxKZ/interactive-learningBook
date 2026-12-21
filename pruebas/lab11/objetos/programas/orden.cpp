// Command con historial para deshacer y rehacer: una tortuga que avanza y gira.
//
// Guion:
//   «m d»  crea y ejecuta la orden «avanzar d»; borra lo que se pudiera rehacer
//   «g a»  crea y ejecuta la orden «girar a grados»; igual
//   «z»    deshace la última orden hecha, si hay alguna
//   «y»    rehace la siguiente orden deshecha, si hay alguna
// El resultado de cada operación es x · 1000 + ángulo de la tortuga.
// Forma: virtual (una clase por orden y punteros dueños), function (dos std::function por orden) o
// variante (un std::variant por orden).
#include <cstring>
#include <functional>
#include <memory>
#include <variant>
#include <vector>

#include "comun.hpp"

namespace {

struct Tortuga {
  int x = 0;
  int angulo = 0;
};
Tortuga tortuga;

int girado(int angulo, int grados) { return ((angulo + grados) % 360 + 360) % 360; }

// Forma 1: la orden de los patrones de diseño, con hacer y deshacer virtuales.
namespace virtuales {
struct Orden {
  virtual void hacer() = 0;
  virtual void deshacer() = 0;
  virtual ~Orden() = default;
};
struct Avanzar final : Orden {
  Tortuga* tortuga;
  int pasos;
  Avanzar(Tortuga* t, int p) : tortuga(t), pasos(p) {}
  void hacer() override { tortuga->x += pasos; }
  void deshacer() override { tortuga->x -= pasos; }
};
struct Girar final : Orden {
  Tortuga* tortuga;
  int grados;
  Girar(Tortuga* t, int g) : tortuga(t), grados(g) {}
  void hacer() override { tortuga->angulo = girado(tortuga->angulo, grados); }
  void deshacer() override { tortuga->angulo = girado(tortuga->angulo, -grados); }
};
std::vector<std::unique_ptr<Orden>> historial;
std::size_t hechas = 0;

__attribute__((noinline)) void ejecutar(std::unique_ptr<Orden> orden) {
  historial.resize(hechas);
  historial.push_back(std::move(orden));
  historial[hechas]->hacer();
  ++hechas;
}
__attribute__((noinline)) void avanzar(int pasos) { ejecutar(std::make_unique<Avanzar>(&tortuga, pasos)); }
__attribute__((noinline)) void girar(int grados) { ejecutar(std::make_unique<Girar>(&tortuga, grados)); }
__attribute__((noinline)) void deshacer() {
  if (hechas == 0) return;
  --hechas;
  historial[hechas]->deshacer();
}
__attribute__((noinline)) void rehacer() {
  if (hechas == historial.size()) return;
  historial[hechas]->hacer();
  ++hechas;
}
}  // namespace virtuales

// Forma 2: cada orden son dos std::function que capturan lo que necesitan.
namespace funciones {
struct Paso {
  std::function<void()> hacer;
  std::function<void()> deshacer;
};
std::vector<Paso> historial;
std::size_t hechas = 0;

__attribute__((noinline)) void ejecutar(Paso paso) {
  historial.resize(hechas);
  historial.push_back(std::move(paso));
  historial[hechas].hacer();
  ++hechas;
}
__attribute__((noinline)) void avanzar(int pasos) {
  ejecutar({[pasos] { tortuga.x += pasos; }, [pasos] { tortuga.x -= pasos; }});
}
__attribute__((noinline)) void girar(int grados) {
  ejecutar({[grados] { tortuga.angulo = girado(tortuga.angulo, grados); },
            [grados] { tortuga.angulo = girado(tortuga.angulo, -grados); }});
}
__attribute__((noinline)) void deshacer() {
  if (hechas == 0) return;
  --hechas;
  historial[hechas].deshacer();
}
__attribute__((noinline)) void rehacer() {
  if (hechas == historial.size()) return;
  historial[hechas].hacer();
  ++hechas;
}
}  // namespace funciones

// Forma 3: la orden es un dato; un std::visit decide qué hacer con ella.
namespace variantes {
struct Avanzar {
  int pasos;
};
struct Girar {
  int grados;
};
using Orden = std::variant<Avanzar, Girar>;
std::vector<Orden> historial;
std::size_t hechas = 0;

void aplicar(const Orden& orden, int sentido) {
  std::visit(
      [sentido](const auto& o) {
        if constexpr (std::is_same_v<std::decay_t<decltype(o)>, Avanzar>) tortuga.x += sentido * o.pasos;
        else tortuga.angulo = girado(tortuga.angulo, sentido * o.grados);
      },
      orden);
}
__attribute__((noinline)) void ejecutar(Orden orden) {
  historial.resize(hechas);
  historial.push_back(orden);
  aplicar(historial[hechas], 1);
  ++hechas;
}
__attribute__((noinline)) void avanzar(int pasos) { ejecutar(Avanzar{pasos}); }
__attribute__((noinline)) void girar(int grados) { ejecutar(Girar{grados}); }
__attribute__((noinline)) void deshacer() {
  if (hechas == 0) return;
  --hechas;
  aplicar(historial[hechas], -1);
}
__attribute__((noinline)) void rehacer() {
  if (hechas == historial.size()) return;
  aplicar(historial[hechas], 1);
  ++hechas;
}
}  // namespace variantes

contraste::Linea lineas[4096];

template <void (*AVANZAR)(int), void (*GIRAR)(int), void (*DESHACER)(), void (*REHACER)()>
void correr(int cuantas) {
  for (int i = 0; i < cuantas; ++i) {
    const contraste::Linea& linea = lineas[i];
    switch (linea.orden) {
      case 'm':
        marca_inicio(i);
        AVANZAR(linea.argumentos[0]);
        marca_fin(i);
        break;
      case 'g':
        marca_inicio(i);
        GIRAR(linea.argumentos[0]);
        marca_fin(i);
        break;
      case 'z':
        marca_inicio(i);
        DESHACER();
        marca_fin(i);
        break;
      case 'y':
        marca_inicio(i);
        REHACER();
        marca_fin(i);
        break;
      default:
        return;
    }
    contraste::anotar_resultado(i, tortuga.x * 1000L + tortuga.angulo);
  }
}

}  // namespace

int main(int argc, char** argv) {
  if (argc < 2) return 2;
  const char* forma = argv[1];
  const int cuantas = contraste::leer_guion(lineas, 4096);
  if (std::strcmp(forma, "virtual") == 0)
    correr<virtuales::avanzar, virtuales::girar, virtuales::deshacer, virtuales::rehacer>(cuantas);
  else if (std::strcmp(forma, "function") == 0)
    correr<funciones::avanzar, funciones::girar, funciones::deshacer, funciones::rehacer>(cuantas);
  else if (std::strcmp(forma, "variante") == 0)
    correr<variantes::avanzar, variantes::girar, variantes::deshacer, variantes::rehacer>(cuantas);
  else
    return 2;
  contraste::volcar_y_salir();
}
