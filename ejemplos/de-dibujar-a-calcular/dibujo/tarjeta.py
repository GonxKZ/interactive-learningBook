"""Lo justo de OpenGL ES para dibujar sin ventana, en la GPU de NVIDIA, sobre una textura de números."""

import ctypes as c
from array import array

egl, gl = c.CDLL("libEGL.so.1"), c.CDLL("libGLESv2.so.2")
egl.eglGetProcAddress.restype = egl.eglCreateContext.restype = c.c_void_p
gl.glGetString.restype = c.c_char_p

TEXTURA, FLOTANTE, UN_NUMERO, ROJO = 0x0DE1, 0x1406, 0x822E, 0x1903
VERTICES, FRAGMENTOS = 0x8B31, 0x8B30


def _de_egl(nombre, *tipos):
    return c.CFUNCTYPE(*tipos)(egl.eglGetProcAddress(nombre))


def enciende():
    """Crea un contexto en la primera tarjeta y dice cuál es."""
    tarjetas, cuantas = (c.c_void_p * 8)(), c.c_int()
    _de_egl(b"eglQueryDevicesEXT", c.c_uint, c.c_int, c.c_void_p, c.c_void_p)(8, tarjetas, c.byref(cuantas))
    abre = _de_egl(b"eglGetPlatformDisplayEXT", c.c_void_p, c.c_uint, c.c_void_p, c.c_void_p)
    pantalla = c.c_void_p(abre(0x313F, tarjetas[0], None))
    egl.eglInitialize(pantalla, None, None)
    egl.eglBindAPI(0x30A0)
    config, n = c.c_void_p(), c.c_int()
    egl.eglChooseConfig(pantalla, (c.c_int * 5)(0x3040, 0x40, 0x3033, 1, 0x3038), c.byref(config), 1, c.byref(n))
    contexto = egl.eglCreateContext(pantalla, config, None, (c.c_int * 3)(0x3098, 3, 0x3038))
    assert egl.eglMakeCurrent(pantalla, None, None, c.c_void_p(contexto)), "no hay tarjeta"
    gl.glPixelStorei(0x0CF5, 1)
    gl.glPixelStorei(0x0D05, 1)
    cual = gl.glGetString(0x1F01).decode().split("/")[0]
    assert "NVIDIA" in cual, f"dibujaría {cual}, que no es la GPU del libro"
    return cual


def textura(lado, numeros=None):
    """Una imagen cuadrada en la que cada punto es un `float`."""
    cual = c.c_uint()
    gl.glGenTextures(1, c.byref(cual))
    gl.glBindTexture(TEXTURA, cual)
    datos = None if numeros is None else array("f", numeros).tobytes()
    gl.glTexImage2D(TEXTURA, 0, UN_NUMERO, lado, lado, 0, ROJO, FLOTANTE, datos)
    for filtro in (0x2800, 0x2801):  # sin mezclar cada punto con los de al lado
        gl.glTexParameteri(TEXTURA, filtro, 0x2600)
    return cual, lado


def programa(archivo):
    """Compila `rectangulo.vert` y el programa de fragmentos que se le dé."""
    entero = gl.glCreateProgram()
    for clase, nombre in (VERTICES, "rectangulo.vert"), (FRAGMENTOS, archivo):
        parte = gl.glCreateShader(clase)
        texto = open(nombre, "rb").read()
        gl.glShaderSource(parte, 1, c.byref(c.c_char_p(texto)), None)
        gl.glCompileShader(parte)
        bien = c.c_int()
        gl.glGetShaderiv(parte, 0x8B81, c.byref(bien))
        if not bien.value:
            queja = c.create_string_buffer(500)
            gl.glGetShaderInfoLog(parte, 500, None, queja)
            raise SystemExit(f"{nombre} no compila\n{queja.value.decode().strip()}")
        gl.glAttachShader(entero, parte)
    gl.glLinkProgram(entero)
    return entero


def dibuja(entero, destino, **entradas):
    """Dibuja un rectángulo que ocupa todo `destino`. Las entradas son texturas."""
    cual, lado = destino
    lienzo = c.c_uint()
    gl.glGenFramebuffers(1, c.byref(lienzo))
    gl.glBindFramebuffer(0x8D40, lienzo)
    gl.glFramebufferTexture2D(0x8D40, 0x8CE0, TEXTURA, cual, 0)
    gl.glUseProgram(entero)
    for sitio, (nombre, (entrada, _)) in enumerate(entradas.items()):
        gl.glActiveTexture(0x84C0 + sitio)
        gl.glBindTexture(TEXTURA, entrada)
        gl.glUniform1i(gl.glGetUniformLocation(entero, nombre.encode()), sitio)
    gl.glViewport(0, 0, lado, lado)
    gl.glDrawArrays(5, 0, 4)


def lee(origen):
    """Trae a la CPU los números de la textura en la que se acaba de dibujar."""
    _, lado = origen
    numeros = (c.c_float * (lado * lado))()
    gl.glReadPixels(0, 0, lado, lado, ROJO, FLOTANTE, numeros)
    return numeros
