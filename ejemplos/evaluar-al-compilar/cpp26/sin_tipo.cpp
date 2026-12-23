constexpr int leer(const void* p) {
    return *static_cast<const int*>(p);
}
constexpr int nota = 7;
static_assert(leer(&nota) == 7);
