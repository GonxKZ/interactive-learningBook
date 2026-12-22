// La lista de figuras en C++. Se compila una vez por variante:
//   FAMILIA      0 solo Forma · 1 Forma y Nombrado · 2 Nombrado y Forma
//   OPERACIONES  de 1 a 4
//   MODO         0 virtual · 1 una lista de punteros para cada tipo · 2 una lista de valores para cada tipo
//                3 una lista de `std::function`
// Lee las figuras y unas preguntas («bloque desplazamiento bytes») y contesta con lo que hay en la memoria.
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <dlfcn.h>
#include <functional>
#include <malloc.h>
#include <new>
#include <unistd.h>
#include <vector>

#if OPERACIONES > 1
#define SI_2(x) x
#else
#define SI_2(x)
#endif
#if OPERACIONES > 2
#define SI_3(x) x
#else
#define SI_3(x)
#endif
#if OPERACIONES > 3
#define SI_4(x) x
#else
#define SI_4(x)
#endif

#if MODO >= 2
#define V
#define BASES
#if FAMILIA == 0
#define PROPIO
#else
#define PROPIO long id;
#endif
#else
#define V virtual
#define PROPIO
struct Forma {
  virtual ~Forma() = default;
  virtual double area() const = 0;
  SI_2(virtual double perimetro() const = 0;) SI_3(virtual double nombre() const = 0;) SI_4(virtual double dibujar() const = 0;)
};
struct Nombrado { long id = 0; virtual ~Nombrado() = default; virtual long codigo() const { return id; } };
#if FAMILIA == 0
#define BASES : Forma
#elif FAMILIA == 1
#define BASES : Forma, Nombrado
#else
#define BASES : Nombrado, Forma
#endif
#endif

#if MODO == 1
#define CERRADA final
#else
#define CERRADA
#endif
#define OTRAS(k) SI_2(V double perimetro() const { return k + 1; }) SI_3(V double nombre() const { return k + 2; }) SI_4(V double dibujar() const { return k + 3; })
struct Circulo CERRADA BASES { PROPIO double r; Circulo(double a, double) : r(a) {} V double area() const; OTRAS(10) };
struct Rectangulo CERRADA BASES { PROPIO double ancho, alto; Rectangulo(double a, double b) : ancho(a), alto(b) {} V double area() const; OTRAS(20) };
struct Triangulo CERRADA BASES { PROPIO double base, altura; Triangulo(double a, double b) : base(a), altura(b) {} V double area() const; OTRAS(30) };
#if MODO == 0
#define NO_INSERTAR [[gnu::noinline]]
#else
#define NO_INSERTAR inline
#endif
NO_INSERTAR double Circulo::area() const { return 3.141592653589793 * r * r; }
NO_INSERTAR double Rectangulo::area() const { return ancho * alto; }
NO_INSERTAR double Triangulo::area() const { return base * altura / 2; }

// Los bucles que desensambla `desensamblar.ts`.
#if MODO == 0
double sumar(const std::vector<Forma*>& lista) { double s = 0; for (const Forma* f : lista) s += f->area(); return s; }
#elif MODO == 1
double sumar(const std::vector<Circulo*>& lista) { double s = 0; for (const Circulo* f : lista) s += f->area(); return s; }
double sumar(const std::vector<Rectangulo*>& lista) { double s = 0; for (const Rectangulo* f : lista) s += f->area(); return s; }
double sumar(const std::vector<Triangulo*>& lista) { double s = 0; for (const Triangulo* f : lista) s += f->area(); return s; }
#elif MODO == 3
template <class F> struct Llamar { F figura; double operator()() const { return figura.area(); } };
double sumar(const std::vector<std::function<double()>>& lista) { double s = 0; for (const auto& f : lista) s += f(); return s; }
#else
template <class F> double sumar(const std::vector<F>& lista) { double s = 0; for (const F& f : lista) s += f.area(); return s; }
template double sumar(const std::vector<Circulo>&); template double sumar(const std::vector<Rectangulo>&); template double sumar(const std::vector<Triangulo>&);
#endif

struct Sitio { char nombre[40]; uintptr_t direccion; };
static Sitio sitios[80];
static int cuantos;
static void apuntar(const char* nombre, const void* direccion) { strncpy(sitios[cuantos].nombre, nombre, 39); sitios[cuantos++].direccion = (uintptr_t)direccion; }
static char entrada[1 << 16], salida[1 << 16];

template <class T> static T* crear([[maybe_unused]] long numero, double a, double b) {
  T* objeto = new T(a, b);
#if FAMILIA > 0
  objeto->id = numero;
#endif
  return objeto;
}

