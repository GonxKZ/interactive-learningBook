#pragma once
#include <string>
#include <vector>

// region: wiki
/** Ocho páginas y adónde lleva cada una, en el orden en que salen los enlaces. */
const std::vector<std::string> PAGINAS{"inicio", "café", "grano", "molino", "agua", "taza", "té", "hoja"};
enum { INICIO, CAFE, GRANO, MOLINO, AGUA, TAZA, TE, HOJA };
using Enlaces = std::vector<std::vector<int>>;
const Enlaces WIKI{
    {CAFE, TE},             // inicio
    {GRANO, MOLINO, AGUA},  // café
    {MOLINO},               // grano
    {CAFE},                 // molino
    {TAZA},                 // agua
    {},                     // taza
    {HOJA, AGUA},           // té
    {TE, TAZA},             // hoja
};
// endregion
