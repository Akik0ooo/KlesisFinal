(function () {
  const QUIZ_DATA = [
    {
      question: "¡Es sábado por la mañana! ¿Qué plan te suena más divertido?",
      options: [
        { text: "Armar un set de construcción complejo o dibujar un personaje increíble.", category: "Creatividad" },
        { text: "Organizar una salida al parque o ayudar en un evento de caridad.", category: "Social" },
        { text: "Ver un documental de ciencia o aprender un truco nuevo de magia.", category: "Ciencia" },
        { text: "Prefiero jugar en línea con mis amigos.", category: "" }
      ]
    },
    {
      question: "En un videojuego o deporte, ¿qué rol prefieres en tu equipo?",
      options: [
        { text: "El líder que diseña la estrategia para ganar.", category: "Liderazgo" },
        { text: "El explorador que descubre todos los secretos del mapa.", category: "Ciencia" },
        { text: "El 'healer' o soporte que se asegura de que todos estén bien.", category: "Social" },
        { text: "El que personaliza su equipo o uniforme al máximo.", category: "Creatividad" }
      ]
    },
    {
      question: "Si tuvieras que crear algo, ¿qué elegirías?",
      options: [
        { text: "Un robot que limpie tu cuarto automáticamente.", category: "Ciencia" },
        { text: "Una pintura gigante o una canción pegajosa.", category: "Creatividad" },
        { text: "Una app para conectar voluntarios con refugios de animales.", category: "Social" },
        { text: "El guion para una película de aventuras en la selva.", category: "Creatividad" }
      ]
    },
    {
      question: "Cuando te enfrentas a un problema difícil, ¿cuál es tu primera reacción?",
      options: [
        { text: "Investigar en internet y ver tutoriales hasta entenderlo.", category: "Ciencia" },
        { text: "Probar 10 ideas locas a ver si alguna funciona.", category: "Creatividad" },
        { text: "Pedir ayuda o discutirlo con amigos para encontrar una solución juntos.", category: "Social" },
        { text: "Hacer un plan paso a paso para atacarlo de forma organizada.", category: "Liderazgo" }
      ]
    },
    {
      question: "Si tuvieras un superpoder, ¿cuál sería?",
      options: [
        { text: "Súper inteligencia para inventar cosas que cambien el mundo.", category: "Ciencia" },
        { text: "Poder hablar con los animales o curar a la gente.", category: "Social" },
        { text: "Influenciar a grupos grandes para trabajar juntos.", category: "Liderazgo" },
        { text: "Convertir cualquier idea en una obra de arte al instante.", category: "Creatividad" }
      ]
    }
  ];

  const RECOMMENDATIONS = {
    Creatividad: {
      label: "¡Poder creativo!",
      copy: "Tu mente está llena de ideas únicas y te expresas mejor creando. Explora campos como diseño gráfico, producción musical, escritura, moda o arquitectura. ¡El mundo necesita tu visión!",
      careers: ["Diseño gráfico", "Animación", "Arquitectura", "Moda"]
    },
    Social: {
      label: "¡Poder de conexión!",
      copy: "Tienes una gran empatía y te energiza ayudar a otros. Tu camino podría estar en áreas como psicología, enseñanza, medicina, trabajo social o gestión de equipos. ¡Eres un gran apoyo!",
      careers: ["Psicología", "Trabajo social", "Docencia", "Medicina"]
    },
    Ciencia: {
      label: "¡Poder de ingenio!",
      copy: "Te encanta descubrir cómo funcionan las cosas y resolver problemas lógicos. Piensa en carreras STEM: programación, ingeniería, biología, investigación espacial o desarrollo de videojuegos. ¡La innovación es tu destino!",
      careers: ["Ingeniería", "Programación", "Biología", "Robótica"]
    },
    Liderazgo: {
      label: "¡Poder de estrategia!",
      copy: "Tienes una habilidad natural para organizar, tomar decisiones y guiar a otros. Eres un potencial emprendedor, gerente de proyectos, líder comunitario o político. ¡Tu visión es clave!",
      careers: ["Emprendimiento", "Gestión de proyectos", "Política", "Administración"]
    }
  };

  const TEST_ID = "superpower_v1";
  const TEST_TITLE = "Test de Intereses";

  function getInitialScores() {
    return {
      Creatividad: 0,
      Social: 0,
      Ciencia: 0,
      Liderazgo: 0
    };
  }

  function getChartColors() {
    return {
      fill: "rgba(37, 99, 235, 0.35)",
      border: "rgba(37, 99, 235, 0.9)",
      point: "rgba(236, 72, 153, 0.9)"
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    const container = document.querySelector("[data-quiz-app]");
    if (!container || typeof Chart === "undefined") {
      return;
    }

    const steps = {
      welcome: container.querySelector('[data-quiz-step="welcome"]'),
      quiz: container.querySelector('[data-quiz-step="quiz"]'),
      results: container.querySelector('[data-quiz-step="results"]')
    };

    const startButton = container.querySelector("[data-quiz-start]");
    const repeatButton = container.querySelector("[data-quiz-repeat]");
    const saveButton = container.querySelector("[data-quiz-save]");
    const saveFeedback = container.querySelector("[data-quiz-save-feedback]");
    const optionsWrapper = container.querySelector("[data-quiz-options]");
    const questionLabel = container.querySelector("[data-quiz-question]");
    const progressMeter = container.querySelector("[data-quiz-progress]");
    const progressLabel = container.querySelector("[data-quiz-progress-label]");
    const questionIndexLabel = container.querySelector("[data-quiz-index]");
    const totalLabel = container.querySelector("[data-quiz-total]");
    const resultTitle = container.querySelector("[data-quiz-result-title]");
    const resultRecommendation = container.querySelector("[data-quiz-recommendation]");
    const chartCanvas = container.querySelector("[data-quiz-chart]");
    const pauseButton = container.querySelector("[data-quiz-pause]");
    const progressFeedback = container.querySelector("[data-quiz-progress-feedback]");
    const resumeWrapper = container.querySelector("[data-quiz-resume]");
    const resumeText = container.querySelector("[data-quiz-resume-text]");
    const resumeAction = container.querySelector("[data-quiz-resume-action]");
    const resumeClear = container.querySelector("[data-quiz-resume-clear]");

    if (!startButton || !optionsWrapper || !questionLabel || !progressMeter || !chartCanvas) {
      return;
    }

    if (totalLabel) {
      totalLabel.textContent = String(QUIZ_DATA.length);
    }

    let currentQuestionIndex = 0;
    let scores = getInitialScores();
    let chartInstance = null;
    let latestResults = null;
    let storedEntry = null;

    const storage = window.KlesisStorage;
    const currentUser = storage?.loadActiveUser?.();

    let activeStepKey = null;

    const showStep = (key) => {
      if (!steps[key]) {
        return;
      }

      if (activeStepKey === key) {
        steps[key].classList.remove("hidden");
        return;
      }

      const current = activeStepKey ? steps[activeStepKey] : null;
      const next = steps[key];

      if (current) {
        current.classList.remove("is-entering");
        current.classList.add("is-exiting");
        current.addEventListener(
          "animationend",
          () => {
            current.classList.add("hidden");
            current.classList.remove("is-exiting");
          },
          { once: true }
        );
      }

      next.classList.remove("hidden");
      next.classList.add("is-entering");
      next.addEventListener(
        "animationend",
        () => {
          next.classList.remove("is-entering");
        },
        { once: true }
      );

      activeStepKey = key;
    };

    const resetQuiz = () => {
      currentQuestionIndex = 0;
      scores = getInitialScores();
      updateProgress(0);
      showStep("welcome");
      activeStepKey = "welcome";
      latestResults = null;
      setSaveStatus("");
      setProgressFeedback("");
      hydrateSavedProgress();
    };

    const updateProgress = (fraction) => {
      const safeFraction = Math.max(0, Math.min(fraction, 1));
      progressMeter.style.width = `${safeFraction * 100}%`;
      if (progressLabel) {
        progressLabel.textContent = `${Math.round(safeFraction * 100)}% completado`;
      }
    };

    const renderQuestion = () => {
      if (currentQuestionIndex >= QUIZ_DATA.length) {
        showResults();
        return;
      }

      const data = QUIZ_DATA[currentQuestionIndex];
      if (questionIndexLabel) {
        questionIndexLabel.textContent = String(currentQuestionIndex + 1);
      }
      questionLabel.textContent = data.question;
      optionsWrapper.innerHTML = "";

      data.options.forEach((option) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = option.text;
        button.addEventListener("click", () => handleAnswer(option.category));
        optionsWrapper.appendChild(button);
      });

      updateProgress(currentQuestionIndex / QUIZ_DATA.length);
    };

    const handleAnswer = (category) => {
      if (category && Object.prototype.hasOwnProperty.call(scores, category)) {
        scores[category] += 1;
      }
      currentQuestionIndex += 1;
      renderQuestion();
    };

    const resolveMainPower = () => {
      let champion = null;
      let championScore = -Infinity;
      Object.entries(scores).forEach(([key, value]) => {
        if (value > championScore) {
          championScore = value;
          champion = key;
        }
      });
      return champion || "Balance";
    };

    const showResults = () => {
      showStep("results");
      updateProgress(1);
      setSaveStatus("");
      setProgressFeedback("");

      if (storage && currentUser?.id) {
        storage.removeTestProgress(currentUser.id, TEST_ID);
        storedEntry = null;
        hydrateSavedProgress();
      }

      const mainPower = resolveMainPower();
      const recommendation = RECOMMENDATIONS[mainPower];

      if (resultTitle) {
        resultTitle.textContent = recommendation ? recommendation.label : "¡Poder balance!";
      }

      if (resultRecommendation) {
        resultRecommendation.textContent = recommendation
          ? recommendation.copy
          : "Tienes un perfil equilibrado y puedes adaptarte a muchos caminos. ¡Explora diferentes misiones para descubrir nuevas pasiones!";
      }

      chartInstance = renderChart(chartCanvas, scores, chartInstance);

      if (storage && currentUser?.segment === "minor" && currentUser?.id) {
        latestResults = {
          quizId: TEST_ID,
          completedAt: new Date().toISOString(),
          mainPower,
          scores: { ...scores }
        };
      } else {
        latestResults = null;
      }
    };

    const renderChart = (canvas, scoreMap, previousChart) => {
      if (!canvas) {
        return null;
      }

      if (previousChart) {
        previousChart.destroy();
      }

      const labels = Object.keys(scoreMap);
      const values = labels.map((label) => scoreMap[label]);
      const colors = getChartColors();

      return new Chart(canvas.getContext("2d"), {
        type: "radar",
        data: {
          labels,
          datasets: [
            {
              label: "Tu perfil",
              data: values,
              backgroundColor: colors.fill,
              borderColor: colors.border,
              borderWidth: 2,
              pointBackgroundColor: colors.point,
              pointBorderColor: "#ffffff",
              pointHoverBackgroundColor: "#ffffff",
              pointHoverBorderColor: colors.point
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            r: {
              suggestedMin: 0,
              suggestedMax: Math.max(3, Math.max(...values, 3)),
              ticks: { display: false },
              grid: { color: "rgba(15, 23, 42, 0.12)" },
              angleLines: { color: "rgba(15, 23, 42, 0.12)" },
              pointLabels: {
                font: { size: 13, weight: "600" },
                color: "rgba(15, 23, 42, 0.86)"
              }
            }
          }
        }
      });
    };

    if (startButton) {
      startButton.addEventListener("click", () => {
        triggerLaunchAnimation(startButton);
        scores = getInitialScores();
        currentQuestionIndex = 0;
        showStep("quiz");
        renderQuestion();
        resumeWrapper?.classList.add("hidden");
        setProgressFeedback("");
      });
    }

    if (repeatButton) {
      repeatButton.addEventListener("click", () => {
        scores = getInitialScores();
        currentQuestionIndex = 0;
        showStep("quiz");
        renderQuestion();
        resumeWrapper?.classList.add("hidden");
        setProgressFeedback("");
      });
    }

    pauseButton?.addEventListener("click", () => {
      handlePause();
    });

    resumeAction?.addEventListener("click", () => {
      if (!storedEntry) {
        setProgressFeedback("No hay progreso guardado para reanudar.", "info");
        return;
      }
      resumeWrapper?.classList.add("hidden");
      resumeFromEntry(storedEntry);
      consumeResumeParam();
    });

    resumeClear?.addEventListener("click", () => {
      if (!storage || !currentUser?.id || !storedEntry) {
        setProgressFeedback("No hay progreso pendiente por eliminar.", "info");
        return;
      }
      storage.removeTestProgress(currentUser.id, TEST_ID);
      storedEntry = null;
      hydrateSavedProgress();
      setProgressFeedback("Progreso guardado eliminado.", "info");
    });

    if (saveButton) {
      saveButton.addEventListener("click", () => {
        if (!latestResults) {
          setSaveStatus("Completa el test antes de guardarlo.", "error");
          return;
        }
        if (!storage || !currentUser?.id || !latestResults) {
          setSaveStatus("Inicia sesión para guardar tus resultados.", "error");
          return;
        }

        try {
          const recommendation = latestResults ? RECOMMENDATIONS[latestResults.mainPower] : null;
          storage.saveTestProgress(currentUser.id, {
            id: TEST_ID,
            title: TEST_TITLE,
            type: "quiz_minor",
            status: "completed",
            progress: {
              percentage: 100,
              answered: QUIZ_DATA.length,
              total: QUIZ_DATA.length
            },
            result: latestResults,
            updatedAt: latestResults.completedAt
          });
          const persisted = storage.findUserById(currentUser.id);
          if (persisted) {
            persisted.interestProfile = latestResults;
            persisted.recommendedCareers = recommendation ? [...recommendation.careers] : Array.isArray(persisted.recommendedCareers)
              ? persisted.recommendedCareers
              : [];
            persisted.updatedAt = latestResults.completedAt;
            storage.upsertUser(persisted);
            storage.syncActiveUser(persisted);
          }
          setSaveStatus("Resultado guardado en tu perfil.", "success");
        } catch (error) {
          console.warn("No se pudo guardar el test", error);
          setSaveStatus("No pudimos guardar ahora. Inténtalo más tarde.", "error");
        }
      });
    }

    resetQuiz();

    const autoResume = shouldAutoResume();
    if (autoResume && storedEntry) {
      resumeWrapper?.classList.add("hidden");
      resumeFromEntry(storedEntry, { silent: true });
      consumeResumeParam();
    }

    function setSaveStatus(message, state) {
      if (!saveFeedback) {
        return;
      }
      saveFeedback.textContent = message;
      if (!message) {
        saveFeedback.removeAttribute("data-state");
        return;
      }
      if (state) {
        saveFeedback.setAttribute("data-state", state);
      } else {
        saveFeedback.removeAttribute("data-state");
      }
    }

    function setProgressFeedback(message, tone) {
      if (!progressFeedback) {
        return;
      }
      progressFeedback.textContent = message;
      if (!message) {
        progressFeedback.removeAttribute("data-state");
        return;
      }
      if (tone) {
        progressFeedback.setAttribute("data-state", tone);
      } else {
        progressFeedback.removeAttribute("data-state");
      }
    }

    function hydrateSavedProgress() {
      if (!resumeWrapper) {
        storedEntry = null;
        return;
      }
      if (!storage || !currentUser?.id) {
        storedEntry = null;
        resumeWrapper.classList.add("hidden");
        return;
      }
      const entries = storage.loadTestProgress(currentUser.id);
      storedEntry = entries.find((entry) => entry.id === TEST_ID && entry.status === "paused") || null;
      if (!storedEntry) {
        resumeWrapper.classList.add("hidden");
        return;
      }
      resumeWrapper.classList.remove("hidden");
      if (resumeText) {
        resumeText.textContent = formatResumeMessage(storedEntry);
      }
    }

    function handlePause() {
      if (!storage || !currentUser?.id) {
        setProgressFeedback("Inicia sesión para guardar tu avance.", "error");
        return;
      }
      if (currentQuestionIndex >= QUIZ_DATA.length) {
        setProgressFeedback("El test ya finalizó, guarda tu resultado.", "info");
        return;
      }
      if (currentQuestionIndex === 0) {
        setProgressFeedback("Responde al menos una pregunta antes de pausar.", "info");
        return;
      }

      const entry = buildPauseEntry(currentQuestionIndex, QUIZ_DATA.length);
      storage.saveTestProgress(currentUser.id, entry);
      storedEntry = entry;
      hydrateSavedProgress();
      setProgressFeedback("Guardamos tu avance por 7 días.", "success");
      showStep("welcome");
    }

    function buildPauseEntry(answered, total) {
      const now = new Date();
      const percentage = total ? Math.round((answered / total) * 100) : 0;
      return {
        id: TEST_ID,
        title: TEST_TITLE,
        type: "quiz_minor",
        status: "paused",
        progress: {
          percentage,
          answered,
          total,
          currentIndex: answered,
          scores: { ...scores }
        },
        updatedAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
      };
    }

    function resumeFromEntry(entry, options = {}) {
      if (!entry) {
        return;
      }
      const silent = Boolean(options.silent);
      storedEntry = entry;
      scores = { ...getInitialScores(), ...(entry.progress?.scores || {}) };
      currentQuestionIndex = Number(entry.progress?.currentIndex ?? entry.progress?.answered ?? 0);
      latestResults = null;
      showStep("quiz");
      renderQuestion();
      if (!silent) {
        setProgressFeedback("Continuamos justo donde lo dejaste.", "info");
      }
    }

    function shouldAutoResume() {
      const params = new URLSearchParams(window.location.search);
      return params.get("resume") === TEST_ID;
    }

    function consumeResumeParam() {
      const url = new URL(window.location.href);
      if (!url.searchParams.has("resume")) {
        return;
      }
      url.searchParams.delete("resume");
      const search = url.searchParams.toString();
      const next = url.pathname + (search ? `?${search}` : "") + (url.hash || "");
      window.history.replaceState(null, "", next);
    }

    function formatResumeMessage(entry) {
      const percent = entry.progress?.percentage != null ? Math.round(entry.progress.percentage) : 0;
      const parts = [`Progreso guardado (${percent}% completado).`];
      const expiry = formatExpiry(entry.expiresAt);
      if (expiry) {
        parts.push(`Disponible hasta ${expiry}.`);
      }
      return parts.join(" ");
    }

    function formatExpiry(isoString) {
      if (!isoString) {
        return "";
      }
      const date = new Date(isoString);
      if (Number.isNaN(date.getTime())) {
        return "";
      }
      return date.toLocaleDateString("es-ES", {
        day: "numeric",
        month: "short"
      });
    }

    function triggerLaunchAnimation(button) {
      button.setAttribute("data-launch", "true");
      requestAnimationFrame(() => {
        button.classList.add("is-launching");
        setTimeout(() => {
          button.removeAttribute("data-launch");
          button.classList.remove("is-launching");
        }, 360);
      });
    }
  });
})();
