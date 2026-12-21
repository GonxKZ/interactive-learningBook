// El asignador que cuenta, las marcas y la entrada y salida de los programas de contraste.
//
// Se compila sin información de depuración a propósito: `rastrear.py` solo cuenta las instrucciones
// que la tienen, que son las del programa del patrón y las plantillas que este instancia. Lo de aquí,
// como `malloc`, no cuenta.
//
// Todo se apunta en orden en una sola lista y se vuelca al final, también si el programa se cae: un
// manejador de señales escribe lo que haya y la operación en la que cayó.
#include "comun.hpp"

#include <malloc.h>
#include <signal.h>
#include <unistd.h>

#include <cstddef>
#include <cstdlib>
#include <initializer_list>
#include <new>

namespace {

enum class Tipo : char { Resultado, Reserva, Libera, Caida, SinFin };

struct Apunte {
  Tipo tipo;
  int operacion;
  long a;
  long b;
  const void* direccion;
};

constexpr int MAXIMO_DE_APUNTES = 1 << 16;

Apunte apuntes[MAXIMO_DE_APUNTES];
int cuantos_apuntes = 0;
volatile int operacion_actual = -1;

void apuntar(Tipo tipo, int operacion, long a, long b, const void* direccion) {
  if (cuantos_apuntes == MAXIMO_DE_APUNTES) std::abort();
  apuntes[cuantos_apuntes++] = {tipo, operacion, a, b, direccion};
}

void* reservar(std::size_t pedidos) {
  void* direccion = std::malloc(pedidos == 0 ? 1 : pedidos);
  if (direccion == nullptr) throw std::bad_alloc();
  apuntar(Tipo::Reserva, operacion_actual, static_cast<long>(pedidos), static_cast<long>(malloc_usable_size(direccion)),
          direccion);
  return direccion;
}

void liberar(void* direccion) noexcept {
  if (direccion == nullptr) return;
  apuntar(Tipo::Libera, operacion_actual, 0, 0, direccion);
  std::free(direccion);
}

// Salida sin reservar memoria: un búfer fijo y write.
char salida[1 << 22];
int escritos = 0;

void escribir(const char* texto) {
  while (*texto != '\0') salida[escritos++] = *texto++;
}

void escribir_numero(long numero) {
  char cifras[24];
  int cuantas = 0;
  const bool negativo = numero < 0;
  unsigned long resto = negativo ? 0UL - static_cast<unsigned long>(numero) : static_cast<unsigned long>(numero);
  do {
    cifras[cuantas++] = static_cast<char>('0' + resto % 10);
    resto /= 10;
  } while (resto != 0);
  if (negativo) salida[escritos++] = '-';
  while (cuantas > 0) salida[escritos++] = cifras[--cuantas];
}

void escribir_hexadecimal(const void* direccion) {
  const char* cifras = "0123456789abcdef";
  auto valor = reinterpret_cast<unsigned long>(direccion);
  char texto[17];
  for (int posicion = 15; posicion >= 0; --posicion) {
    texto[posicion] = cifras[valor & 0xf];
    valor >>= 4;
  }
  texto[16] = '\0';
  escribir(texto);
}

[[noreturn]] void volcar() {
  for (int posicion = 0; posicion < cuantos_apuntes; ++posicion) {
    const Apunte& apunte = apuntes[posicion];
    switch (apunte.tipo) {
      case Tipo::Resultado: escribir("resultado "); break;
      case Tipo::Reserva: escribir("reserva "); break;
      case Tipo::Libera: escribir("libera "); break;
      case Tipo::Caida: escribir("caida "); break;
      case Tipo::SinFin: escribir("sin-fin "); break;
    }
    escribir_numero(apunte.operacion);
    if (apunte.tipo == Tipo::Resultado || apunte.tipo == Tipo::Caida) {
      escribir(" ");
      escribir_numero(apunte.a);
    } else if (apunte.tipo == Tipo::Reserva) {
      escribir(" ");
      escribir_numero(apunte.a);
      escribir(" ");
      escribir_numero(apunte.b);
    }
    if (apunte.tipo == Tipo::Reserva || apunte.tipo == Tipo::Libera) {
      escribir(" ");
      escribir_hexadecimal(apunte.direccion);
    }
    escribir("\n");
  }
  for (int enviados = 0; enviados < escritos;) {
    const long trozo = write(1, salida + enviados, static_cast<unsigned long>(escritos - enviados));
    if (trozo <= 0) _exit(3);
    enviados += static_cast<int>(trozo);
  }
  _exit(0);
}

void al_caer(int senal) {
  apuntar(Tipo::Caida, operacion_actual, senal, 0, nullptr);
  volcar();
}

char pila_de_senales[1 << 16];

__attribute__((constructor)) void preparar_senales() {
  stack_t pila{};
  pila.ss_sp = pila_de_senales;
  pila.ss_size = sizeof pila_de_senales;
  sigaltstack(&pila, nullptr);
  struct sigaction accion{};
  accion.sa_handler = al_caer;
  accion.sa_flags = SA_ONSTACK;
  for (const int senal : {SIGSEGV, SIGBUS, SIGILL, SIGFPE}) sigaction(senal, &accion, nullptr);
}

}  // namespace

