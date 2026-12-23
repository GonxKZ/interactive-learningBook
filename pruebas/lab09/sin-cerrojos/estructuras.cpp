// Las estructuras de la mesa `lab09/sin-cerrojos` en C++, para comprobarlas con hilos y con `malloc` de verdad.
//
//   ./estructuras pila|cola|publicado inmediata|contador|peligro|epocas|rcu HILOS OPERACIONES
//   ./estructuras historia     la de `todo-parece-igual`, paso a paso y con la memoria que da `malloc`
//
// Los pasos son los de la mesa y van en el mismo orden. Los atómicos son todos `seq_cst`, y no hay vallas,
// porque ThreadSanitizer no las entiende. El valor de un nodo también es atómico: con `contador`, la cola lo
// lee antes de saber si el nodo sigue siendo suyo, y sería una carrera de datos.
#include <algorithm>
#include <array>
#include <atomic>
#include <barrier>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <thread>
#include <type_traits>
#include <vector>

constexpr int MAXIMO_DE_HILOS = 16;
constexpr uint32_t NADIE = 0;

// Un puntero compartido cabe en 64 bits: la dirección o, con `contador`, el número del nodo y el contador.
using Puntero = uint64_t;
struct Nodo {
  std::atomic<long> valor{0};
  std::atomic<Puntero> sig{0};
};

static int hilos = 0;
static thread_local int yo = 0;

struct Retirado {
  Nodo* nodo;
  uint64_t epoca;
  std::array<uint64_t, MAXIMO_DE_HILOS> lectores;
};

// ---------------------------------------------------------------- Las maneras de recuperar la memoria

struct ConDirecciones {
  static Nodo* seguir(Puntero p) { return reinterpret_cast<Nodo*>(p); }
  static Puntero marcar(Nodo* n, Puntero) { return reinterpret_cast<Puntero>(n); }
  static Nodo* pedir(long valor) {
    Nodo* n = new Nodo;
    n->valor.store(valor);
    return n;
  }
  static void entrar() {}
  static void salir() {}
  static bool anotar(int, Puntero, const std::atomic<Puntero>&, Puntero) { return true; }
  static void soltar() {}
  static void acabar() {}
  static void entreLeerYSeguir() {}
};

struct Inmediata : ConDirecciones {
  // Entre leer un puntero y seguirlo hay un par de instrucciones, y ahí es donde otro hilo puede borrar el nodo.
  // Ceder el procesador en ese sitio no cambia lo que puede pasar: hace que pase en segundos y no en horas.
  static void entreLeerYSeguir() { std::this_thread::yield(); }
  static void retirar(Nodo* n) { delete n; }
};

struct Contador : ConDirecciones {
  static inline std::vector<Nodo> almacen;
  static inline std::atomic<uint32_t> usados{1};
  static inline thread_local std::vector<uint32_t> cajon;
  static uint32_t numero(Nodo* n) { return n == nullptr ? NADIE : static_cast<uint32_t>(n - almacen.data()); }
  static Nodo* seguir(Puntero p) { return (p >> 32) == NADIE ? nullptr : &almacen[p >> 32]; }
  static Puntero marcar(Nodo* n, Puntero antes) {
    return (static_cast<Puntero>(numero(n)) << 32) | static_cast<uint32_t>(static_cast<uint32_t>(antes) + 1);
  }
  static Nodo* pedir(long valor) {
    uint32_t cual = 0;
    if (cajon.empty()) {
      cual = usados.fetch_add(1);
      if (cual >= almacen.size()) { std::fprintf(stderr, "no caben más nodos\n"); std::_Exit(3); }
    } else {
      cual = cajon.back();
      cajon.pop_back();
    }
    Nodo* n = &almacen[cual];
    n->valor.store(valor);
    n->sig.store(static_cast<uint32_t>(n->sig.load()));  // sin nadie detrás, y con el contador donde estaba
    return n;
  }
  static void retirar(Nodo* n) { cajon.push_back(numero(n)); }
};

// Lo que tienen en común los tres que esperan: una lista por hilo que se repasa cada cierto tiempo.
template <class Cual>
struct ConEspera : ConDirecciones {
  static inline thread_local std::vector<Retirado> retirados;
  static inline std::atomic<size_t> masALaVez{0};
  static void retirar(Nodo* n) {
    Retirado uno{n, 0, {}};
    Cual::apuntar(uno);
    retirados.push_back(uno);
    size_t antes = masALaVez.load();
    while (antes < retirados.size() && !masALaVez.compare_exchange_weak(antes, retirados.size())) {}
    if (retirados.size() % 64 == 0) repasar();
  }
  static void repasar() {
    Cual::preparar();
    auto [desde, hasta] = std::ranges::partition(retirados, [](const Retirado& r) { return !Cual::sePuede(r); });
    std::for_each(desde, hasta, [](const Retirado& r) { delete r.nodo; });
    retirados.erase(desde, hasta);
  }
  // Se llama cuando ya no queda nadie dentro.
  static void acabar() {
    for (int i = 0; i < 4; ++i) repasar();
    if (!retirados.empty()) { std::fprintf(stderr, "quedan nodos sin liberar\n"); std::_Exit(4); }
  }
};

