// State en cinco formas: la heroína de Nystrom (de pie, saltando, agachada, en picado).
//
// Guion: «b k» pulsa el botón k (0 salto, 1 abajo, 2 soltar abajo, 3 aterrizar). El resultado de
// cada operación es el estado en que queda: 0 de pie, 1 saltando, 2 agachada, 3 en picado.
// Forma: enum, estaticos, creados, puntero o variante.
#include <cstring>
#include <memory>
#include <optional>
#include <variant>

#include "comun.hpp"

namespace {

constexpr int SALTO = 0;
constexpr int ABAJO = 1;
constexpr int SOLTAR = 2;
constexpr int ATERRIZAR = 3;

// La tabla de transiciones, igual en todas las formas. -1: el botón no cambia nada.
constexpr int siguiente_de_pie(int boton) { return boton == SALTO ? 1 : (boton == ABAJO ? 2 : -1); }
constexpr int siguiente_saltando(int boton) { return boton == ABAJO ? 3 : (boton == ATERRIZAR ? 0 : -1); }
constexpr int siguiente_agachada(int boton) { return boton == SOLTAR ? 0 : -1; }
constexpr int siguiente_en_picado(int boton) { return boton == ATERRIZAR ? 0 : -1; }

// Forma 1: un enum y un switch, como empieza Nystrom.
namespace enumeracion {
enum class Estado { DePie, Saltando, Agachada, EnPicado };
struct Heroina {
  Estado estado = Estado::DePie;
};
Heroina heroina;

__attribute__((noinline)) void pulsar(Heroina& h, int boton) {
  int siguiente = -1;
  switch (h.estado) {
    case Estado::DePie: siguiente = siguiente_de_pie(boton); break;
    case Estado::Saltando: siguiente = siguiente_saltando(boton); break;
    case Estado::Agachada: siguiente = siguiente_agachada(boton); break;
    case Estado::EnPicado: siguiente = siguiente_en_picado(boton); break;
  }
  if (siguiente >= 0) h.estado = static_cast<Estado>(siguiente);
}
int estado(const Heroina& h) { return static_cast<int>(h.estado); }
}  // namespace enumeracion

// Formas 2 y 3: un objeto por estado con una función virtual.
namespace objetos {
struct Heroina;
struct EstadoHeroina {
  virtual EstadoHeroina* pulsar(int boton) const = 0;
  virtual int numero() const = 0;
  virtual ~EstadoHeroina() = default;
};
struct DePie final : EstadoHeroina {
  EstadoHeroina* pulsar(int boton) const override;
  int numero() const override { return 0; }
};
struct Saltando final : EstadoHeroina {
  EstadoHeroina* pulsar(int boton) const override;
  int numero() const override { return 1; }
};
struct Agachada final : EstadoHeroina {
  EstadoHeroina* pulsar(int boton) const override;
  int numero() const override { return 2; }
};
struct EnPicado final : EstadoHeroina {
  EstadoHeroina* pulsar(int boton) const override;
  int numero() const override { return 3; }
};

// Estados fijos: uno de cada, creados antes de empezar.
DePie de_pie;
Saltando saltando;
Agachada agachada;
EnPicado en_picado;
EstadoHeroina* const fijos[] = {&de_pie, &saltando, &agachada, &en_picado};

EstadoHeroina* hacia(int siguiente) { return siguiente < 0 ? nullptr : fijos[siguiente]; }
EstadoHeroina* DePie::pulsar(int boton) const { return hacia(siguiente_de_pie(boton)); }
EstadoHeroina* Saltando::pulsar(int boton) const { return hacia(siguiente_saltando(boton)); }
EstadoHeroina* Agachada::pulsar(int boton) const { return hacia(siguiente_agachada(boton)); }
EstadoHeroina* EnPicado::pulsar(int boton) const { return hacia(siguiente_en_picado(boton)); }

struct Heroina {
  EstadoHeroina* estado = &de_pie;
};
Heroina heroina;

__attribute__((noinline)) void pulsar(Heroina& h, int boton) {
  if (EstadoHeroina* nuevo = h.estado->pulsar(boton)) h.estado = nuevo;
}

// Estados creados: cada transición crea el estado nuevo con new y destruye el viejo.
struct EstadoCreado {
  virtual std::unique_ptr<EstadoCreado> pulsar(int boton) const = 0;
  virtual ~EstadoCreado() = default;
  int cual;
  explicit EstadoCreado(int n) : cual(n) {}
};
std::unique_ptr<EstadoCreado> crear(int numero);
struct DePieCreado final : EstadoCreado {
  DePieCreado() : EstadoCreado(0) {}
  std::unique_ptr<EstadoCreado> pulsar(int boton) const override { return crear(siguiente_de_pie(boton)); }
};
struct SaltandoCreado final : EstadoCreado {
  SaltandoCreado() : EstadoCreado(1) {}
  std::unique_ptr<EstadoCreado> pulsar(int boton) const override { return crear(siguiente_saltando(boton)); }
};
struct AgachadaCreado final : EstadoCreado {
  AgachadaCreado() : EstadoCreado(2) {}
  std::unique_ptr<EstadoCreado> pulsar(int boton) const override { return crear(siguiente_agachada(boton)); }
};
struct EnPicadoCreado final : EstadoCreado {
  EnPicadoCreado() : EstadoCreado(3) {}
  std::unique_ptr<EstadoCreado> pulsar(int boton) const override { return crear(siguiente_en_picado(boton)); }
};
std::unique_ptr<EstadoCreado> crear(int numero) {
  if (numero == 0) return std::make_unique<DePieCreado>();
  if (numero == 1) return std::make_unique<SaltandoCreado>();
  if (numero == 2) return std::make_unique<AgachadaCreado>();
  if (numero == 3) return std::make_unique<EnPicadoCreado>();
  return nullptr;
}
struct HeroinaCreada {
  std::unique_ptr<EstadoCreado> estado;
};
HeroinaCreada creada;

__attribute__((noinline)) void preparar(HeroinaCreada& h) { h.estado = std::make_unique<DePieCreado>(); }
__attribute__((noinline)) void pulsar(HeroinaCreada& h, int boton) {
  if (auto nuevo = h.estado->pulsar(boton)) h.estado = std::move(nuevo);
}
}  // namespace objetos

// Forma 4: el estado es un puntero a la función que maneja los botones, como en las máquinas de Samek.
namespace punteros {
struct Heroina;
using Manejador = void (*)(Heroina&, int);
struct Heroina {
  Manejador estado;
  int numero;
};
void de_pie(Heroina& h, int boton);
void saltando(Heroina& h, int boton);
void agachada(Heroina& h, int boton);
void en_picado(Heroina& h, int boton);
constexpr Manejador manejadores[] = {de_pie, saltando, agachada, en_picado};
void ir(Heroina& h, int siguiente) {
  if (siguiente < 0) return;
  h.estado = manejadores[siguiente];
  h.numero = siguiente;
}
void de_pie(Heroina& h, int boton) { ir(h, siguiente_de_pie(boton)); }
void saltando(Heroina& h, int boton) { ir(h, siguiente_saltando(boton)); }
void agachada(Heroina& h, int boton) { ir(h, siguiente_agachada(boton)); }
void en_picado(Heroina& h, int boton) { ir(h, siguiente_en_picado(boton)); }
Heroina heroina{de_pie, 0};

__attribute__((noinline)) void pulsar(Heroina& h, int boton) { h.estado(h, boton); }
}  // namespace punteros

// Forma 5: un std::variant con un tipo por estado.
namespace variantes {
struct DePie;
struct Saltando;
struct Agachada;
struct EnPicado;
using Estado = std::variant<struct DePie, struct Saltando, struct Agachada, struct EnPicado>;
struct DePie {
  std::optional<Estado> pulsar(int boton) const;
};
struct Saltando {
  std::optional<Estado> pulsar(int boton) const;
};
struct Agachada {
  std::optional<Estado> pulsar(int boton) const;
};
struct EnPicado {
  std::optional<Estado> pulsar(int boton) const;
};
std::optional<Estado> hacia(int siguiente) {
  switch (siguiente) {
    case 0: return Estado{DePie{}};
    case 1: return Estado{Saltando{}};
    case 2: return Estado{Agachada{}};
    case 3: return Estado{EnPicado{}};
    default: return std::nullopt;
  }
}
std::optional<Estado> DePie::pulsar(int boton) const { return hacia(siguiente_de_pie(boton)); }
std::optional<Estado> Saltando::pulsar(int boton) const { return hacia(siguiente_saltando(boton)); }
std::optional<Estado> Agachada::pulsar(int boton) const { return hacia(siguiente_agachada(boton)); }
std::optional<Estado> EnPicado::pulsar(int boton) const { return hacia(siguiente_en_picado(boton)); }
struct Heroina {
  Estado estado;
};
Heroina heroina;

__attribute__((noinline)) void pulsar(Heroina& h, int boton) {
  if (auto nuevo = std::visit([boton](const auto& e) { return e.pulsar(boton); }, h.estado)) h.estado = *nuevo;
}
}  // namespace variantes

contraste::Linea lineas[4096];

}  // namespace

