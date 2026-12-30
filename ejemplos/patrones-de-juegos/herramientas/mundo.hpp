#pragma once
namespace mundo {
struct Sitio { float x, y; };
Sitio gancho();
void empuja(Sitio desde, float fuerza);
bool hay_hierro(Sitio cerca);
}
