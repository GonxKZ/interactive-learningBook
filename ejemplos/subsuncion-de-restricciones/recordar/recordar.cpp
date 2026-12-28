template <typename T>
concept Completo = requires { sizeof(T); };

struct Ficha;
static_assert(!Completo<Ficha>);

struct Ficha { int hoja; };
static_assert(sizeof(Ficha) == 4);
static_assert(Completo<Ficha>);
