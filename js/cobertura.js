import { datos, detalles } from './JSONdatos.js';

document.addEventListener('DOMContentLoaded', function () {
    // Contenedores de las pestañas
    const yearTabsContainer = document.getElementById('yearTabsCobertura');
    const coberturasVizTitleElement = document.getElementById('coberturasVisualizationTitle');
    const monthTabsContainer = document.getElementById('monthTabsCobertura');
    const unitTabsContainer = document.getElementById('unitTabsCobertura');
    const ageGroupTabsContainer = document.getElementById('ageGroupTabsCobertura');

    // Elementos para gráficos y detalles
    const cardsGrid = document.getElementById('cardsGrid');
    const tarjetaDetalleInfo = document.getElementById('detalleInfo');
    const textoDetalle = document.getElementById('textoDetalle');

    // Almacenamiento de selecciones actuales
    let selectedYear, selectedMonth, selectedUnit, selectedAgeGroup;

    const coloresPorGrupoEdad = {
        'Niño': '#239B56',
        'Adolescente': '#1F618D',
        'Mujer': '#C0392B',
        'Hombre': '#566573',
        'Adulto Mayor': '#F39C12',
        'Toda la Unidad': '#FF00B4', // Color para el radar consolidado
        'Todos los grupos': '#7f8c8d' // Un color neutro para la pestaña en sí
    };

    const monthOrder = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    // --- FUNCIONES PARA CARGAR PESTAÑAS ---
    function cargarAnosTabs() {
        yearTabsContainer.innerHTML = '';
        const anos = Object.keys(datos).sort((a, b) => parseInt(b) - parseInt(a));

        if (anos.length > 0) {
            selectedYear = selectedYear || anos[0];

            anos.forEach(ano => {
                const li = document.createElement('li');
                li.textContent = ano;
                li.dataset.year = ano;
                if (ano === selectedYear) {
                    li.classList.add('active');
                }
                li.addEventListener('click', function () {
                    yearTabsContainer.querySelector('.active')?.classList.remove('active');
                    this.classList.add('active');
                    selectedYear = this.dataset.year;
                    selectedMonth = null;
                    selectedUnit = null;
                    selectedAgeGroup = null;
                    cargarMesesTabs();
                });
                yearTabsContainer.appendChild(li);
            });
            cargarMesesTabs();
        }
    }

    function cargarMesesTabs() {
        monthTabsContainer.innerHTML = '';
        unitTabsContainer.innerHTML = '';
        ageGroupTabsContainer.innerHTML = '';
        cardsGrid.innerHTML = '';

        if (!selectedYear || !datos[selectedYear]) {
            selectedMonth = null;
            selectedUnit = null;
            selectedAgeGroup = null;
            actualizarGraficos();
            return;
        }

        const meses = Object.keys(datos[selectedYear]).sort((a, b) => monthOrder.indexOf(a) - monthOrder.indexOf(b));

        if (meses.length > 0) {
            selectedMonth = selectedMonth && datos[selectedYear][selectedMonth] ? selectedMonth : meses[0];

            meses.forEach(mes => {
                const li = document.createElement('li');
                li.textContent = mes;
                li.dataset.month = mes;
                if (mes === selectedMonth) {
                    li.classList.add('active');
                }
                li.addEventListener('click', function () {
                    monthTabsContainer.querySelector('.active')?.classList.remove('active');
                    this.classList.add('active');
                    selectedMonth = this.dataset.month;
                    selectedUnit = null;
                    selectedAgeGroup = null;
                    cargarUnidadesTabs();
                });
                monthTabsContainer.appendChild(li);
            });
            cargarUnidadesTabs();
        } else {
            selectedMonth = null;
            selectedUnit = null;
            selectedAgeGroup = null;
            actualizarGraficos();
        }
    }

    function cargarUnidadesTabs() {
        unitTabsContainer.innerHTML = '';
        ageGroupTabsContainer.innerHTML = '';
        cardsGrid.innerHTML = '';

        if (!selectedYear || !selectedMonth || !datos[selectedYear]?.[selectedMonth]) {
            selectedUnit = null;
            selectedAgeGroup = null;
            actualizarGraficos();
            return;
        }

        const unidades = datos[selectedYear][selectedMonth].map(u => u.nombre).sort();

        if (unidades.length > 0) {
            const unidadPreviamenteSeleccionada = selectedUnit;
            selectedUnit = unidades.includes(unidadPreviamenteSeleccionada) ? unidadPreviamenteSeleccionada : unidades[0];

            unidades.forEach(unidadNombre => {
                const li = document.createElement('li');
                li.textContent = unidadNombre;
                li.dataset.unit = unidadNombre;
                if (unidadNombre === selectedUnit) {
                    li.classList.add('active');
                }
                li.addEventListener('click', function () {
                    unitTabsContainer.querySelector('.active')?.classList.remove('active');
                    this.classList.add('active');
                    selectedUnit = this.dataset.unit;
                    selectedAgeGroup = null;
                    cargarGruposEdadTabs();
                });
                unitTabsContainer.appendChild(li);
            });
            cargarGruposEdadTabs();
        } else {
            selectedUnit = null;
            selectedAgeGroup = null;
            actualizarGraficos();
        }
    }

    function cargarGruposEdadTabs() {
        ageGroupTabsContainer.innerHTML = '';
        cardsGrid.innerHTML = '';

        if (!selectedYear || !selectedMonth || !selectedUnit) {
            selectedAgeGroup = null;
            actualizarGraficos();
            return;
        }

        const unidadData = datos[selectedYear]?.[selectedMonth]?.find(u => u.nombre === selectedUnit);
        if (!unidadData || !unidadData.gruposEdad) {
            selectedAgeGroup = null;
            actualizarGraficos();
            return;
        }

        const ordenGruposDemograficos = ['Niño', 'Adolescente', 'Mujer', 'Hombre', 'Adulto Mayor'];
        const gruposDemograficosExistentes = ordenGruposDemograficos.filter(g => unidadData.gruposEdad[g]);

        const opcionesPestanas = ['Todos los grupos'];
        if (unidadData.gruposEdad['Toda la Unidad']) {
            opcionesPestanas.push('Toda la Unidad');
        }
        opcionesPestanas.push(...gruposDemograficosExistentes);

        const grupoPreviamenteSeleccionado = selectedAgeGroup;
        selectedAgeGroup = opcionesPestanas.includes(grupoPreviamenteSeleccionado) ? grupoPreviamenteSeleccionado : 'Todos los grupos';

        opcionesPestanas.forEach(grupoNombre => {
            const li = document.createElement('li');
            li.textContent = grupoNombre.replace(/([A-Z])/g, ' $1').replace(/^Todos /, 'Todos ').trim();
            li.dataset.agegroup = grupoNombre;
            if (grupoNombre === selectedAgeGroup) {
                li.classList.add('active');
            }
            li.addEventListener('click', function () {
                ageGroupTabsContainer.querySelector('.active')?.classList.remove('active');
                this.classList.add('active');
                selectedAgeGroup = this.dataset.agegroup;
                actualizarGraficos();
            });
            ageGroupTabsContainer.appendChild(li);
        });
        actualizarGraficos();
    }

    // --- FUNCIÓN PRINCIPAL PARA ACTUALIZAR GRÁFICOS ---
    function actualizarGraficos() {
        d3.select(cardsGrid).selectAll('.card').remove();

        if (coberturasVizTitleElement) {
            if (selectedYear && selectedMonth && selectedUnit) {
                let titleText = `Coberturas PREVENIMSS para ${selectedUnit}`;

                if (selectedAgeGroup) {
                    // Formatear el nombre del grupo de edad para mostrarlo (ej. "Adulto Mayor" en lugar de "AdultoMayor")
                    const displayAgeGroup = selectedAgeGroup.replace(/([A-Z](?=[a-z]))/g, ' $1').trim();

                    if (selectedAgeGroup === 'Todos los grupos') {
                        titleText += " - Resumen General por Grupos";
                    } else {
                        // Para "Toda la Unidad" o grupos específicos como "Niño", "Adolescente"
                        titleText += ` - ${displayAgeGroup}`;
                    }
                }

                titleText += ` (${selectedMonth} ${selectedYear})`;
                coberturasVizTitleElement.textContent = titleText;
            } else {
                // Texto por defecto o mientras no se completan los filtros
                coberturasVizTitleElement.textContent = 'Coberturas PREVENIMSS';
            }
        }


        if (!selectedYear || !selectedMonth || !selectedUnit || !selectedAgeGroup) {
            cardsGrid.innerHTML = '<p class="no-data-message" style="text-align:center; padding: 20px;">Por favor, complete todas las selecciones de filtros para mostrar los datos.</p>';
            return;
        }

        const unidadDatos = datos[selectedYear]?.[selectedMonth]?.find(u => u.nombre === selectedUnit);

        if (!unidadDatos || !unidadDatos.gruposEdad) { // Verificación añadida para gruposEdad
            cardsGrid.innerHTML = `<p class="no-data-message" style="text-align:center; padding: 20px;">No hay datos de grupos de edad para la unidad ${selectedUnit} en ${selectedMonth} de ${selectedYear}.</p>`;
            return;
        }

        if (selectedAgeGroup === 'Todos los grupos') {
            const ordenGruposDemograficos = ['Niño', 'Adolescente', 'Mujer', 'Hombre', 'Adulto Mayor'];
            const gruposAMostrarIndividuales = ordenGruposDemograficos.filter(g => unidadDatos.gruposEdad[g]);

            let graficosRenderizados = 0;

            gruposAMostrarIndividuales.forEach(grupo => {
                const datosDeEsteGrupo = unidadDatos.gruposEdad[grupo];
                if (datosDeEsteGrupo && datosDeEsteGrupo.valores && datosDeEsteGrupo.labels) {
                    crearRadarChart(grupo, datosDeEsteGrupo, selectedUnit, selectedMonth, selectedYear);
                    graficosRenderizados++;
                }
            });

            // AÑADIDO: Mostrar también el gráfico de "Toda la Unidad" si existe
            const datosTodaLaUnidad = unidadDatos.gruposEdad['Toda la Unidad'];
            if (datosTodaLaUnidad && datosTodaLaUnidad.valores && datosTodaLaUnidad.labels) {
                crearRadarChart('Toda la Unidad', datosTodaLaUnidad, selectedUnit, selectedMonth, selectedYear);
                graficosRenderizados++;
            }

            if (graficosRenderizados === 0) {
                cardsGrid.innerHTML = `<p class="no-data-message" style="text-align:center; padding: 20px;">No hay grupos demográficos para mostrar en ${selectedUnit}.</p>`;
            }

        } else { // Caso para 'Toda la Unidad' (si se selecciona directamente) o un grupo demográfico específico
            const datosGrupoSeleccionado = unidadDatos.gruposEdad[selectedAgeGroup];
            if (datosGrupoSeleccionado && datosGrupoSeleccionado.valores && datosGrupoSeleccionado.labels) {
                crearRadarChart(selectedAgeGroup, datosGrupoSeleccionado, selectedUnit, selectedMonth, selectedYear);
            } else {
                cardsGrid.innerHTML = `<p class="no-data-message" style="text-align:center; padding: 20px;">No hay datos disponibles para '${selectedAgeGroup.replace(/([A-Z])/g, ' $1').trim()}' en la selección actual.</p>`;
            }
        }
    }

    // --- CREAR GRÁFICO RADAR (D3.js) ---
    function crearRadarChart(grupoEdad, datosGrupo, unidadMedica, mes, ano) {
        const width = 280, height = 280;
        const radius = Math.min(width, height) / 2 - 45;

        const card = d3.select(cardsGrid)
            .append('div')
            .attr('class', 'card')
            .style('width', `${width + 20}px`)
            .style('height', `${height + 120}px`) // Esto haría la tarjeta de 380px de alto
            .on('mouseenter', (event) => mostrarDetalles(event, grupoEdad, datosGrupo, unidadMedica, mes, ano))
            .on('mouseleave', () => tarjetaDetalleInfo.style.display = 'none');

        card.append("div")
            .attr("class", "card-title")
            .style("color", coloresPorGrupoEdad[grupoEdad] || '#333')
            .html(`
                <h3>${grupoEdad.replace(/([A-Z])/g, ' $1').trim()}</h3>
                <small>${unidadMedica} - ${mes} ${ano}</small>
            `);

        const svg = card.append('svg')
            .attr('width', width)
            .attr('height', height)
            .append('g')
            .attr('transform', `translate(${width / 2}, ${height / 2})`);

        const maxValor = Math.max(100, d3.max(datosGrupo.valores) || 100);
        const escala = d3.scaleLinear().domain([0, maxValor]).range([0, radius]);
        const anguloSlice = (2 * Math.PI) / datosGrupo.labels.length;

        const line = d3.lineRadial()
            .angle((_, i) => anguloSlice * i)
            .radius(d => escala(d))
            .curve(d3.curveLinearClosed);

        svg.selectAll(".axis")
            .data(datosGrupo.labels)
            .enter().append("line")
            .attr("x1", 0).attr("y1", 0)
            .attr("x2", (_, i) => Math.sin(anguloSlice * i) * radius)
            .attr("y2", (_, i) => -Math.cos(anguloSlice * i) * radius)
            .attr("stroke", "#CDCDCD")
            .attr("stroke-width", 1)
            .attr("stroke-dasharray", "3 3");

        const niveles = 5;
        for (let j = 0; j < niveles; j++) {
            svg.append("circle")
                .attr("cx", 0)
                .attr("cy", 0)
                .attr("r", (radius / niveles) * (j + 1))
                .style("fill", "none")
                .style("stroke", "#CDCDCD")
                .style("stroke-dasharray", "1 2")
                .style("stroke-width", 0.5);
        }

        const valoresDesdeCentro = new Array(datosGrupo.valores.length).fill(0);
        const path = svg.append("path")
            .datum(valoresDesdeCentro)
            .attr("d", line)
            .attr("fill", coloresPorGrupoEdad[grupoEdad] || '#3498db')
            .attr("fill-opacity", 0)
            .attr("stroke", coloresPorGrupoEdad[grupoEdad] || '#3498db')
            .attr("stroke-width", 2.5);

        path.transition()
            .duration(1000)
            .ease(d3.easeCubicOut)
            .attrTween("d", function () {
                const interpolador = d3.interpolate(valoresDesdeCentro, datosGrupo.valores);
                return t => line(interpolador(t));
            })
            .style("fill-opacity", 0.3);

        svg.selectAll(".punto-dato")
            .data(datosGrupo.valores)
            .enter().append("circle")
            .attr("class", "punto-dato")
            .attr("cx", (d, i) => Math.sin(anguloSlice * i) * escala(d))
            .attr("cy", (d, i) => -Math.cos(anguloSlice * i) * escala(d))
            .attr("r", 3.5)
            .attr("fill", "white")
            .attr("stroke", coloresPorGrupoEdad[grupoEdad] || '#3498db')
            .attr("stroke-width", 1.5)
            .style("opacity", 0)
            .transition()
            .delay(800)
            .style("opacity", 1);
        // NUEVO: Añadir etiquetas de valor para cada punto del radar
        svg.selectAll(".valor-punto-etiqueta")
            .data(datosGrupo.valores)
            .enter().append("text")
            .attr("class", "valor-punto-etiqueta")
            .attr("x", function (d, i) {
                const offset = 12; // Desplazamiento hacia afuera del punto. Ajusta según sea necesario.
                return Math.sin(anguloSlice * i) * (escala(d) + offset);
            })
            .attr("y", function (d, i) {
                const offset = 12; // Desplazamiento hacia afuera del punto.
                // Pequeño ajuste vertical para mejorar el centrado visual del texto.
                // El valor '3' puede variar según la fuente y tamaño.
                return -Math.cos(anguloSlice * i) * (escala(d) + offset) + 3;
            })
            .text(function (d) {
                return d.toFixed(1); // Muestra el valor con un decimal. Ejemplo: 78.9
            })
            .style("font-size", "12px") // Tamaño de fuente pequeño para no saturar.
            .style("font-family", "Montserrat, sans-serif") // Mantener consistencia de fuente.
            .style("fill", function () {
                // Usar un color más oscuro que el del polígono del radar para buena legibilidad.
                const colorBase = coloresPorGrupoEdad[grupoEdad] || '#333333';
                return d3.color(colorBase).darker(0.75);
            })
            .style("text-anchor", "middle") // Centrar el texto horizontalmente en su coordenada 'x'.
            .style("dominant-baseline", "middle") // Centrar el texto verticalmente en su coordenada 'y'.
            .style("pointer-events", "none") // Para que el texto no interfiera con eventos del mouse en los puntos.
            .style("opacity", 0) // Iniciar oculto para la transición.
            .transition()
            .delay(900) // Aparecer un poco después de que los puntos se hayan dibujado.
            .style("opacity", 1); // Mostrar gradualmente.

        svg.selectAll(".label-eje")
            .data(datosGrupo.labels)
            .enter().append("text")
            .attr("class", "label-eje")
            .attr("x", (_, i) => Math.sin(anguloSlice * i) * (radius * 1.20))
            .attr("y", (_, i) => -Math.cos(anguloSlice * i) * (radius * 1.20))
            .text(d => d)
            .style("font-size", "8px")
            .style("font-weight", "500")
            .style("fill", "#444")
            .attr("text-anchor", (d, i) => {
                const angle = (anguloSlice * i) % (2 * Math.PI);
                if (Math.abs(angle - 0) < 0.01 || Math.abs(angle - Math.PI) < 0.01) return "middle";
                if (angle > 0 && angle < Math.PI) return "start";
                return "end";
            })
            .attr("dy", (d, i) => {
                const angle = (anguloSlice * i) % (2 * Math.PI);
                if (Math.abs(angle - Math.PI / 2) < 0.01) return "-0.4em";
                if (Math.abs(angle - 3 * Math.PI / 2) < 0.01) return "1em";
                return "0.35em";
            })
            .style("opacity", 0)
            .transition()
            .delay(800)
            .style("opacity", 1);

        const calcularPromedio = (valores) => {
            if (!valores || valores.length === 0) return "N/A";
            const suma = valores.reduce((a, b) => a + b, 0);
            return (suma / valores.length).toFixed(1);
        };
        const promedio = calcularPromedio(datosGrupo.valores);
        card.append("div")
            .attr("class", "promedio")
            .html(`<span class="promedio-label">Cobertura</span><strong>${promedio}%</strong>`);
    }

    // --- TOOLTIP (Mostrar Detalles) ---
    function mostrarDetalles(event, grupoEdad, datosGrupo, unidadMedica, mes, ano) {
        const detallesGrupo = detalles[grupoEdad] || [];
        let html = "";

        // Dentro de la función mostrarDetalles:
        if (grupoEdad === 'Toda la Unidad') {
            // const detallesTodaLaUnidad = detalles[grupoEdad] || []; // Ya tienes detallesGrupo que es igual
            html = datosGrupo.valores.map((valor, i) => { // Iteramos sobre los valores, usando el índice 'i'
                // Obtenemos la descripción correcta del objeto 'detalles'
                const descripcionItem = detalles[grupoEdad] ? (detalles[grupoEdad][i] || `Dato ${i + 1}`) : `Dato ${i + 1}`;

                // Extraemos el nombre del grupo demográfico real de la descripción para el color del bullet
                // Ejemplo: de "1. Niño", extraemos "Niño"
                let nombreGrupoParaColor = '';
                const partesDescripcion = descripcionItem.split('. ');
                if (partesDescripcion.length > 1) {
                    nombreGrupoParaColor = partesDescripcion[1].trim();
                    // Asegurarse de que "Adulto Mayor" se maneje como una sola clave si así está en coloresPorGrupoEdad
                    if (nombreGrupoParaColor.toLowerCase() === 'adulto mayor') {
                        nombreGrupoParaColor = 'Adulto Mayor';
                    }
                }

                const valorFormateado = valor?.toFixed(1) || 'N/A';

                return `<li>
                    <span class="bullet" style="color:${coloresPorGrupoEdad[nombreGrupoParaColor] || '#7f8c8d'}">●</span>
                    <strong>${descripcionItem}:</strong> 
                    <span class="valor_detalle">${valorFormateado}%</span>
                </li>`;
            }).join('');
        } else {
            // El código para los otros grupos de edad permanece igual
            html = datosGrupo.labels.map((labelAccion, i) => {
                const descripcionAccion = detallesGrupo[i] || labelAccion; // detallesGrupo es detalles[grupoEdad]
                return `<li>
                    <span class="bullet" style="color:${coloresPorGrupoEdad[grupoEdad] || '#7f8c8d'}">●</span>
                    <strong>${descripcionAccion}:</strong> 
                    <span class="valor_detalle">${datosGrupo.valores[i]?.toFixed(1) || 'N/A'}%</span>
                </li>`;
            }).join('');
        }

        const tituloDetalleH1 = document.getElementById('tituloDetalle');
        if (tituloDetalleH1) {
            tituloDetalleH1.innerHTML = `${unidadMedica} - ${grupoEdad.replace(/([A-Z])/g, ' $1').trim()}`;
            tituloDetalleH1.innerHTML += `<br><small style="font-size: 0.8em; color: #ccc;">(${mes} ${ano})</small>`;
        }

        textoDetalle.innerHTML = `<ul>${html}</ul>`;
        tarjetaDetalleInfo.style.display = 'block';

        const currentCard = event.currentTarget;
        const cardRect = currentCard.getBoundingClientRect();
        const tooltipWidth = tarjetaDetalleInfo.offsetWidth;
        const tooltipHeight = tarjetaDetalleInfo.offsetHeight;
        const spacing = 15;
        let left, top;

        if (cardRect.right + tooltipWidth + spacing < window.innerWidth) {
            left = cardRect.right + spacing;
            top = cardRect.top + window.scrollY;
        } else if (cardRect.left - tooltipWidth - spacing > 0) {
            left = cardRect.left - tooltipWidth - spacing;
            top = cardRect.top + window.scrollY;
        } else if (cardRect.bottom + tooltipHeight + spacing < window.innerHeight + window.scrollY) {
            left = cardRect.left;
            top = cardRect.bottom + spacing + window.scrollY;
        } else {
            left = cardRect.left;
            top = cardRect.top - tooltipHeight - spacing + window.scrollY;
        }

        if (top + tooltipHeight > window.innerHeight + window.scrollY) {
            top = window.innerHeight + window.scrollY - tooltipHeight - spacing;
        }
        if (top < window.scrollY) {
            top = window.scrollY + spacing;
        }
        if (left < 0) {
            left = spacing;
        }
        if (left + tooltipWidth > window.innerWidth) {
            left = window.innerWidth - tooltipWidth - spacing;
        }

        tarjetaDetalleInfo.style.position = 'absolute';
        tarjetaDetalleInfo.style.left = `${left}px`;
        tarjetaDetalleInfo.style.top = `${top}px`;
    }

    // --- INICIALIZACIÓN ---
    cargarAnosTabs();
});
