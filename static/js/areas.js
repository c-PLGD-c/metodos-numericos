let chartArea = null;

function dibujarGraficaArea(curvaF, curvaG, a, b) {
  const canvas = document.getElementById("grafica");
  if (chartArea) chartArea.destroy();

  const datasets = [
    {
      label: "f(x)",
      data: curvaF.filter(p => p.y !== null).map(p => ({ x: p.x, y: p.y })),
      borderColor: "#00D9C0",
      backgroundColor: curvaG ? "transparent" : "rgba(0,217,192,0.15)",
      borderWidth: 2,
      pointRadius: 0,
      fill: !curvaG,
      tension: 0.15
    }
  ];

  if (curvaG) {
    datasets.push({
      label: "g(x)",
      data: curvaG.filter(p => p.y !== null).map(p => ({ x: p.x, y: p.y })),
      borderColor: "#FFB000",
      backgroundColor: "rgba(255,176,0,0.12)",
      borderWidth: 2,
      pointRadius: 0,
      fill: "-1",
      tension: 0.15
    });
  }

  chartArea = new Chart(canvas, {
    type: "line",
    data: { datasets },
    options: {
      responsive: true,
      scales: {
        x: { type: "linear", grid: { color: "#2A3140" }, ticks: { color: "#8B93A3" } },
        y: { grid: { color: "#2A3140" }, ticks: { color: "#8B93A3" } }
      },
      plugins: {
        legend: { labels: { color: "#E8EAED", font: { family: "IBM Plex Mono" } } }
      }
    }
  });
}

async function calcularArea() {
  const funcion = document.getElementById("funcion").value;
  const funcion2Raw = document.getElementById("funcion2").value;
  const funcion2 = funcion2Raw.trim() === "" ? null : funcion2Raw;
  const a = parseFloat(document.getElementById("a").value);
  const b = parseFloat(document.getElementById("b").value);

  const errorBox = document.getElementById("error");
  const resultado = document.getElementById("resultado");
  errorBox.style.display = "none";

  try {
    const resp = await fetch("/api/areas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ funcion, funcion2, a, b })
    });
    const data = await resp.json();

    if (!data.ok) {
      errorBox.textContent = data.error;
      errorBox.style.display = "block";
      resultado.style.display = "none";
      return;
    }

    const r = data.resultado;

    document.getElementById("caso-out").textContent = `Caso ${r.caso} —`;
    document.getElementById("area-out").textContent = `A(R) = ${fmtI(r.area)}`;

    dibujarGraficaArea(r.curva_f, r.curva_g, r.a, r.b);

    resultado.style.display = "block";
  } catch (e) {
    errorBox.textContent = "Error de conexión: " + e.message;
    errorBox.style.display = "block";
  }
}
