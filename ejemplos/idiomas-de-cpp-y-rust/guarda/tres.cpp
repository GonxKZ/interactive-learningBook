#include <experimental/scope>

using std::experimental::scope_exit, std::experimental::scope_fail;

void escribe(int);  // puede lanzar

// region: tres
void a_mano(int& abiertos, int que) {
    ++abiertos;
    try {
        escribe(que);
    } catch (...) {
        --abiertos;
        throw;
    }
}
void con_exit(int& abiertos, int que) {
    ++abiertos;
    scope_exit deshaz{[&] { --abiertos; }};
    escribe(que);
    deshaz.release();
}
void con_fail(int& abiertos, int que) {
    ++abiertos;
    scope_fail deshaz{[&] { --abiertos; }};
    escribe(que);
}
// endregion
