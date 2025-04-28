import { configuracionIndicadores, datosProductividad, etiquetasIndicadores } from "./JSONprod.js";

// Registrar el plugin
Chart.register(ChartDataLabels);

document.addEventListener('DOMContentLoaded', function () {
    const anoSelect       = document.getElementById('anoSelect');
    const mesSelect       = document.getElementById('mesSelect');
    const indicadorSelect = document.getElementById('indicadorSelect');
    const ctx             = document.getElementById('productividadChart').getContext('2d');
    let chart;

    // Inicializar selects y gráfico
    inicializarSelects();

    // Event listeners para los selects
    anoSelect.addEventListener('change', () => {
        cargarMeses();
        cargarIndicadores();
        actualizarGrafico();
    });

    mesSelect.addEventListener('change', () => {
        cargarIndicadores();
        actualizarGrafico();
    });

    indicadorSelect.addEventListener('change', actualizarGrafico);

    function inicializarSelects() {
        cargarAnos();
        cargarMeses();
        cargarIndicadores();
        actualizarGrafico(); // Inicializar el gráfico por primera vez
    }

    function cargarAnos() {
        Object.keys(datosProductividad).forEach(ano => {
            let option = new Option(ano, ano);
            anoSelect.add(option);
        });
    }

    function cargarMeses() {
        const meses = datosProductividad[anoSelect.value];
        mesSelect.innerHTML = ''; // Limpiar meses existentes
        Object.keys(meses).forEach(mes => {
            let option = new Option(mes, mes);
            mesSelect.add(option);
        });
    }

    function cargarIndicadores() {
        indicadorSelect.innerHTML = ''; // Limpiar indicadores existentes
        etiquetasIndicadores.forEach((etiqueta, index) => {
            let option = new Option(etiqueta, index); // Usar el índice como valor
            indicadorSelect.add(option);
        });
    }

    function actualizarGrafico() {
        const ano  = anoSelect.value;
        const mes  = mesSelect.value;
        const idx  = parseInt(indicadorSelect.value);
        const datos = datosProductividad[ano][mes];

        if (chart) chart.destroy(); // Destruye el gráfico anterior

        const configuracionActual = configuracionIndicadores[ano][mes][idx];

        let datosFiltrados = datos.map(item => ({
            unidad: item.unidad,
            valor: item.indicador[idx] || 0
        }))
        .filter(item => item.valor !== 0)
        .sort((a, b) => b.valor - a.valor);

        const backgroundColors = datosFiltrados.map(item => {
            const valor = item.valor;
            if (idx === 0) {
                if (valor > configuracionActual.umbralSuperior || valor <= 10) {
                    return configuracionActual.backgroundColors[0];
                } else if (valor > 10 && valor < configuracionActual.umbralInferior) {
                    return configuracionActual.backgroundColors[2];
                } else {
                    return configuracionActual.backgroundColors[1];
                }
            } else if (idx === 25) {
                if (valor > configuracionActual.umbralSuperior || valor <= configuracionActual.valorMinimoRojo) {
                    return configuracionActual.backgroundColors[0];
                } else if (valor >= configuracionActual.umbralInferior) {
                    return configuracionActual.backgroundColors[1];
                } else {
                    return configuracionActual.backgroundColors[2];
                }
            } else {
                if (valor > configuracionActual.umbralSuperior)      return configuracionActual.backgroundColors[0];
                else if (valor >= configuracionActual.umbralInferior) return configuracionActual.backgroundColors[1];
                else                                                   return configuracionActual.backgroundColors[2];
            }
        });

        const borderColors = backgroundColors;

        chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: datosFiltrados.map(item => item.unidad),
                datasets: [{
                    label: etiquetasIndicadores[idx],
                    data: datosFiltrados.map(item => item.valor),
                    backgroundColor: backgroundColors,
                    borderColor: borderColors,
                    borderWidth: 2,
                    clip: false            // permite que las etiquetas se “salgan”
                }]
            },
            options: {
                layout: {
                    padding: {
                        top:    0,
                        bottom: 0,
                        left:   0,
                        right:  60  // suficiente espacio para los data‑labels
                    }
                },
                indexAxis: 'y',
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: { stepSize: 2 }
                    },
                    y: {
                        ticks: {
                            autoSkip:  false,
                            maxRotation: 0,
                            minRotation: 0
                        },
                        barThickness: 20
                    }
                },
                plugins: {
                    legend: {
                        labels: {
                            font: { family: 'Montserrat' }
                        }
                    },
                    annotation: {
                        annotations: {
                            lineXSuperior: {
                                type: 'line',
                                xMin: configuracionActual.umbralSuperior,
                                xMax: configuracionActual.umbralSuperior,
                                borderColor: configuracionActual.colorSuperior,
                                borderWidth: 1.5,
                            },
                            lineXInferior: {
                                type: 'line',
                                xMin: configuracionActual.umbralInferior,
                                xMax: configuracionActual.umbralInferior,
                                borderColor: configuracionActual.colorInferior,
                                borderWidth: 1,
                                borderDash: [5, 5]
                            }
                        }
                    },
                    datalabels: {
                        anchor: 'end',
                        align:  'right',
                        color:  '#333',
                        font:   {
                            weight: 'bold',
                            size:   12,
                            family: 'Montserrat'
                        },
                        formatter: value => value
                    }
                }
            },
            plugins: [ ChartDataLabels ] // Registrar el plugin
        });
    }
});
