"""
Lanza un programa de Python con quien lo sigue dentro, espera a que acabe y junta lo que ha anotado.

    observar_python.py <configuracion.json>

El programa escribe en un archivo, sin búfer, para que cada línea aparezca en el instante en que se escribe.
"""

import json
import os
import signal
import subprocess
import sys

with open(sys.argv[1], encoding='utf-8') as archivo:
    CONFIGURACION = json.load(archivo)

TALLER = os.path.dirname(os.path.abspath(sys.argv[1]))
CONFIGURACION['apuntes'] = os.path.join(TALLER, 'apuntes.jsonl')
CONFIGURACION['salida'] = os.path.join(TALLER, 'salida.txt')
CONFIGURACION['vidas'] = os.path.join(TALLER, 'vidas.so')
PARA_EL_PROGRAMA = os.path.join(TALLER, 'seguir.json')
with open(PARA_EL_PROGRAMA, 'w', encoding='utf-8') as archivo:
    json.dump(CONFIGURACION, archivo)

entorno = {
    **os.environ,
    'ESTRATOS_SEGUIR': PARA_EL_PROGRAMA,
    'PYTHONPATH': TALLER,
    'PYTHONUNBUFFERED': '1',
    'PYTHONDONTWRITEBYTECODE': '1',
}
fin, codigo = 'termina', None
with open(CONFIGURACION['salida'], 'wb') as salida:
    programa = subprocess.Popen(
        ['/bin/bash', '-c', f'exec {CONFIGURACION["programa"]}'],
        stdin=subprocess.DEVNULL,
        stdout=salida,
        stderr=subprocess.STDOUT,
        env=entorno,
    )
    try:
        codigo = programa.wait(CONFIGURACION['segundos'])
    except subprocess.TimeoutExpired:
        programa.kill()
        programa.wait()
        fin = 'tiempo'

apuntes = []
if os.path.exists(CONFIGURACION['apuntes']):
    with open(CONFIGURACION['apuntes'], encoding='utf-8', errors='surrogatepass') as archivo:
        # Si se ha cortado mientras escribía, la última línea está a medias.
        apuntes = [json.loads(linea) for linea in archivo if linea.endswith('\n')]
ultimo = apuntes[-1] if apuntes else {}
if not apuntes and fin == 'termina':
    ultimo = {
        'problema': 'Python no ha cargado al observador: hace falta la versión 3.13 o una posterior, y sin «-I», «-E» ni «-S»'
    }
if 'fin' in ultimo:
    fin = ultimo['fin']
with open(CONFIGURACION['salida'], encoding='utf-8', errors='replace') as archivo:
    escrito = archivo.read()

seguido = fin != 'termina'
with open(os.path.join(TALLER, 'resultado.json'), 'w', encoding='utf-8') as archivo:
    json.dump(
        {
            'instantes': [uno for uno in apuntes if 'pila' in uno],
            'fin': fin,
            'codigo': None if seguido or codigo < 0 else codigo,
            'senal': None if seguido or codigo >= 0 else signal.Signals(-codigo).name,
            'salida': escrito,
            'problema': ultimo.get('problema'),
        },
        archivo,
    )