struct alignas(64) Casilla { std::atomic<uint64_t> v{0}; };

struct Peligro : ConEspera<Peligro> {
  static inline std::array<std::array<Casilla, 2>, MAXIMO_DE_HILOS> peligros;
  static inline thread_local std::vector<Puntero> vistos;
  // Anota y vuelve a mirar: si el origen ha cambiado, lo anotado no vale.
  static bool anotar(int cual, Puntero p, const std::atomic<Puntero>& origen, Puntero esperado) {
    peligros[yo][cual].v.store(p);
    return origen.load() == esperado;
  }
  static void soltar() { for (Casilla& una : peligros[yo]) una.v.store(0); }
  static void apuntar(Retirado&) {}
  static void preparar() {
    vistos.clear();
    for (int h = 0; h < hilos; ++h) for (Casilla& una : peligros[h]) vistos.push_back(una.v.load());
  }
  static bool sePuede(const Retirado& r) {
    return std::ranges::find(vistos, reinterpret_cast<Puntero>(r.nodo)) == vistos.end();
  }
};

struct Epocas : ConEspera<Epocas> {
  static inline Casilla epoca;
  static inline std::array<Casilla, MAXIMO_DE_HILOS> dentro;  // 0 fuera; si no, la época por dos más uno
  static void entrar() { dentro[yo].v.store(epoca.v.load() * 2 + 1); }
  static void salir() { dentro[yo].v.store(0); }
  static void apuntar(Retirado& r) { r.epoca = epoca.v.load(); }
  static void preparar() {
    uint64_t e = epoca.v.load();
    for (int h = 0; h < hilos; ++h) {
      uint64_t suya = dentro[h].v.load();
      if (suya != 0 && suya != e * 2 + 1) return;
    }
    epoca.v.compare_exchange_strong(e, e + 1);
  }
  static bool sePuede(const Retirado& r) { return r.epoca + 2 <= epoca.v.load(); }
};

struct Rcu : ConEspera<Rcu> {
  static inline std::array<Casilla, MAXIMO_DE_HILOS> lecturas;  // impar mientras el hilo está dentro
  static void entrar() { lecturas[yo].v.fetch_add(1); }
  static void salir() { lecturas[yo].v.fetch_add(1); }
  static void apuntar(Retirado& r) { for (int h = 0; h < hilos; ++h) r.lectores[h] = lecturas[h].v.load(); }
  static void preparar() {}
  static bool sePuede(const Retirado& r) {
    for (int h = 0; h < hilos; ++h)
      if (r.lectores[h] % 2 == 1 && lecturas[h].v.load() == r.lectores[h]) return false;
    return true;
  }
};

// --------------------------------------------------------------------------------- Las estructuras

static std::atomic<long> repetidos{0};

template <class R>
struct Pila {
  alignas(64) std::atomic<Puntero> cabeza{0};
  void meter(long valor) {
    Nodo* nuevo = R::pedir(valor);
    Puntero viejo = cabeza.load();
    do nuevo->sig.store(viejo); while (!cabeza.compare_exchange_strong(viejo, R::marcar(nuevo, viejo)));
  }
  bool sacar(long& v) {
    R::entrar();
    for (;;) {
      Puntero viejo = cabeza.load();
      Nodo* n = R::seguir(viejo);
      if (n == nullptr) { R::soltar(); R::salir(); return false; }
      if (!R::anotar(0, viejo, cabeza, viejo)) continue;
      R::entreLeerYSeguir();
      Puntero sig = n->sig.load();
      if (!cabeza.compare_exchange_strong(viejo, R::marcar(R::seguir(sig), viejo))) { repetidos.fetch_add(1); continue; }
      v = n->valor.load();
      R::soltar();
      R::retirar(n);
      R::salir();
      return true;
    }
  }
};

