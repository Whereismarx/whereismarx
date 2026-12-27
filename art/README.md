The building in the background, as code. Not part of the website build.

1. `gcc -O3 -march=native -ffast-math -fopenmp building.c -o m -lm`
2. `python3 cel.py wide,tall` (needs numpy, opencv-python, pycairo) draws wide/tall, night/day as PNG.
3. Save them as WebP in `public/images/scene/`.

`./m win` prints the position of every visible window pane; src/components/Scene.astro holds the ones used for essays.
