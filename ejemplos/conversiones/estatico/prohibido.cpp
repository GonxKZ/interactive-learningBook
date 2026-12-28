float ver(int* p) { return *static_cast<float*>(p); }
int quitar(int const* p) { return *static_cast<int*>(p); }
int partir(double d) { return reinterpret_cast<int>(d); }
int* cambiar(float const* p) { return const_cast<int*>(p); }