template <class R>
struct Cola {
  alignas(64) std::atomic<Puntero> cabeza{0};
  alignas(64) std::atomic<Puntero> final{0};
  Cola() {
    Puntero primero = R::marcar(R::pedir(0), 0);
    cabeza.store(primero);
    final.store(primero);
  }
  void meter(long valor) {
    Nodo* nuevo = R::pedir(valor);
    R::entrar();
    for (;;) {
      Puntero ultimo = final.load();
      if (!R::anotar(0, ultimo, final, ultimo)) continue;
      Nodo* n = R::seguir(ultimo);
      Puntero sig = n->sig.load();
      if (ultimo != final.load()) continue;
      if (R::seguir(sig) != nullptr) {
        final.compare_exchange_strong(ultimo, R::marcar(R::seguir(sig), ultimo));
        continue;
      }
      if (!n->sig.compare_exchange_strong(sig, R::marcar(nuevo, sig))) { repetidos.fetch_add(1); continue; }
      final.compare_exchange_strong(ultimo, R::marcar(nuevo, ultimo));
      R::soltar();
      R::salir();
      return;
    }
  }
  bool sacar(long& v) {
    R::entrar();
    for (;;) {
      Puntero viejo = cabeza.load();
      if (!R::anotar(0, viejo, cabeza, viejo)) continue;
      Puntero ultimo = final.load();
      Nodo* n = R::seguir(viejo);
      R::entreLeerYSeguir();
      Puntero sig = n->sig.load();
      if (!R::anotar(1, sig, cabeza, viejo) || cabeza.load() != viejo) continue;
      Nodo* detras = R::seguir(sig);
      if (detras == nullptr) { R::soltar(); R::salir(); return false; }
      if (n == R::seguir(ultimo)) { final.compare_exchange_strong(ultimo, R::marcar(detras, ultimo)); continue; }
      v = detras->valor.load();
      if (!cabeza.compare_exchange_strong(viejo, R::marcar(detras, viejo))) { repetidos.fetch_add(1); continue; }
      R::soltar();
      R::retirar(n);
      R::salir();
      return true;
    }
  }
};

// ------------------------------------------------------------------------------------- Las pruebas

/** Cada hilo mete valores que no se repiten y saca otros tantos. Al final tienen que haber salido todos, una vez. */
template <class R, template <class> class Estructura>
static int probar(long operaciones, bool esCola) {
  if constexpr (std::is_same_v<R, Contador>) Contador::almacen = std::vector<Nodo>(operaciones * 2 + 1024);
  auto* e = new Estructura<R>;
  std::vector<std::vector<long>> sacados(hilos);
  std::atomic<long> desordenados{0};
  std::barrier salida(hilos), llegada(hilos);
  std::vector<std::thread> todos;
  for (int h = 0; h < hilos; ++h) todos.emplace_back([&, h] {
    yo = h;
    std::vector<long> ultimoDe(hilos, -1);
    salida.arrive_and_wait();
    const long mias = operaciones / hilos;
    auto sacar = [&] {
      long v = 0;
      if (!e->sacar(v)) return false;
      sacados[h].push_back(v);
      if (!esCola) return true;
      // En una cola, lo que metió un hilo sale en el orden en que lo metió.
      long& ultimo = ultimoDe[v % hilos];
      if (v / hilos <= ultimo) desordenados.fetch_add(1);
      ultimo = v / hilos;
      return true;
    };
    for (long i = 0; i < mias; ++i) { e->meter(i * hilos + h); sacar(); }
    llegada.arrive_and_wait();
    while (sacar()) {}
    llegada.arrive_and_wait();
    R::acabar();
  });
  for (std::thread& uno : todos) uno.join();
  // En la cola queda siempre un nodo, el que ya se sacó. Con todo devuelto, un nodo perdido sería una fuga.
  if constexpr (!std::is_same_v<R, Contador>) delete R::seguir(e->cabeza.load());
  delete e;
  const long total = operaciones / hilos * hilos;
  std::vector<char> visto(total, 0);
  long fuera = 0, dobles = 0, salidos = 0;
  for (auto& lista : sacados) for (long v : lista) {
    ++salidos;
    if (v < 0 || v >= total) ++fuera; else if (visto[v]++) ++dobles;
  }
  const long perdidos = std::count(visto.begin(), visto.end(), 0);
  std::printf("{\"operaciones\":%ld,\"perdidos\":%ld,\"dobles\":%ld,\"inventados\":%ld,\"desordenados\":%ld,\"repetidos\":%ld}\n",
              total + salidos, perdidos, dobles, fuera, desordenados.load(), repetidos.load());
  return 0;
}

