// Una línea por cada oficio de cada símbolo, en su espacio de nombres y con lo que necesita para compilar. La que sale en la
// clave es la que va detrás de la flecha.
#include <concepts>
#include <cstddef>
#include <functional>
#include <iostream>
#include <memory>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

struct Flecha {
    double x, y;
    double operator*(Flecha otra) const { return x * otra.x + y * otra.y; }
};
struct Punto {
    int x;
};
int turno;

// — * —
namespace asterisco_puntero {
/* → */ int* p;
}
namespace asterisco_indireccion {
void f(int* p) {
    /* → */ *p = 5;
}
}
namespace asterisco_producto {
int f(int n) {
    return /* → */ n * 7;
}
}
namespace asterisco_sobrecargado {
double f(Flecha a, Flecha b) {
    return /* → */ a * b;
}
}
namespace asterisco_a_traves {
void f(std::unique_ptr<int> prestado) {
    /* → */ *prestado = 5;
}
}
namespace asterisco_this {
struct Caja {
    Caja& misma() {
        /* → */ return *this;
    }
};
}

// — & —
namespace ampersand_referencia {
int n;
/* → */ int& alias = n;
}
namespace ampersand_direccion {
void f(int* p, int n) {
    /* → */ p = &n;
}
}
namespace ampersand_bits {
int f(int n) {
    return /* → */ n & 10;
}
}
namespace ampersand_captura {
void f(int n) {
    auto sumar = /* → */ [&](int m) { n += m; };
    sumar(1);
}
}
namespace ampersand_calificador {
struct Nota {
    /* → */ void usar() &;
};
}

// — && —
namespace dobles_logico {
bool f(int n) {
    return /* → */ n > 0 && n < 10;
}
}
namespace dobles_rvalue {
/* → */ int&& temporal = 40 + 2;
}
namespace dobles_reenvio {
template <typename T>
/* → */ void entregar(T&& nota);
}
namespace dobles_calificador {
struct Nota {
    /* → */ void usar() &&;
};
}

// — < > —
namespace angulos_comparar {
bool f(int a, int b) {
    return /* → */ a < b;
}
}
namespace angulos_desplazar {
int f(int a) {
    return /* → */ a >> 2;
}
}
namespace angulos_sobrecargado {
void f(int n) {
    /* → */ std::cout << n;
}
}
namespace angulos_argumentos {
/* → */ std::vector<int> v;
}
namespace angulos_cast {
int n = /* → */ static_cast<int>(3.9);
}
namespace angulos_parametros {
/* → */ template <typename T>
void f(T);
}
namespace angulos_con_template {
template <typename Caja>
int f(Caja caja, int n) {
    return /* → */ caja.template multiplicar<3>(n);
}
}

// — [ ] —
namespace corchetes_array {
/* → */ int notas[3];
}
namespace corchetes_parametro {
/* → */ int suma(int notas[]);
}
namespace corchetes_en_un_tipo {
/* → */ std::unique_ptr<int[]> notas;
}
namespace corchetes_indice {
int notas[3];
int f() {
    return /* → */ notas[1];
}
}
namespace corchetes_varios_indices {
struct Tablero {
    int operator[](int fila, int columna) const { return fila + columna; }
};
int f(Tablero tablero) {
    return /* → */ tablero[1, 2];
}
}
namespace corchetes_lambda {
auto suma = /* → */ [](int a, int b) { return a + b; };
}
namespace corchetes_atributo {
/* → */ [[nodiscard]] int doble(int n);
}
namespace corchetes_ligadura {
int f(std::pair<int, int> par) {
    /* → */ auto [clave, valor] = par;
    return clave + valor;
}
}
namespace corchetes_new {
int* pedidos = /* → */ new int[4];
}
namespace corchetes_delete {
void f(int* pedidos) {
    /* → */ delete[] pedidos;
}
}

// — ( ) —
namespace parentesis_llamar {
int triple(int n);
int f(int a) {
    return /* → */ triple(a);
}
}
namespace parentesis_agrupar {
int f(int a) {
    return /* → */ (a + 1) * 2;
}
}
namespace parentesis_declarar {
/* → */ int triple(int n);
}
namespace parentesis_inicializar {
/* → */ int a(2);
}
namespace parentesis_pliegue {
template <typename... Ts>
auto f(Ts... valores) {
    return /* → */ (valores + ...);
}
}
namespace parentesis_de_mas {
/* → */ std::string(texto);
}
namespace parentesis_en_un_tipo {
/* → */ std::function<int(bool)> f;
}
namespace parentesis_atar {
/* → */ int (*f)(int);
}
namespace parentesis_lambda {
auto suma = /* → */ [](int a, int b) { return a + b; };
}
namespace parentesis_cast {
int n = /* → */ static_cast<int>(3.9);
}
namespace parentesis_medir {
int n = /* → */ sizeof(int);
}
namespace parentesis_al_compilar {
/* → */ static_assert(2 < 3);
}
namespace parentesis_catch {
void g();
void f() {
    try {
        g();
    }
    /* → */ catch (int e) {}
}
}
namespace parentesis_molde {
int n = /* → */ (int)3.9;
}
namespace parentesis_sentencia {
void usar(int);
void f(bool toca) {
    /* → */ if (toca) usar(2);
}
}
namespace parentesis_sin_nombre {
int n = /* → */ int(3.9);
}
namespace parentesis_decltype {
int a;
/* → */ decltype((a)) alias = a;
}
namespace parentesis_requires {
template <typename T>
constexpr bool se_suman = /* → */ requires(T a, T b) { a + b; };
}

