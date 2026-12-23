// Lo que da por hecho el código que enseña la mesa `lab09/sin-cerrojos`: qué es un nodo, qué hace `cas` y
// cómo espera cada manera de liberar. Es lo más corto que funciona, con un `mutex` en lo que no se enseña.
#pragma once
#include <algorithm>
#include <array>
#include <atomic>
#include <barrier>
#include <cstdio>
#include <mutex>
#include <new>
#include <thread>
#include <type_traits>
#include <vector>

constexpr int HILOS = 4;
constexpr long vacia = -1;
static thread_local int yo = 0;

// Como `compare_exchange_strong`: si falla, deja en `esperado` lo que ha encontrado.
template <class T>
bool cas(std::atomic<T>& donde, T& esperado, std::type_identity_t<T> nuevo) {
  return donde.compare_exchange_strong(esperado, nuevo);
}

namespace con_direcciones {
struct nodo {
  std::atomic<long> valor;
  std::atomic<nodo*> sig{nullptr};
};
using puntero = nodo*;
}  // namespace con_direcciones

namespace con_contador {
struct nodo;
struct puntero {
  nodo* p = nullptr;
  unsigned long n = 0;
  bool operator==(const puntero&) const = default;
};
static thread_local unsigned long cuentaQueHabia = 0;
struct siguiente : std::atomic<puntero> {
  siguiente() { store({nullptr, cuentaQueHabia}); }
  void operator=(nodo* p) { store({p, load().n}); }
};
struct nodo {
  std::atomic<long> valor;
  siguiente sig;
  static void* operator new(std::size_t);
};
struct Cajon {
  static std::vector<nodo*>& suyo() { static thread_local std::vector<nodo*> guardados; return guardados; }
  void push(nodo* n) { suyo().push_back(n); }
};
static Cajon cajon;
inline void* nodo::operator new(std::size_t cuanto) {
  cuentaQueHabia = 0;
  if (Cajon::suyo().empty()) return ::operator new(cuanto);
  nodo* usado = Cajon::suyo().back();
  Cajon::suyo().pop_back();
  cuentaQueHabia = usado->sig.load().n;
  return usado;
}
}  // namespace con_contador

static std::mutex llave;

namespace con_peligro {
using namespace con_direcciones;
static std::array<std::atomic<nodo*>, HILOS> peligro{}, peligro2{};
static std::vector<nodo*> retirados;
inline void retirar(nodo* n) {
  std::lock_guard cerrada(llave);
  retirados.push_back(n);
  std::erase_if(retirados, [](nodo* uno) {
    for (int h = 0; h < HILOS; ++h) if (peligro[h].load() == uno || peligro2[h].load() == uno) return false;
    delete uno;
    return true;
  });
}
}  // namespace con_peligro

namespace con_epocas {
using namespace con_direcciones;
struct Retirado { nodo* n; long epoca; };
static std::atomic<long> epoca{1};
static std::array<std::atomic<long>, HILOS> dentro{};  // 0 si está fuera
static std::vector<Retirado> retirados;
inline void entrar(long e) { dentro[yo] = e; }
inline void salir() { dentro[yo] = 0; }
inline void retirar(nodo* n, long e) {
  std::lock_guard cerrada(llave);
  retirados.push_back({n, e});
  const long ahora = epoca.load();
  if (std::ranges::all_of(dentro, [&](auto& una) { const long suya = una.load(); return suya == 0 || suya == ahora; })) epoca.store(ahora + 1);
  std::erase_if(retirados, [](const Retirado& uno) {
    if (uno.epoca + 2 > epoca.load()) return false;
    delete uno.n;
    return true;
  });
}
}  // namespace con_epocas

namespace con_rcu {
using namespace con_direcciones;
struct Retirado { nodo* n; std::array<long, HILOS> lectores; };
static std::array<std::atomic<long>, HILOS> lecturas{};  // impar mientras el hilo está dentro
static std::vector<Retirado> retirados;
inline void rcu_read_lock() { lecturas[yo].fetch_add(1); }
inline void rcu_read_unlock() { lecturas[yo].fetch_add(1); }
inline void call_rcu(nodo* n) {
  std::lock_guard cerrada(llave);
  Retirado nuevo{n, {}};
  for (int h = 0; h < HILOS; ++h) nuevo.lectores[h] = lecturas[h].load();
  retirados.push_back(nuevo);
  std::erase_if(retirados, [](const Retirado& uno) {
    for (int h = 0; h < HILOS; ++h) if (uno.lectores[h] % 2 == 1 && lecturas[h].load() == uno.lectores[h]) return false;
    delete uno.n;
    return true;
  });
}
}  // namespace con_rcu

// Mete tres y saca cuatro, sin que nadie moleste. `alReves` es el orden de una pila.
template <class Estructura>
bool deUnoEnUno(bool alReves) {
  auto* e = new Estructura;
  for (long v : {1, 2, 3}) e->meter(v);
  std::array<long, 4> salen{};
  for (long& v : salen) v = e->sacar();
  return salen == (alReves ? std::array<long, 4>{3, 2, 1, vacia} : std::array<long, 4>{1, 2, 3, vacia});
}

// Cuatro hilos meten y sacan a la vez. Devuelve cuántos valores no han salido una vez y solo una.
template <class Estructura>
long todosALaVez(long vueltas) {
  auto* e = new Estructura;
  std::vector<std::atomic<int>> visto(static_cast<std::size_t>(vueltas) * HILOS);
  std::barrier salida(HILOS);
  std::vector<std::thread> hilos;
  for (int h = 0; h < HILOS; ++h) hilos.emplace_back([&, h] {
    yo = h;
    salida.arrive_and_wait();
    for (long i = 0; i < vueltas; ++i) {
      e->meter(i * HILOS + h);
      if (const long v = e->sacar(); v != vacia) visto[static_cast<std::size_t>(v)].fetch_add(1);
    }
    salida.arrive_and_wait();
    for (long v = e->sacar(); v != vacia; v = e->sacar()) visto[static_cast<std::size_t>(v)].fetch_add(1);
  });
  for (std::thread& uno : hilos) uno.join();
  return std::ranges::count_if(visto, [](const std::atomic<int>& una) { return una.load() != 1; });
}

// Un hilo publica números cada vez mayores y tres leen. Devuelve cuántas lecturas van hacia atrás.
template <class Estructura>
long unoPublica(long vueltas) {
  auto* e = new Estructura;
  std::atomic<long> atras{0};
  std::barrier salida(HILOS);
  std::vector<std::thread> hilos;
  for (int h = 0; h < HILOS; ++h) hilos.emplace_back([&, h] {
    yo = h;
    long ultimo = 0;
    salida.arrive_and_wait();
    for (long i = 1; i <= vueltas; ++i) {
      if (h == 0) { e->publicar(i); continue; }
      const long v = e->leer();
      if (v < ultimo) atras.fetch_add(1);
      ultimo = v;
    }
  });
  for (std::thread& uno : hilos) uno.join();
  return atras.load();
}
