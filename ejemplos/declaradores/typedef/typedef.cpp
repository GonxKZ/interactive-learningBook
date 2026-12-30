#include <type_traits>

typedef void (*Manejador)(int);
typedef int Fila[3], *Puntero;

using ManejadorNuevo = void (*)(int);
using FilaNueva = int[3];
using PunteroNuevo = int*;

static_assert(std::is_same_v<Manejador, ManejadorNuevo>);
static_assert(std::is_same_v<Fila, FilaNueva>);
static_assert(std::is_same_v<Puntero, PunteroNuevo>);