// — { } —
namespace llaves_bloque {
void usar(int);
void f(bool toca) {
    /* → */ if (toca) { usar(2); }
}
}
namespace llaves_inicializar {
/* → */ std::vector<int> v{3, 1};
}
namespace llaves_clase {
/* → */ struct Pieza { int fila; };
}
namespace llaves_enumeracion {
/* → */ enum class Palo { oros, copas };
}
namespace llaves_funcion {
/* → */ int doble(int n) { return 2 * n; }
}
namespace llaves_espacio {
/* → */ namespace taller { int piezas; }
}
namespace llaves_requisitos {
template <typename T>
constexpr bool tiene_nombre = /* → */ requires(T t) { t.nombre; };
}

// — : —
namespace puntos_herencia {
struct Pieza {};
/* → */ struct Peon : Pieza {};
}
namespace puntos_subyacente {
/* → */ enum class Palo : char {};
}
namespace puntos_miembros {
struct Pieza {
    int fila;
    /* → */ Pieza(int f) : fila{f} {}
};
}
namespace puntos_bits {
struct Pieza {
    /* → */ unsigned movido : 1;
};
}
namespace puntos_etiqueta {
int f(int n) {
    switch (n) {
        /* → */ case 1: return 10;
        default: return 0;
    }
}
}
namespace puntos_acceso {
class Pieza {
    /* → */ public: int fila;
};
}
namespace puntos_recorrer {
int f(std::vector<int> const& notas) {
    int suma = 0;
    /* → */ for (int nota : notas) suma += nota;
    return suma;
}
}
namespace puntos_condicional {
int f(int a, int b) {
    return /* → */ a > b ? a : b;
}
}

// — :: —
namespace apellido_calificar {
namespace archivos {
void abrir();
}
void f() {
    /* → */ archivos::abrir();
}
}
namespace apellido_global {
void f() {
    /* → */ ::turno = 1;
}
}

// — -> —
namespace flecha_miembro {
int f(Punto* p) {
    return /* → */ p->x;
}
}
namespace flecha_sobrecargada {
int f(std::unique_ptr<Punto> prestado) {
    return /* → */ prestado->x;
}
}
namespace flecha_retorno {
/* → */ auto media(int a, int b) -> double;
}
namespace flecha_guia {
template <typename T>
struct Par {
    T uno, otro;
};
/* → */ Par(char const*, char const*) -> Par<std::string>;
}
namespace flecha_requisito {
template <typename T>
concept ConTamano = requires(T t) {
    /* → */ { t.size() } -> std::convertible_to<std::size_t>;
};
}

// — ... —
namespace suspensivos_como_en_c {
/* → */ int sumar(int cuantos, ...);
}
namespace suspensivos_catch {
void g();
void f() {
    try {
        g();
    }
    /* → */ catch (...) {}
}
}
namespace suspensivos_paquete {
template <typename... Ts>
/* → */ void f(Ts... valores);
}
namespace suspensivos_tipos_juntos {
/* → */ template <typename... Ts>
void f();
}
namespace suspensivos_contar {
template <typename... Ts>
auto f(Ts... valores) {
    return /* → */ sizeof...(valores);
}
}
namespace suspensivos_expandir {
int sumar(auto... n) { return (n + ...); }
template <typename... Ts>
int f(Ts... valores) {
    return /* → */ sumar(2 * valores...);
}
}
namespace suspensivos_plegar {
template <typename... Ts>
auto f(Ts... valores) {
    return /* → */ (valores + ...);
}
}
namespace suspensivos_tipos {
template <typename... Ts>
void f() {
    /* → */ std::tuple<Ts...> todos;
}
}
namespace suspensivos_indexar {
template <typename... Ts>
/* → */ Ts...[0] primero(Ts... valores);
}

// — Las que se dan para identificar —
namespace problema_asteriscos {
int f(int n, int* p) {
    return /* → */ n * *p;
}
}
namespace problema_vacia {
/* → */ std::string vacia();
}
namespace problema_tres {
/* → */ std::string tres(3, 'a');
}
