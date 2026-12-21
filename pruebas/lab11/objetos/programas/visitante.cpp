// Visitor sobre un árbol de expresiones que se construye como en una calculadora de pila.
//
// Guion:
//   «n v»  apila un número
//   «s»    junta los dos de arriba en una suma
//   «x»    junta los dos de arriba en un producto
//   «v»    calcula el valor del árbol de arriba
//   «c»    cuenta los nodos del árbol de arriba
//   «d»    destruye el árbol de arriba
// El resultado de «v» y de «c» es el número calculado.
// Forma: virtual (doble despacho, como en los patrones de diseño) o variante (std::variant y
// std::visit).
#include <cstring>
#include <memory>
#include <variant>

#include "comun.hpp"

namespace {

constexpr int ALTURA_MAXIMA = 8;

namespace virtuales {
struct Numero;
struct Suma;
struct Producto;
struct Visitante {
  virtual void visitar(const Numero& n) = 0;
  virtual void visitar(const Suma& s) = 0;
  virtual void visitar(const Producto& p) = 0;
  virtual ~Visitante() = default;
};
struct Nodo {
  virtual void aceptar(Visitante& v) const = 0;
  virtual ~Nodo() = default;
};
struct Numero final : Nodo {
  int valor;
  explicit Numero(int v) : valor(v) {}
  void aceptar(Visitante& v) const override { v.visitar(*this); }
};
struct Suma final : Nodo {
  std::unique_ptr<Nodo> a, b;
  Suma(std::unique_ptr<Nodo> x, std::unique_ptr<Nodo> y) : a(std::move(x)), b(std::move(y)) {}
  void aceptar(Visitante& v) const override { v.visitar(*this); }
};
struct Producto final : Nodo {
  std::unique_ptr<Nodo> a, b;
  Producto(std::unique_ptr<Nodo> x, std::unique_ptr<Nodo> y) : a(std::move(x)), b(std::move(y)) {}
  void aceptar(Visitante& v) const override { v.visitar(*this); }
};
struct Calcular final : Visitante {
  long resultado = 0;
  void visitar(const Numero& n) override { resultado = n.valor; }
  void visitar(const Suma& s) override {
    s.a->aceptar(*this);
    const long izquierda = resultado;
    s.b->aceptar(*this);
    resultado = izquierda + resultado;
  }
  void visitar(const Producto& p) override {
    p.a->aceptar(*this);
    const long izquierda = resultado;
    p.b->aceptar(*this);
    resultado = izquierda * resultado;
  }
};
struct Contar final : Visitante {
  long nodos = 0;
  void visitar(const Numero&) override { ++nodos; }
  void visitar(const Suma& s) override {
    ++nodos;
    s.a->aceptar(*this);
    s.b->aceptar(*this);
  }
  void visitar(const Producto& p) override {
    ++nodos;
    p.a->aceptar(*this);
    p.b->aceptar(*this);
  }
};

std::unique_ptr<Nodo> pila[ALTURA_MAXIMA];
int altura = 0;
Calcular calcular;
Contar contar;

__attribute__((noinline)) void numero(int v) { pila[altura++] = std::make_unique<Numero>(v); }
__attribute__((noinline)) void sumar() {
  auto b = std::move(pila[--altura]);
  auto a = std::move(pila[--altura]);
  pila[altura++] = std::make_unique<Suma>(std::move(a), std::move(b));
}
__attribute__((noinline)) void multiplicar() {
  auto b = std::move(pila[--altura]);
  auto a = std::move(pila[--altura]);
  pila[altura++] = std::make_unique<Producto>(std::move(a), std::move(b));
}
__attribute__((noinline)) long valor() {
  pila[altura - 1]->aceptar(calcular);
  return calcular.resultado;
}
__attribute__((noinline)) long nodos() {
  contar.nodos = 0;
  pila[altura - 1]->aceptar(contar);
  return contar.nodos;
}
__attribute__((noinline)) void destruir() { pila[--altura].reset(); }
}  // namespace virtuales

namespace variantes {
struct Nodo;
struct Numero {
  int valor;
};
struct Suma {
  std::unique_ptr<Nodo> a, b;
};
struct Producto {
  std::unique_ptr<Nodo> a, b;
};
struct Nodo {
  std::variant<Numero, Suma, Producto> que;
};

long calcular(const Nodo& nodo) {
  return std::visit(
      [](const auto& n) -> long {
        using T = std::decay_t<decltype(n)>;
        if constexpr (std::is_same_v<T, Numero>) return n.valor;
        else if constexpr (std::is_same_v<T, Suma>) return calcular(*n.a) + calcular(*n.b);
        else return calcular(*n.a) * calcular(*n.b);
      },
      nodo.que);
}
long contar(const Nodo& nodo) {
  return std::visit(
      [](const auto& n) -> long {
        using T = std::decay_t<decltype(n)>;
        if constexpr (std::is_same_v<T, Numero>) return 1;
        else return 1 + contar(*n.a) + contar(*n.b);
      },
      nodo.que);
}

std::unique_ptr<Nodo> pila[ALTURA_MAXIMA];
int altura = 0;

__attribute__((noinline)) void numero(int v) { pila[altura++] = std::make_unique<Nodo>(Nodo{Numero{v}}); }
__attribute__((noinline)) void sumar() {
  auto b = std::move(pila[--altura]);
  auto a = std::move(pila[--altura]);
  pila[altura++] = std::make_unique<Nodo>(Nodo{Suma{std::move(a), std::move(b)}});
}
__attribute__((noinline)) void multiplicar() {
  auto b = std::move(pila[--altura]);
  auto a = std::move(pila[--altura]);
  pila[altura++] = std::make_unique<Nodo>(Nodo{Producto{std::move(a), std::move(b)}});
}
__attribute__((noinline)) long valor() { return calcular(*pila[altura - 1]); }
__attribute__((noinline)) long nodos() { return contar(*pila[altura - 1]); }
__attribute__((noinline)) void destruir() { pila[--altura].reset(); }
}  // namespace variantes

contraste::Linea lineas[4096];

template <void (*NUMERO)(int), void (*SUMAR)(), void (*MULTIPLICAR)(), long (*VALOR)(), long (*NODOS)(),
          void (*DESTRUIR)()>
void correr(int cuantas) {
  for (int i = 0; i < cuantas; ++i) {
    const contraste::Linea& linea = lineas[i];
    long resultado = 0;
    switch (linea.orden) {
      case 'n':
        marca_inicio(i);
        NUMERO(linea.argumentos[0]);
        marca_fin(i);
        break;
      case 's':
        marca_inicio(i);
        SUMAR();
        marca_fin(i);
        break;
      case 'x':
        marca_inicio(i);
        MULTIPLICAR();
        marca_fin(i);
        break;
      case 'v':
        marca_inicio(i);
        resultado = VALOR();
        marca_fin(i);
        contraste::anotar_resultado(i, resultado);
        break;
      case 'c':
        marca_inicio(i);
        resultado = NODOS();
        marca_fin(i);
        contraste::anotar_resultado(i, resultado);
        break;
      case 'd':
        marca_inicio(i);
        DESTRUIR();
        marca_fin(i);
        break;
      default:
        return;
    }
  }
}

}  // namespace

int main(int argc, char** argv) {
  if (argc < 2) return 2;
  const char* forma = argv[1];
  const int cuantas = contraste::leer_guion(lineas, 4096);
  if (std::strcmp(forma, "virtual") == 0)
    correr<virtuales::numero, virtuales::sumar, virtuales::multiplicar, virtuales::valor, virtuales::nodos,
           virtuales::destruir>(cuantas);
  else if (std::strcmp(forma, "variante") == 0)
    correr<variantes::numero, variantes::sumar, variantes::multiplicar, variantes::valor, variantes::nodos,
           variantes::destruir>(cuantas);
  else
    return 2;
  contraste::volcar_y_salir();
}
