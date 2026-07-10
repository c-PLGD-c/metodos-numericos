async function calcularTrapecio() {
  const funcion = document.getElementById("funcion").value;
  const a = parseFloat(document.getElementById("a").value);
  const b = parseFloat(document.getElementById("b").value);
  const n = parseInt(document.getElementById("n").value);

  const errorBox = document.getElementById("error");
  const resultado = document.getElementById("resultado");
  errorBox.style.display = "none";

  try {
    const resp = await fetch("/api/trapecio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ funcion, a, b, n })
    });
    const data = await resp.json();

    if (!data.ok) {
      errorBox.textContent = data.error;
      errorBox.style.display = "block";
      resultado.style.display = "none";
      return;
    }

    const r = data.resultado;

    const tbody = document.querySelector("#tabla-trapecio tbody");
    tbody.innerHTML = "";
    r.tabla.forEach(fila => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${fila.i}</td><td>${fmtI(fila.xi)}</td><td>${fmtI(fila.fi)}</td>`;
      tbody.appendChild(tr);
    });

    document.getElementById("h-out").textContent = fmtI(r.h);
    document.getElementById("integral-out").textContent = `∫f(x)dx ≈ ${fmtI(r.integral)}`;

    dibujarGraficaIntegral(r.curva, r.a, r.b);

    resultado.style.display = "block";
  } catch (e) {
    errorBox.textContent = "Error de conexión: " + e.message;
    errorBox.style.display = "block";
  }
}
