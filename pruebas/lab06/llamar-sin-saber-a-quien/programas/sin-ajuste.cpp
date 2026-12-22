// La escena `ajuste-de-this`, de verdad: las mismas tres figuras, sumadas con su tabla y con otra que lleva
// derecha a la función. Al final, lo que pasa si quien se salta la corrección es un `reinterpret_cast`.
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <vector>

static const char* donde = "area";
struct Forma { virtual ~Forma() = default; virtual double area() const = 0; };
struct Nombrado { long id = 0; virtual ~Nombrado() = default; virtual long codigo() const { donde = "codigo"; return id; } };
struct Circulo : Nombrado, Forma { double r; Circulo(double a) : r(a) {} double area() const override; };
struct Rectangulo : Nombrado, Forma { double ancho, alto; Rectangulo(double a, double b) : ancho(a), alto(b) {} double area() const override; };
[[gnu::noinline]] double Circulo::area() const { return 3.141592653589793 * r * r; }
[[gnu::noinline]] double Rectangulo::area() const { return ancho * alto; }
[[gnu::noinline]] double sumar(const std::vector<Forma*>& lista) { double s = 0; for (const Forma* f : lista) s += f->area(); return s; }

int main() {
  std::vector<Forma*> lista; lista.reserve(3);
  auto* uno = new Circulo(1); auto* dos = new Rectangulo(2, 3); auto* tres = new Circulo(2);
  lista = {uno, dos, tres};
  double con = sumar(lista);
  static uintptr_t copias[3][5];
  Nombrado* figuras[] = {uno, dos, tres};
  for (int i = 0; i < 3; i++) {
    auto** segunda = (uintptr_t**)((char*)figuras[i] + 16);
    const uintptr_t* primera = *(uintptr_t**)figuras[i];
    std::memcpy(copias[i], *segunda - 2, sizeof copias[i]);
    copias[i][4] = primera[3];  // `area` sin corregir: en la primera tabla va detrás de `codigo`
    *segunda = copias[i] + 2;
  }
  double sin = sumar(lista);
  reinterpret_cast<Forma*>(new Circulo(3))->area();
  std::printf("%.17g %.17g %s\n", con, sin, donde);
}
