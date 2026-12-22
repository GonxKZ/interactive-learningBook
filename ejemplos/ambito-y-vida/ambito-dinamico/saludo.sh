saludo="buenas, mundo"

lee()      { echo "lee ve: $saludo"; }
envuelve() { local saludo="hola desde envuelve"; lee; }

lee
envuelve
lee
