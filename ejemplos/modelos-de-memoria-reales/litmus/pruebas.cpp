#include "pruebas.hpp"

static constexpr auto relajado = std::memory_order_relaxed;

static void pon(std::atomic<int>& donde, int valor) {
    donde.store(valor, relajado);
}
static int lee(std::atomic<int>& donde) {
    return donde.load(relajado);
}

// region: aviso
static void avisa(Memoria& m, Lecturas&) {
    pon(m.x, 1);
    pon(m.y, 1);
}
static void mira(Memoria& m, Lecturas& l) {
    l.r[0] = lee(m.y);
    l.r[1] = lee(m.x);
}
// endregion

// region: del-futuro
static void copia_a(Memoria& m, Lecturas& l) {
    l.r[0] = lee(m.x);
    pon(m.y, 1);
}
static void copia_b(Memoria& m, Lecturas& l) {
    l.r[0] = lee(m.y);
    pon(m.x, 1);
}
// endregion

// region: testigos
static void escribe_x(Memoria& m, Lecturas&) { pon(m.x, 1); }
static void escribe_y(Memoria& m, Lecturas&) { pon(m.y, 1); }
static void testigo_a(Memoria& m, Lecturas& l) {
    l.r[0] = lee(m.x);
    l.r[1] = lee(m.y);
}
static void testigo_b(Memoria& m, Lecturas& l) {
    l.r[0] = lee(m.y);
    l.r[1] = lee(m.x);
}
// endregion

// region: n6
static void n6_a(Memoria& m, Lecturas& l) {
    pon(m.x, 1);
    l.r[0] = lee(m.x);
    l.r[1] = lee(m.y);
}
static void n6_b(Memoria& m, Lecturas&) {
    pon(m.y, 2);
    pon(m.x, 2);
}
// endregion

const Prueba pruebas[4] = {
    {"aviso", 2, {avisa, mira}, 2, {{1, 0}, {1, 1}}, false, {1, 0}},
    {"del-futuro", 2, {copia_a, copia_b}, 2, {{0, 0}, {1, 0}}, false,
     {1, 1}},
    {"testigos", 4, {escribe_x, escribe_y, testigo_a, testigo_b}, 4,
     {{2, 0}, {2, 1}, {3, 0}, {3, 1}}, false, {1, 0, 1, 0}},
    {"n6", 2, {n6_a, n6_b}, 2, {{0, 0}, {0, 1}}, true, {1, 0, 1}},
};