extern "C" {
__attribute__((noinline)) void marca_inicio(int operacion) {
  operacion_actual = operacion;
  asm volatile("" ::: "memory");
}

__attribute__((noinline)) void marca_fin(int operacion) {
  operacion_actual = -1 - operacion;
  asm volatile("" ::: "memory");
}
}

void* operator new(std::size_t pedidos) { return reservar(pedidos); }
void* operator new[](std::size_t pedidos) { return reservar(pedidos); }
void* operator new(std::size_t pedidos, const std::nothrow_t&) noexcept {
  try {
    return reservar(pedidos);
  } catch (...) {
    return nullptr;
  }
}
void operator delete(void* direccion) noexcept { liberar(direccion); }
void operator delete[](void* direccion) noexcept { liberar(direccion); }
void operator delete(void* direccion, std::size_t) noexcept { liberar(direccion); }
void operator delete[](void* direccion, std::size_t) noexcept { liberar(direccion); }

namespace contraste {

namespace {
char entrada[1 << 20];
}

int leer_guion(Linea* lineas, int maximo) {
  long leidos = 0;
  for (long trozo = 1; trozo > 0 && leidos < static_cast<long>(sizeof entrada) - 1; leidos += trozo) {
    trozo = read(0, entrada + leidos, sizeof entrada - 1 - static_cast<unsigned long>(leidos));
    if (trozo < 0) std::abort();
  }
  entrada[leidos] = '\0';
  int cuantas = 0;
  const char* cursor = entrada;
  while (*cursor != '\0' && cuantas < maximo) {
    while (*cursor == ' ' || *cursor == '\n') ++cursor;
    if (*cursor == '\0') break;
    Linea& linea = lineas[cuantas++];
    linea.orden = *cursor++;
    linea.cuantos = 0;
    while (*cursor != '\n' && *cursor != '\0') {
      while (*cursor == ' ') ++cursor;
      if (*cursor == '\n' || *cursor == '\0') break;
      bool negativo = false;
      if (*cursor == '-') {
        negativo = true;
        ++cursor;
      }
      int numero = 0;
      while (*cursor >= '0' && *cursor <= '9') numero = numero * 10 + (*cursor++ - '0');
      if (linea.cuantos < MAXIMO_DE_ARGUMENTOS) linea.argumentos[linea.cuantos++] = negativo ? -numero : numero;
    }
  }
  return cuantas;
}

void anotar(long valor) { apuntar(Tipo::Resultado, operacion_actual, valor, 0, nullptr); }

void anotar_resultado(int operacion, long valor) { apuntar(Tipo::Resultado, operacion, valor, 0, nullptr); }

void cortar_sin_fin() {
  apuntar(Tipo::SinFin, operacion_actual, 0, 0, nullptr);
  volcar();
}

void volcar_y_salir() { volcar(); }

}  // namespace contraste
