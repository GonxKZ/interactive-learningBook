#version 460 core
flat in uvec2 quien;
out uvec2 visto;  // el objeto y el triángulo, y nada del color
void main() { visto = quien; }