int main() {
  for (ssize_t leido, total = 0; (leido = read(0, entrada + total, sizeof entrada - 1 - total)) > 0; total += leido);
  setvbuf(stdout, salida, _IOFBF, sizeof salida);
  char* cursor = entrada;
  int n = strtol(cursor, &cursor, 10);
  static int tipo[32]; static double a[32], b[32];
  int de[3] = {};
  for (int i = 0; i < n; i++) { tipo[i] = strtol(cursor, &cursor, 10); a[i] = strtod(cursor, &cursor); b[i] = strtod(cursor, &cursor); de[tipo[i]]++; }

  static char nombres[32][12];
#if MODO == 0
  std::vector<Forma*> lista; lista.reserve(n);
  apuntar("lista", lista.data());
#elif MODO == 3
  std::vector<std::function<double()>> lista; lista.reserve(n);
  apuntar("lista", lista.data());
#else
#if MODO == 1
  std::vector<Circulo*> circulos; std::vector<Rectangulo*> rectangulos; std::vector<Triangulo*> triangulos;
#else
  std::vector<Circulo> circulos; std::vector<Rectangulo> rectangulos; std::vector<Triangulo> triangulos;
#endif
  for (int i = 0; i < n; i++) {
    if (tipo[i] == 0 && !circulos.capacity()) { circulos.reserve(de[0]); apuntar("lista-circulo", circulos.data()); }
    if (tipo[i] == 1 && !rectangulos.capacity()) { rectangulos.reserve(de[1]); apuntar("lista-rectangulo", rectangulos.data()); }
    if (tipo[i] == 2 && !triangulos.capacity()) { triangulos.reserve(de[2]); apuntar("lista-triangulo", triangulos.data()); }
  }
#endif
  for (int i = 0; i < n; i++) {
    void* objeto = nullptr;
#if MODO == 0
#define PONER(T, lista_) { T* o = crear<T>(i + 1, a[i], b[i]); objeto = o; lista.push_back(o); }
#elif MODO == 1
#define PONER(T, lista_) { T* o = crear<T>(i + 1, a[i], b[i]); objeto = o; lista_.push_back(o); }
#elif MODO == 3
#if FAMILIA == 0
#define NUMERAR
#else
#define NUMERAR figura.id = i + 1;
#endif
// Si la figura cabe en dieciséis bytes va dentro; si no, dentro va su dirección.
#define PONER(T, lista_) { T figura(a[i], b[i]); NUMERAR lista.emplace_back(Llamar<T>{figura}); objeto = &lista.back(); if (sizeof(T) > 16) std::memcpy(&objeto, objeto, 8); }
#elif FAMILIA == 0
#define PONER(T, lista_) { lista_.emplace_back(a[i], b[i]); objeto = &lista_.back(); }
#else
#define PONER(T, lista_) { lista_.emplace_back(a[i], b[i]); lista_.back().id = i + 1; objeto = &lista_.back(); }
#endif
    if (tipo[i] == 0) PONER(Circulo, circulos) else if (tipo[i] == 1) PONER(Rectangulo, rectangulos) else PONER(Triangulo, triangulos)
    snprintf(nombres[i], sizeof nombres[i], "objeto-%d", i + 1); apuntar(nombres[i], objeto);
#if MODO < 2
    static const char* TABLAS[] = {"tabla-circulo", "tabla-rectangulo", "tabla-triangulo"};
    apuntar(TABLAS[tipo[i]], *(char**)objeto - 16);
#endif
  }
  // Detrás del último trozo pedido empieza lo que queda del montón.
#if MODO < 2
  for (int i = 0; i < cuantos; i++) if (!strncmp(sitios[i].nombre, "objeto-", 7)) sitios[79].direccion = sitios[i].direccion;
  if (n > 0) apuntar("resto", (char*)sitios[79].direccion + malloc_usable_size((void*)sitios[79].direccion) + 8);
#endif

  for (int i = 0; i < cuantos; i++) printf("%s %lu\n", sitios[i].nombre, sitios[i].direccion);
  puts("-");
  char bloque[40]; long donde; int bytes, avance;
  while (sscanf(cursor, "%39s %ld %d%n", bloque, &donde, &bytes, &avance) == 3) {
    cursor += avance;
    uint64_t valor = 0;
    for (int i = 0; i < cuantos; i++) if (!strcmp(sitios[i].nombre, bloque)) { memcpy(&valor, (char*)sitios[i].direccion + donde, bytes); break; }
    Dl_info info;
    if (valor > 0x100000 && dladdr((void*)valor, &info) && info.dli_sname) printf("%lu %s %lu\n", valor, info.dli_sname, valor - (uintptr_t)info.dli_saddr);
    else printf("%lu\n", valor);
  }
}
