#pragma once

constexpr int espana = 34;

struct Pedido { int unidades, precio, existencias, vale, pais; };
struct Avisos { int cuantos; int faltan[256]; int precio[256]; };

int cobrar(const Pedido& p, Avisos& avisos);
