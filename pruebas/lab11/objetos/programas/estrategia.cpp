// Strategy en cinco formas: la misma tarifa de precios, decidida en distintos momentos.
//
// Guion: «c k» cambia a la tarifa k (0 normal, 1 rebajas, 2 tramos) y «p x» calcula el precio de x.
// La forma se elige con el primer argumento: virtual, puntero, function, plantilla o variante.
#include <cstring>
#include <functional>
#include <memory>
#include <variant>

#include "comun.hpp"

namespace {

// Los datos de cada tarifa, iguales en todas las formas.
constexpr int REBAJA = 20;
constexpr int LIMITE = 100;
constexpr int BAJO = 10;
constexpr int ALTO = 25;
constexpr int MINIMO = 5;
constexpr int MAXIMO = 500;

int con_rebaja(int precio, int porcentaje) { return precio * (100 - porcentaje) / 100; }

int por_tramos(int precio, int limite, int bajo, int alto, int minimo, int maximo) {
  const int rebajado = con_rebaja(precio, precio <= limite ? bajo : alto);
  return rebajado < minimo ? minimo : (rebajado > maximo ? maximo : rebajado);
}

// Forma 1: una jerarquía con funciones virtuales y un puntero dueño.
namespace virtuales {
struct Tarifa {
  virtual int precio(int base) const = 0;
  virtual ~Tarifa() = default;
};
struct Normal final : Tarifa {
  int precio(int base) const override { return base; }
};
struct Rebajas final : Tarifa {
  int porcentaje;
  explicit Rebajas(int p) : porcentaje(p) {}
  int precio(int base) const override { return con_rebaja(base, porcentaje); }
};
struct Tramos final : Tarifa {
  int limite, bajo, alto, minimo, maximo;
  Tramos(int l, int b, int a, int mi, int ma) : limite(l), bajo(b), alto(a), minimo(mi), maximo(ma) {}
  int precio(int base) const override { return por_tramos(base, limite, bajo, alto, minimo, maximo); }
};
struct Tienda {
  std::unique_ptr<Tarifa> tarifa;
};
Tienda tienda;

__attribute__((noinline)) void cambiar(Tienda& t, int cual) {
  if (cual == 0) t.tarifa = std::make_unique<Normal>();
  else if (cual == 1) t.tarifa = std::make_unique<Rebajas>(REBAJA);
  else t.tarifa = std::make_unique<Tramos>(LIMITE, BAJO, ALTO, MINIMO, MAXIMO);
}
__attribute__((noinline)) int calcular(const Tienda& t, int base) { return t.tarifa->precio(base); }
}  // namespace virtuales

// Forma 2: un puntero a función y los datos al lado, como en C.
namespace punteros {
struct Datos {
  int valores[5];
};
int normal(int base, const Datos&) { return base; }
int rebajas(int base, const Datos& d) { return con_rebaja(base, d.valores[0]); }
int tramos(int base, const Datos& d) {
  return por_tramos(base, d.valores[0], d.valores[1], d.valores[2], d.valores[3], d.valores[4]);
}
struct Tienda {
  int (*precio)(int, const Datos&);
  Datos datos;
};
Tienda tienda;

__attribute__((noinline)) void cambiar(Tienda& t, int cual) {
  if (cual == 0) t = {normal, {}};
  else if (cual == 1) t = {rebajas, {{REBAJA}}};
  else t = {tramos, {{LIMITE, BAJO, ALTO, MINIMO, MAXIMO}}};
}
__attribute__((noinline)) int calcular(const Tienda& t, int base) { return t.precio(base, t.datos); }
}  // namespace punteros

// Forma 3: std::function con una lambda que captura los datos de la tarifa.
namespace funciones {
struct Tienda {
  std::function<int(int)> precio;
};
Tienda tienda;

__attribute__((noinline)) void cambiar(Tienda& t, int cual) {
  if (cual == 0) t.precio = [](int base) { return base; };
  else if (cual == 1) t.precio = [porcentaje = REBAJA](int base) { return con_rebaja(base, porcentaje); };
  else
    t.precio = [limite = LIMITE, bajo = BAJO, alto = ALTO, minimo = MINIMO, maximo = MAXIMO](int base) {
      return por_tramos(base, limite, bajo, alto, minimo, maximo);
    };
}
__attribute__((noinline)) int calcular(const Tienda& t, int base) { return t.precio(base); }
}  // namespace funciones

// Forma 4: la tarifa es un parámetro de la plantilla; se decide al compilar.
namespace plantillas {
struct Normal {
  int precio(int base) const { return base; }
};
struct Rebajas {
  int porcentaje = REBAJA;
  int precio(int base) const { return con_rebaja(base, porcentaje); }
};
struct Tramos {
  int limite = LIMITE, bajo = BAJO, alto = ALTO, minimo = MINIMO, maximo = MAXIMO;
  int precio(int base) const { return por_tramos(base, limite, bajo, alto, minimo, maximo); }
};
template <class T>
struct Tienda {
  T tarifa;
};
Tienda<Normal> tienda_normal;
Tienda<Rebajas> tienda_rebajas;
Tienda<Tramos> tienda_tramos;

template <class T>
__attribute__((noinline)) int calcular(const Tienda<T>& t, int base) {
  return t.tarifa.precio(base);
}
}  // namespace plantillas

// Forma 5: un std::variant con las tres tarifas posibles.
namespace variantes {
struct Normal {
  int precio(int base) const { return base; }
};
struct Rebajas {
  int porcentaje;
  int precio(int base) const { return con_rebaja(base, porcentaje); }
};
struct Tramos {
  int limite, bajo, alto, minimo, maximo;
  int precio(int base) const { return por_tramos(base, limite, bajo, alto, minimo, maximo); }
};
struct Tienda {
  std::variant<Normal, Rebajas, Tramos> tarifa;
};
Tienda tienda;

__attribute__((noinline)) void cambiar(Tienda& t, int cual) {
  if (cual == 0) t.tarifa = Normal{};
  else if (cual == 1) t.tarifa = Rebajas{REBAJA};
  else t.tarifa = Tramos{LIMITE, BAJO, ALTO, MINIMO, MAXIMO};
}
__attribute__((noinline)) int calcular(const Tienda& t, int base) {
  return std::visit([base](const auto& tarifa) { return tarifa.precio(base); }, t.tarifa);
}
}  // namespace variantes

contraste::Linea lineas[4096];

}  // namespace