int main(int argc, char** argv) {
  if (argc < 2) return 2;
  const char* forma = argv[1];
  const int cuantas = contraste::leer_guion(lineas, 4096);
  const bool creados = std::strcmp(forma, "creados") == 0;
  if (creados) objetos::preparar(objetos::creada);
  for (int i = 0; i < cuantas; ++i) {
    const int boton = lineas[i].argumentos[0];
    long estado = 0;
    if (std::strcmp(forma, "enum") == 0) {
      marca_inicio(i);
      enumeracion::pulsar(enumeracion::heroina, boton);
      marca_fin(i);
      estado = enumeracion::estado(enumeracion::heroina);
    } else if (std::strcmp(forma, "estaticos") == 0) {
      marca_inicio(i);
      objetos::pulsar(objetos::heroina, boton);
      marca_fin(i);
      estado = objetos::heroina.estado->numero();
    } else if (creados) {
      marca_inicio(i);
      objetos::pulsar(objetos::creada, boton);
      marca_fin(i);
      estado = objetos::creada.estado->cual;
    } else if (std::strcmp(forma, "puntero") == 0) {
      marca_inicio(i);
      punteros::pulsar(punteros::heroina, boton);
      marca_fin(i);
      estado = punteros::heroina.numero;
    } else if (std::strcmp(forma, "variante") == 0) {
      marca_inicio(i);
      variantes::pulsar(variantes::heroina, boton);
      marca_fin(i);
      estado = static_cast<long>(variantes::heroina.estado.index());
    } else {
      return 2;
    }
    contraste::anotar_resultado(i, estado);
  }
  contraste::volcar_y_salir();
}
