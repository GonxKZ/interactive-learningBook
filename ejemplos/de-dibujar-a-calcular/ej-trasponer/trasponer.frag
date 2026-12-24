#version 300 es
precision highp float;
uniform highp sampler2D a;
out float color;

void main() {
    ivec2 punto = ivec2(gl_FragCoord.xy);
    color = texelFetch(a, punto.yx, 0).r;
}
