template <typename T>
int doble(T x) { return x + x; }

template <>
#ifdef EN_LINEA
inline
#endif
int doble(bool) { return 0; }
