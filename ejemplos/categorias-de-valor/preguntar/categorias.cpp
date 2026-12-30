#include <cstdio>
#include <cstring>
#include <utility>

// region: preguntar
template <class T> constexpr const char* categoria      = "prvalue";
template <class T> constexpr const char* categoria<T&>  = "lvalue";
template <class T> constexpr const char* categoria<T&&> = "xvalue";

#define VER(...) std::printf("%-22s %s\n", #__VA_ARGS__, categoria<decltype((__VA_ARGS__))>)
// endregion

struct S {
    int m = 0;
};

int por_valor();
int& por_referencia();
int&& prestada();

// region: variables
int i = 0;
int a[3] = {};
int* p = &i;
int&& r = 42;
S s;
// endregion

void nombres() {
    // region: nombres
    VER(i);
    VER(r);
    VER(42);
    VER("abc");
    VER(nullptr);
    // endregion
}

void llamadas() {
    // region: llamadas
    VER(por_valor());
    VER(por_referencia());
    VER(prestada());
    VER(std::move(i));
    VER(static_cast<int&&>(i));
    // endregion
}

void miembros() {
    // region: miembros
    VER(s.m);
    VER(S{}.m);
    VER(std::move(s).m);
    // endregion
}

void operadores() {
    // region: operadores
    VER(++i);
    VER(i++);
    VER(i = 3);
    VER(i + 1);
    VER(*p);
    VER(&i);
    VER(a[0]);
    VER((i, r));
    VER(i > 0 ? i : r);
    VER(i > 0 ? i : 1);
    // endregion
}

int main(int, char** argv) {
    if (std::strcmp(argv[1], "nombres") == 0) nombres();
    if (std::strcmp(argv[1], "llamadas") == 0) llamadas();
    if (std::strcmp(argv[1], "miembros") == 0) miembros();
    if (std::strcmp(argv[1], "operadores") == 0) operadores();
}
