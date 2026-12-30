#define PY_SSIZE_T_CLEAN
#include <Python.h>

/* Devuelve el primer elemento de una lista. */

// region: mal
static PyObject *mal(PyObject *modulo, PyObject *lista) {
    PyObject *primero = PyList_GetItem(lista, 0);   /* prestada */
    return primero;                /* la da como si fuera suya */
}
// endregion

// region: bien
static PyObject *bien(PyObject *modulo, PyObject *lista) {
    PyObject *primero = PyList_GetItem(lista, 0);   /* prestada */
    return Py_XNewRef(primero);          /* ahora hay una más */
}
// endregion

// region: fuga
static PyObject *fuga(PyObject *modulo, PyObject *lista) {
    PyObject *primero = PySequence_GetItem(lista, 0); /* propia */
    if (primero == NULL)
        return NULL;
    Py_RETURN_NONE;                   /* y nadie la suelta */
}
// endregion

static PyMethodDef metodos[] = {
    {"mal", mal, METH_O, NULL},
    {"bien", bien, METH_O, NULL},
    {"fuga", fuga, METH_O, NULL},
    {NULL, NULL, 0, NULL},
};

static struct PyModuleDef modulo = {
    PyModuleDef_HEAD_INIT, "prestar", NULL, -1, metodos,
};

PyMODINIT_FUNC PyInit_prestar(void) {
    return PyModule_Create(&modulo);
}
