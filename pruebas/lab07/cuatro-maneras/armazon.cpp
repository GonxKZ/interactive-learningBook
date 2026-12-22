// Lo que rodea a los programas de C++: la clase `Nodo`, el registro de lo que pasa y un proceso por programa.
// El generador sustituye IZQ, DER y PROGRAMAS.
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <new>
#include <sys/wait.h>
#include <unistd.h>
#include <sanitizer/asan_interface.h>
#include <sanitizer/lsan_interface.h>

static void anotar(const char *que, const char *nombre = "") {
  char linea[64];
  int largo = snprintf(linea, sizeof linea, "%s%s", que, nombre);
  if (write(1, linea, largo) < 0) _exit(9);
}

// Direcciones de los nodos, del revés para que LeakSanitizer no las tome por punteros que los sujetan.
struct Apunte { uintptr_t alreves; const char *nombre; };
static Apunte apuntes[256];
static int cuantos = 0;
struct Peticion { uintptr_t alreves; size_t bytes; };
static Peticion peticiones[1024];
static int pedidas = 0;

void *operator new(size_t bytes) {
  void *bloque = malloc(bytes);
  peticiones[pedidas++] = {~reinterpret_cast<uintptr_t>(bloque), bytes};
  return bloque;
}

static const char *nodoEn(uintptr_t desde, size_t bytes) {
  for (int uno = 0; uno < cuantos; uno++) {
    uintptr_t suya = ~apuntes[uno].alreves;
    if (apuntes[uno].nombre && suya >= desde && suya < desde + bytes) return apuntes[uno].nombre;
  }
  return nullptr;
}

static void olvidar(const char *nombre) {
  for (int uno = 0; uno < cuantos; uno++)
    if (apuntes[uno].nombre == nombre) apuntes[uno].nombre = nullptr;
}

void operator delete(void *bloque) noexcept {
  if (!bloque) return;
  uintptr_t desde = reinterpret_cast<uintptr_t>(bloque);
  for (int una = 0; una < pedidas; una++) {
    if (~peticiones[una].alreves != desde || peticiones[una].bytes == 0) continue;
    const char *nombre = nodoEn(desde, peticiones[una].bytes);
    if (nombre) { anotar("-", nombre); olvidar(nombre); }
    else anotar("*");
    peticiones[una].bytes = 0;
  }
  free(bloque);
}
void operator delete(void *bloque, size_t) noexcept { operator delete(bloque); }

struct Nodo;
// Las clases base se destruyen las últimas: desde aquí, tocar el nodo es un error aunque un `weak_ptr` retenga la memoria.
struct Tumba { ~Tumba(); };
struct Nodo : Tumba {
  const char *nombre;
  IZQ izq;
  DER der;
  explicit Nodo(const char *suyo) : nombre(suyo) { apuntes[cuantos++] = {~reinterpret_cast<uintptr_t>(this), suyo}; }
  ~Nodo() { anotar("~", nombre); }
};
Tumba::~Tumba() { ASAN_POISON_MEMORY_REGION(this, sizeof(Nodo)); }

static void usar(const Nodo *nodo) { if (nodo) anotar("=", nodo->nombre); }
static void paso() { anotar("|"); }
static void cuenta(const std::shared_ptr<Nodo> &puntero) {
  char numero[24];
  snprintf(numero, sizeof numero, "%ld", puntero.use_count());
  anotar("#", numero);
}

PROGRAMAS

int main() {
  for (int uno = 0; uno < TOTAL; uno++) {
    anotar("\n@");
    pid_t hijo = fork();
    if (hijo == 0) {
      dup2(1, 2);
      programas[uno]();
      paso();
      int fugas = __lsan_do_recoverable_leak_check();
      anotar(fugas ? "\n$F" : "\n$");
      for (int otro = 0; otro < cuantos; otro++) if (apuntes[otro].nombre) anotar(" ", apuntes[otro].nombre);
      _exit(0);
    }
    int salida = 0;
    waitpid(hijo, &salida, 0);
    if (salida != 0) anotar("\n!");
  }
  _exit(0);
}
