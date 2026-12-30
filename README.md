# Portafolio de Lizardo Del Aguila

Sitio personal de desarrollo web y Android. La portada reúne los proyectos,
el perfil profesional, el currículum y los canales de contacto. Cada proyecto
tiene una página propia en `projects/` con capturas y decisiones de desarrollo.

## Vista local con XAMPP

Copia `index.html`, `404.html`, `assets/`, `projects/`, `robots.txt` y `sitemap.xml`
a `C:\xampp\htdocs` cuando esté libre. Respeta la estructura de carpetas.
Deja `.git/` y `tests/` fuera de la copia pública. Inicia Apache desde el panel de XAMPP.

Abre [la portada](http://localhost/) y [la página de error](http://localhost/404.html).
Desde una ficha, comprueba la vuelta al inicio y la descarga del currículum.
Para esta vista previa basta con Apache.

## Proyectos

Cada ficha se guarda en `projects/<nombre>/index.html`. Las capturas están en
`assets/images/projects/` y el currículum en `assets/docs/cv.pdf`.

Al incorporar un proyecto, enlaza la ficha desde `index.html`, revisa la navegación
entre proyectos y añade la URL canónica a `sitemap.xml`.

## Validación

Con Node.js 22 o superior, abre CMD en la raíz del repositorio que contiene `tests/`.

```cmd
node --check assets/js/main.js
node tests/validate.mjs
```

El validador comprueba referencias locales, secciones, identificadores, metadatos,
mapa del sitio y formato del código. Los enlaces externos se revisan en el navegador.

## Publicación

El sitio está preparado para publicarse en GitHub Pages desde la raíz de [lizardo97.github.io](https://lizardo97.github.io/).
Las rutas de `404.html` parten de la raíz del dominio para que los estilos y el
enlace de inicio funcionen también en direcciones anidadas.
