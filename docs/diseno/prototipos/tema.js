// Tema claro/oscuro de los prototipos. Se carga en <head>, sin defer, para
// evitar el parpadeo. Guarda la elección en localStorage; sin elección sigue
// a prefers-color-scheme.
(function () {
  var KEY = "portal-pisos-tema";
  var root = document.documentElement;

  function guardado() {
    try {
      return localStorage.getItem(KEY);
    } catch (e) {
      return null;
    }
  }

  function aplicar(tema) {
    root.classList.toggle("dark", tema === "dark");
    var boton = document.getElementById("tema-toggle");
    if (boton) {
      boton.textContent = tema === "dark" ? "Tema claro" : "Tema oscuro";
      boton.setAttribute("aria-pressed", String(tema === "dark"));
    }
  }

  function actual() {
    return (
      guardado() ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light")
    );
  }

  aplicar(actual());

  document.addEventListener("DOMContentLoaded", function () {
    aplicar(actual());
    var boton = document.getElementById("tema-toggle");
    if (!boton) return;
    boton.addEventListener("click", function () {
      var siguiente = root.classList.contains("dark") ? "light" : "dark";
      try {
        localStorage.setItem(KEY, siguiente);
      } catch (e) {
        // Sin almacenamiento: el cambio dura lo que la página.
      }
      aplicar(siguiente);
    });
  });
})();