int main(int argc, char** argv) {
  if (argc < 2) return 2;
  const char* forma = argv[1];
  const int cuantas = contraste::leer_guion(lineas, 4096);
  int plantilla = 0;
  for (int i = 0; i < cuantas; ++i) {
    const contraste::Linea& linea = lineas[i];
    const int argumento = linea.argumentos[0];
    long resultado = 0;
    if (std::strcmp(forma, "virtual") == 0) {
      if (linea.orden == 'c') {
        marca_inicio(i);
        virtuales::cambiar(virtuales::tienda, argumento);
        marca_fin(i);
      } else {
        marca_inicio(i);
        resultado = virtuales::calcular(virtuales::tienda, argumento);
        marca_fin(i);
      }
    } else if (std::strcmp(forma, "puntero") == 0) {
      if (linea.orden == 'c') {
        marca_inicio(i);
        punteros::cambiar(punteros::tienda, argumento);
        marca_fin(i);
      } else {
        marca_inicio(i);
        resultado = punteros::calcular(punteros::tienda, argumento);
        marca_fin(i);
      }
    } else if (std::strcmp(forma, "function") == 0) {
      if (linea.orden == 'c') {
        marca_inicio(i);
        funciones::cambiar(funciones::tienda, argumento);
        marca_fin(i);
      } else {
        marca_inicio(i);
        resultado = funciones::calcular(funciones::tienda, argumento);
        marca_fin(i);
      }
    } else if (std::strcmp(forma, "plantilla") == 0) {
      // En esta forma no hay nada que cambiar mientras el programa corre: «c» solo elige cuál de los
      // tres programas posibles se está ejecutando.
      if (linea.orden == 'c') {
        plantilla = argumento;
        marca_inicio(i);
        marca_fin(i);
      } else if (plantilla == 0) {
        marca_inicio(i);
        resultado = plantillas::calcular(plantillas::tienda_normal, argumento);
        marca_fin(i);
      } else if (plantilla == 1) {
        marca_inicio(i);
        resultado = plantillas::calcular(plantillas::tienda_rebajas, argumento);
        marca_fin(i);
      } else {
        marca_inicio(i);
        resultado = plantillas::calcular(plantillas::tienda_tramos, argumento);
        marca_fin(i);
      }
    } else if (std::strcmp(forma, "variante") == 0) {
      if (linea.orden == 'c') {
        marca_inicio(i);
        variantes::cambiar(variantes::tienda, argumento);
        marca_fin(i);
      } else {
        marca_inicio(i);
        resultado = variantes::calcular(variantes::tienda, argumento);
        marca_fin(i);
      }
    } else {
      return 2;
    }
    if (linea.orden == 'p') contraste::anotar_resultado(i, resultado);
  }
  contraste::volcar_y_salir();
}
