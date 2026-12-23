template <typename A, typename B>
struct Cruce {};
template <typename A, typename B>
struct Cruce<A*, B> {};
template <typename A, typename B>
struct Cruce<A, B*> {};

#ifdef ARREGLO
template <typename A, typename B>
struct Cruce<A*, B*> {};
#endif

int main() {
    Cruce<int*, int> uno;
    Cruce<int, int*> otro;
    Cruce<int*, int*> los_dos;
    (void)uno, (void)otro, (void)los_dos;
}
