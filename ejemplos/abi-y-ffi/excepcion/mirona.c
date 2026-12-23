#define _GNU_SOURCE
#include <dlfcn.h>
#include <stdio.h>
#include <unwind.h>

typedef _Unwind_Reason_Code rutina(
    int, _Unwind_Action, _Unwind_Exception_Class,
    struct _Unwind_Exception *, struct _Unwind_Context *);

// region: rutina
_Unwind_Reason_Code __gxx_personality_v0(
    int version, _Unwind_Action accion, _Unwind_Exception_Class clase,
    struct _Unwind_Exception *excepcion, struct _Unwind_Context *marco) {
    rutina *buena = (rutina *)dlsym(RTLD_NEXT, "__gxx_personality_v0");
    _Unwind_Reason_Code dice =
        buena(version, accion, clase, excepcion, marco);

    Dl_info funcion;
    dladdr((void *)_Unwind_GetIP(marco), &funcion);
    if (!funcion.dli_sname) return dice;  // no es de `programa`
    printf("%s %s: %s\n",
           accion & _UA_SEARCH_PHASE ? "busca " : "limpia",
           funcion.dli_sname,
           dice == _URC_HANDLER_FOUND     ? "aquí se captura"
           : dice == _URC_INSTALL_CONTEXT ? "hay trabajo"
                                          : "nada, sigue");
    return dice;
}
// endregion