/** Un hilo publica y los demás leen. Dos campos que se escriben juntos tienen que leerse juntos. */
template <class R>
static int probarPublicado(long operaciones) {
  std::atomic<Puntero> actual{0};
  auto pedir = [](long v) { Nodo* n = R::pedir(v); n->sig.store(~static_cast<Puntero>(v)); return n; };
  actual.store(R::marcar(pedir(0), 0));
  std::atomic<long> rotas{0}, atras{0}, lecturas{0};
  std::barrier salida(hilos), llegada(hilos);
  std::vector<std::thread> todos;
  for (int h = 0; h < hilos; ++h) todos.emplace_back([&, h] {
    yo = h;
    salida.arrive_and_wait();
    const long mias = operaciones / hilos;
    long ultimo = 0;
    for (long i = 1; i <= mias; ++i) {
      if (h == 0) {
        R::retirar(R::seguir(actual.exchange(R::marcar(pedir(i), 0))));
        continue;
      }
      R::entrar();
      Puntero p = actual.load();
      while (!R::anotar(0, p, actual, p)) p = actual.load();
      Nodo* n = R::seguir(p);
      R::entreLeerYSeguir();
      const long v = n->valor.load();
      if (n->sig.load() != ~static_cast<Puntero>(v)) rotas.fetch_add(1);
      R::soltar();
      R::salir();
      if (v < ultimo) atras.fetch_add(1);
      ultimo = v;
    }
    lecturas.fetch_add(h == 0 ? 0 : mias);
    llegada.arrive_and_wait();
    R::acabar();
  });
  for (std::thread& uno : todos) uno.join();
  delete R::seguir(actual.load());
  std::printf("{\"operaciones\":%ld,\"rotas\":%ld,\"haciaAtras\":%ld}\n", operaciones / hilos * hilos, rotas.load(), atras.load());
  return 0;
}

/** La historia de `todo-parece-igual`, con un hilo de verdad para cada uno y `new` y `delete` de verdad. */
static int contarHistoria() {
  hilos = 3;
  std::atomic<Puntero> cabeza{0};
  std::array<Nodo*, 3> n{};
  for (int i = 2; i >= 0; --i) {
    n[i] = Inmediata::pedir(i + 1);
    n[i]->sig.store(cabeza.load());
    cabeza.store(Inmediata::marcar(n[i], 0));
  }
  const Puntero a = Inmediata::marcar(n[0], 0), b = Inmediata::marcar(n[1], 0);
  std::atomic<int> turno{0};
  auto esperar = [&](int cual) { while (turno.load() != cual) std::this_thread::yield(); };
  auto sacar = [&] {
    Puntero viejo = cabeza.load();
    Puntero sig = Inmediata::seguir(viejo)->sig.load();
    cabeza.compare_exchange_strong(viejo, sig);
    delete Inmediata::seguir(viejo);
  };
  bool misma = false, acierta = false;
  std::thread uno([&] {
    Puntero viejo = cabeza.load();
    const Puntero sig = Inmediata::seguir(viejo)->sig.load();
    turno.store(1);
    esperar(4);
    acierta = cabeza.compare_exchange_strong(viejo, sig);
    turno.store(5);
  });
  std::thread dos([&] {
    esperar(1);
    sacar();
    turno.store(2);
    esperar(3);
    Nodo* nuevo = Inmediata::pedir(4);
    misma = Inmediata::marcar(nuevo, 0) == a;
    nuevo->sig.store(cabeza.load());
    cabeza.store(Inmediata::marcar(nuevo, 0));
    turno.store(4);
    esperar(5);
  });
  std::thread tres([&] {
    esperar(2);
    sacar();
    turno.store(3);
    esperar(5);
  });
  uno.join(); dos.join(); tres.join();
  std::printf("{\"mismaDireccion\":%s,\"elCasAcierta\":%s,\"laCabezaQuedaEnUnoLiberado\":%s}\n", misma ? "true" : "false",
              acierta ? "true" : "false", cabeza.load() == b ? "true" : "false");
  return 0;
}

template <class R>
static int elegir(const std::string& estructura, long operaciones) {
  if (estructura == "pila") return probar<R, Pila>(operaciones, false);
  if (estructura == "cola") return probar<R, Cola>(operaciones, true);
  return probarPublicado<R>(operaciones);
}

int main(int cuantos, char** argumentos) {
  const std::string estructura = cuantos > 1 ? argumentos[1] : "";
  if (estructura == "historia") return contarHistoria();
  if (cuantos != 5) return 64;
  const std::string recuperacion = argumentos[2];
  hilos = std::atoi(argumentos[3]);
  const long operaciones = std::atol(argumentos[4]);
  if (hilos < 1 || hilos > MAXIMO_DE_HILOS) return 64;
  if (recuperacion == "inmediata") return elegir<Inmediata>(estructura, operaciones);
  if (recuperacion == "contador" && estructura != "publicado") {
    return estructura == "pila" ? probar<Contador, Pila>(operaciones, false) : probar<Contador, Cola>(operaciones, true);
  }
  if (recuperacion == "peligro") return elegir<Peligro>(estructura, operaciones);
  if (recuperacion == "epocas") return elegir<Epocas>(estructura, operaciones);
  if (recuperacion == "rcu") return elegir<Rcu>(estructura, operaciones);
  return 64;
}
