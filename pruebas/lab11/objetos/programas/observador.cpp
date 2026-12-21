// Observer con un vector de punteros o con la lista enlazada dentro de los propios observadores.
//
// Guion, con k entre 0 y 5:
//   «n k»  crea el observador k con new: una pantalla si k es par, un altavoz si es impar
//   «r k»  lo registra en el sujeto
//   «b k»  lo da de baja
//   «a k»  el sujeto avisa a todos; si k no es -1, el observador k se da de baja en cuanto recibe el
//          aviso, mientras el sujeto todavía está avisando a los demás
//   «d k»  destruye el observador k con delete, sin darlo de baja
// Cada observador que recibe un aviso apunta su número. Si un aviso no acabaría nunca, el programa lo
// apunta y termina.
//
// Forma: rango (for de rango sobre el vector), indice (for con índice, como Nystrom), copia (copia el
// vector antes de avisar) o enlazada (la lista enlazada de Nystrom).
#include <cstring>
#include <vector>

#include "comun.hpp"

namespace {

constexpr int TOPE_DE_AVISOS = 40;
int avisos_en_curso = 0;
int quien_se_va = -1;

struct Observador;
void dar_de_baja(Observador* observador);

struct Observador {
  Observador* siguiente = nullptr;  // solo lo usa la lista enlazada
  int id;
  int avisos = 0;
  explicit Observador(int numero) : id(numero) {}
  virtual void avisar() = 0;
  virtual ~Observador() = default;
};

void recibir(Observador* observador) {
  if (++avisos_en_curso > TOPE_DE_AVISOS) contraste::cortar_sin_fin();
  ++observador->avisos;
  contraste::anotar(observador->id);
  if (observador->id == quien_se_va) dar_de_baja(observador);
}

struct Pantalla final : Observador {
  using Observador::Observador;
  void avisar() override { recibir(this); }
};

struct Altavoz final : Observador {
  using Observador::Observador;
  void avisar() override {
    recibir(this);
    ++avisos;
  }
};

Observador* creados[6];

// El sujeto con un vector de punteros.
std::vector<Observador*> observadores;

// El sujeto de Nystrom: solo guarda la cabeza; cada observador apunta al siguiente.
Observador* cabeza = nullptr;

bool usa_lista = false;

void quitar_del_vector(Observador* o) { std::erase(observadores, o); }

void quitar_de_la_lista(Observador* o) {
  if (cabeza == o) {
    cabeza = o->siguiente;
    o->siguiente = nullptr;
    return;
  }
  Observador* actual = cabeza;
  while (actual != nullptr) {
    if (actual->siguiente == o) {
      actual->siguiente = o->siguiente;
      o->siguiente = nullptr;
      return;
    }
    actual = actual->siguiente;
  }
}

void dar_de_baja(Observador* observador) {
  if (usa_lista) quitar_de_la_lista(observador);
  else quitar_del_vector(observador);
}

__attribute__((noinline)) void crear(int k) {
  if (k % 2 == 0) creados[k] = new Pantalla(k);
  else creados[k] = new Altavoz(k);
}
__attribute__((noinline)) void destruir(int k) { delete creados[k]; }

__attribute__((noinline)) void registrar_en_vector(int k) { observadores.push_back(creados[k]); }
__attribute__((noinline)) void baja_en_vector(int k) { quitar_del_vector(creados[k]); }

__attribute__((noinline)) void avisar_rango() {
  for (Observador* o : observadores) o->avisar();
}
__attribute__((noinline)) void avisar_indice() {
  for (std::size_t i = 0; i < observadores.size(); ++i) observadores[i]->avisar();
}
__attribute__((noinline)) void avisar_copia() {
  const std::vector<Observador*> copia = observadores;
  for (Observador* o : copia) o->avisar();
}

__attribute__((noinline)) void registrar_en_lista(int k) {
  Observador* o = creados[k];
  o->siguiente = cabeza;
  cabeza = o;
}
__attribute__((noinline)) void baja_en_lista(int k) { quitar_de_la_lista(creados[k]); }
__attribute__((noinline)) void avisar_lista() {
  Observador* o = cabeza;
  while (o != nullptr) {
    o->avisar();
    o = o->siguiente;
  }
}

contraste::Linea lineas[4096];

}  // namespace

int main(int argc, char** argv) {
  if (argc < 2) return 2;
  const char* forma = argv[1];
  usa_lista = std::strcmp(forma, "enlazada") == 0;
  const bool rango = std::strcmp(forma, "rango") == 0;
  const bool indice = std::strcmp(forma, "indice") == 0;
  const bool copia = std::strcmp(forma, "copia") == 0;
  if (!usa_lista && !rango && !indice && !copia) return 2;
  const int cuantas = contraste::leer_guion(lineas, 4096);
  for (int i = 0; i < cuantas; ++i) {
    const contraste::Linea& linea = lineas[i];
    const int k = linea.argumentos[0];
    switch (linea.orden) {
      case 'n':
        marca_inicio(i);
        crear(k);
        marca_fin(i);
        break;
      case 'r':
        if (usa_lista) {
          marca_inicio(i);
          registrar_en_lista(k);
          marca_fin(i);
        } else {
          marca_inicio(i);
          registrar_en_vector(k);
          marca_fin(i);
        }
        break;
      case 'b':
        if (usa_lista) {
          marca_inicio(i);
          baja_en_lista(k);
          marca_fin(i);
        } else {
          marca_inicio(i);
          baja_en_vector(k);
          marca_fin(i);
        }
        break;
      case 'a':
        quien_se_va = k;
        avisos_en_curso = 0;
        if (usa_lista) {
          marca_inicio(i);
          avisar_lista();
          marca_fin(i);
        } else if (rango) {
          marca_inicio(i);
          avisar_rango();
          marca_fin(i);
        } else if (indice) {
          marca_inicio(i);
          avisar_indice();
          marca_fin(i);
        } else if (copia) {
          marca_inicio(i);
          avisar_copia();
          marca_fin(i);
        }
        break;
      case 'd':
        marca_inicio(i);
        destruir(k);
        marca_fin(i);
        break;
      default:
        return 2;
    }
  }
  contraste::volcar_y_salir();
}
