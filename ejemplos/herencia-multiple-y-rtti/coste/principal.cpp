#include <cstdio>
#include <string_view>

#include "clases.hpp"

using Operacion = int(const Par&);
Operacion nada, por_la_primera, por_la_segunda, comparar_typeid, a_su_clase, a_una_del_medio, de_lado;

int main(int, char** palabras) {
    std::string_view cual = palabras[1];
    Operacion* operacion = cual == "por_la_primera"    ? por_la_primera
                           : cual == "por_la_segunda"  ? por_la_segunda
                           : cual == "comparar_typeid" ? comparar_typeid
                           : cual == "a_su_clase"      ? a_su_clase
                           : cual == "a_una_del_medio" ? a_una_del_medio
                           : cual.starts_with("de_lado") ? de_lado
                                                         : nada;
    Celda celda;
    Numero numero;
    Par par{&celda, &celda};
    if (cual == "de_lado_y_no") par.nodo = &numero;
    int suma = 0;
    for (int i = 0; i < 1'000'000; ++i) suma += operacion(par);
    std::printf("%d\n", suma);
}
